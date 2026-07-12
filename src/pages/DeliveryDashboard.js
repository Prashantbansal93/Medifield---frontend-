import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import LiveMapPanel from "../components/LiveMapPanel";
import { getSocket } from "../utils/socket";
import { disconnectSocket } from "../utils/socket";
import TrackingLine from "../components/TrackingLine";

export default function DeliveryDashboard({ setUser, user }) {
  const [otp, setOtp] = useState("");
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();
  const API = "http://localhost:5000/api";

  useEffect(() => {
    fetchOrders();
    const socket = getSocket();
    const onOrderEvent = () => fetchOrders();
    socket?.on("order:created", onOrderEvent);
    socket?.on("order:updated", onOrderEvent);
    return () => {
      socket?.off("order:created", onOrderEvent);
      socket?.off("order:updated", onOrderEvent);
    };
  }, []);

  const fetchOrders = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data.orders || []);
    } catch {
      setOrders([]);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    disconnectSocket();
    setUser(null);
    navigate("/", { replace: true });
  };

  const activeOrder = orders.find((o) =>
    ["ACCEPTED", "PACKED", "PICKED", "OUT_FOR_DELIVERY"].includes(o.status)
  );

  const updateStatus = async (status, requiresOtp = false) => {
    if (!activeOrder) return;
    if (requiresOtp && !otp) {
      alert("Enter OTP shared by retailer.");
      return;
    }
    const token = localStorage.getItem("token");
    try {
      await axios.post(
        `${API}/orders/update-status`,
        {
          orderId: activeOrder._id,
          status,
          otp: requiresOtp ? otp : undefined,
          lat: activeOrder.deliveryTracking?.currentLat,
          lng: activeOrder.deliveryTracking?.currentLng,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchOrders();
      alert(`Order moved to ${status}`);
    } catch (err) {
      alert(err.response?.data?.message || "Status update failed");
    }
  };

  const pushLiveLocation = async () => {
    if (!activeOrder) return;
    const token = localStorage.getItem("token");
    let lat = activeOrder.deliveryTracking?.currentLat || 26.915;
    let lng = activeOrder.deliveryTracking?.currentLng || 75.79;
    try {
      if (navigator.geolocation) {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 4000,
          })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } else {
        lat += (Math.random() - 0.5) * 0.002;
        lng += (Math.random() - 0.5) * 0.002;
      }
    } catch {
      lat += (Math.random() - 0.5) * 0.002;
      lng += (Math.random() - 0.5) * 0.002;
    }
    await axios.post(
      `${API}/orders/update-status`,
      { orderId: activeOrder._id, lat, lng },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    fetchOrders();
  };

  return (
    <DashboardLayout
      user={user}
      pageTitle="Delivery partner"
      pageSubtitle="Assigned routes and OTP verification will appear here from your operations backend."
      onSignOut={handleSignOut}
    >
      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-white mb-2">
            Current assignment
          </h2>
          <div className="rounded-xl border border-dashed border-cyan-300/20 bg-slate-950/60 py-8 px-6 text-center">
            {!activeOrder ? (
              <>
                <p className="text-slate-700 font-medium mb-2">No active assignment</p>
                <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Orders accepted by wholesalers will appear here for delivery.
                </p>
              </>
            ) : (
              <>
                <p className="text-slate-100 font-semibold mb-2">Order #{activeOrder._id.slice(-6).toUpperCase()}</p>
                <p className="text-sm text-slate-300">Status: {activeOrder.status}</p>
                <TrackingLine status={activeOrder.status} />
                <p className="text-sm text-slate-300">Retailer contact: {activeOrder.retailer?.phone || "N/A"}</p>
                <p className="text-sm text-slate-300">OTP at delivery: {activeOrder.deliveryOtp || "Not generated"}</p>
                <button
                  type="button"
                  onClick={pushLiveLocation}
                  className="mt-3 px-4 py-2 rounded-lg bg-cyan-600 text-white font-semibold hover:bg-cyan-700"
                >
                  Push live location
                </button>
                {activeOrder.deliveryTracking?.currentLat && (
                  <div className="mt-4">
                    <LiveMapPanel
                      title="Rider GPS"
                      subtitle="Realtime delivery marker"
                      lat={activeOrder.deliveryTracking.currentLat}
                      lng={activeOrder.deliveryTracking.currentLng}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-white mb-2">
            OTP verification
          </h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Enter the one-time code shared at the counter or with the recipient.
            For development you can use any 6 digits once your API validates
            them.
          </p>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            One-time password
          </label>
          <input
            type="text"
            inputMode="numeric"
            className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-4 py-3 text-lg tracking-[0.35em] font-mono focus:ring-2 focus:ring-cyan-500 mb-6"
            placeholder="• • • • • •"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            autoComplete="one-time-code"
          />
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => updateStatus("PICKED")}
              className="flex-1 py-3 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600 transition"
            >
              Confirm pickup
            </button>
            <button
              type="button"
              onClick={() => updateStatus("OUT_FOR_DELIVERY")}
              className="flex-1 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
            >
              Start route
            </button>
            <button
              type="button"
              onClick={() => updateStatus("DELIVERED", true)}
              className="flex-1 py-3 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
            >
              Confirm delivery
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
