import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import LiveMapPanel from "../components/LiveMapPanel";
import { getSocket } from "../utils/socket";
import { disconnectSocket } from "../utils/socket";
import TrackingLine from "../components/TrackingLine";

const API = "http://localhost:5000/api";

function orderShortId(order) {
  const id = order?._id;
  if (!id) return "—";
  const s = String(id);
  return s.slice(-6).toUpperCase();
}

export default function WholesalerDashboard({ setUser, user }) {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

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

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    disconnectSocket();
    setUser(null);
    navigate("/", { replace: true });
  };

  const fetchOrders = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data.orders || []);
    } catch (err) {
      console.error(err);
      setOrders([]);
    }
  };

  const respondOrder = async (orderId, action) => {
    const token = localStorage.getItem("token");
    try {
      await axios.post(
        `${API}/orders/respond`,
        { orderId, action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(action === "accept" ? "Order accepted." : "Order rejected and rerouted.");
      fetchOrders();
    } catch (err) {
      alert(
        err.response?.data?.message || "Could not accept order. Try again."
      );
    }
  };

  const placedCount = orders.filter((o) => o.status === "PLACED" || o.status === "WAITING_WHOLESALER").length;

  return (
    <DashboardLayout
      user={user}
      pageTitle="Wholesaler operations"
      pageSubtitle="Review incoming pharmacy orders and accept them for fulfilment."
      onSignOut={handleSignOut}
    >
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">
            Open requests
          </p>
          <p className="text-3xl font-bold text-amber-600 mt-1">{placedCount}</p>
        </div>
        <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">
            Total in queue
          </p>
          <p className="text-3xl font-bold text-white mt-1">
            {orders.length}
          </p>
        </div>
        <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">
            Your hub
          </p>
          <p className="text-sm font-medium text-slate-200 mt-2 truncate">
            {user?.name}
          </p>
        </div>
      </div>

      <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-cyan-300/10 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">
            Incoming orders
          </h2>
          <button
            type="button"
            onClick={fetchOrders}
            className="text-sm font-semibold text-cyan-300 hover:text-cyan-200"
          >
            Refresh
          </button>
        </div>
        <div className="divide-y divide-cyan-300/10">
          {orders.length === 0 && (
            <div className="px-6 py-14 text-center">
              <p className="text-slate-700 font-medium mb-2">No orders in queue</p>
              <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed">
                New retailer orders will list here in real time once your order
                API is connected and flowing.
              </p>
            </div>
          )}
          {orders.map((order) => (
            <div
              key={order._id}
              className="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-cyan-500/5"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-slate-100">
                  #{orderShortId(order)}
                </p>
                <p className="text-sm text-slate-300 mt-1">
                  Status:{" "}
                  <span className="font-medium text-cyan-200">
                    {order.status}
                  </span>
                </p>
                <TrackingLine status={order.status} />
                <p className="text-sm text-slate-400">
                  {order.items?.length ?? 0} line item(s)
                </p>
                {order.deliveryTracking?.currentLat && (
                  <div className="mt-3 max-w-sm">
                    <LiveMapPanel
                      title="Delivery Position"
                      subtitle="Live location after dispatch"
                      lat={order.deliveryTracking.currentLat}
                      lng={order.deliveryTracking.currentLng}
                    />
                  </div>
                )}
              </div>
              {order.status === "PLACED" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => respondOrder(order._id, "accept")}
                    className="shrink-0 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => respondOrder(order._id, "reject")}
                    className="shrink-0 px-5 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
                  >
                    Reject
                  </button>
                </div>
              )}
              {order.status === "WAITING_WHOLESALER" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => respondOrder(order._id, "accept")}
                    className="shrink-0 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => respondOrder(order._id, "reject")}
                    className="shrink-0 px-5 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
