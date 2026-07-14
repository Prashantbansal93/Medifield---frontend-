import React, { useState, useEffect } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import { getSocket, disconnectSocket } from "../utils/socket";
import TrackingLine from "../components/TrackingLine";

function orderShortId(order) {
  const id = order?._id;
  if (!id) return "—";
  return String(id).slice(-6).toUpperCase();
}

export default function WholesalerDashboard({ setUser, user }) {
  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [medicineSearch, setMedicineSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [invForm, setInvForm] = useState({ medicineId: "", quantity: "", price: "" });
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

  useEffect(() => {
    if (activeTab === "inventory") fetchInventory();
  }, [activeTab]);

  const fetchOrders = async () => {
    try {
      const res = await api.get("/orders");
      setOrders(res.data.orders || []);
    } catch {
      setOrders([]);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await api.get("/wholesalers/inventory");
      setInventory(res.data.inventory || []);
    } catch {
      setInventory([]);
    }
  };

  const searchMedicines = async () => {
    try {
      const res = await api.get(`/medicines/search?q=${encodeURIComponent(medicineSearch)}`);
      setSearchResults(res.data.medicines || []);
    } catch {
      setSearchResults([]);
    }
  };

  const saveInventory = async (e) => {
    e.preventDefault();
    if (!invForm.medicineId) {
      alert("Select a medicine first.");
      return;
    }
    try {
      await api.post("/wholesalers/inventory", {
        medicineId: invForm.medicineId,
        quantity: Number(invForm.quantity) || 0,
        price: Number(invForm.price) || 1,
      });
      setInvForm({ medicineId: "", quantity: "", price: "" });
      fetchInventory();
      alert("Inventory updated.");
    } catch (err) {
      alert(err.response?.data?.message || "Inventory update failed");
    }
  };

  const removeInventory = async (medicineId) => {
    if (!window.confirm("Remove this item from your inventory?")) return;
    try {
      await api.delete(`/wholesalers/inventory/${medicineId}`);
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || "Remove failed");
    }
  };

  const respondOrder = async (orderId, action) => {
    try {
      await api.post("/orders/respond", { orderId, action });
      alert(action === "accept" ? "Order accepted." : "Order rejected and rerouted.");
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Could not respond to order.");
    }
  };

  const packOrder = async (orderId) => {
    try {
      await api.post("/orders/pack", { orderId });
      fetchOrders();
      alert("Order marked as packed.");
    } catch (err) {
      alert(err.response?.data?.message || "Pack failed");
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    disconnectSocket();
    setUser(null);
    navigate("/", { replace: true });
  };

  const placedCount = orders.filter(
    (o) => o.status === "PLACED" || o.status === "WAITING_WHOLESALER"
  ).length;

  return (
    <DashboardLayout
      user={user}
      pageTitle="Wholesaler operations"
      pageSubtitle="Manage inventory, accept orders, and mark them packed."
      onSignOut={handleSignOut}
    >
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "orders", label: "Orders" },
          { id: "inventory", label: "Inventory" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              activeTab === tab.id ? "bg-cyan-500 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "inventory" && (
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Your stock</h2>
            {inventory.length === 0 && (
              <p className="text-sm text-slate-400">No inventory items yet.</p>
            )}
            <div className="space-y-3">
              {inventory.map((item) => (
                <div
                  key={String(item.medicine?._id || item.medicine)}
                  className="flex justify-between items-center border border-cyan-300/20 rounded-lg p-3"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {item.medicine?.name || "Medicine"}
                    </p>
                    <p className="text-sm text-slate-400">
                      Qty: {item.quantity} · ₹{item.price}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeInventory(item.medicine?._id || item.medicine)}
                    className="text-xs text-rose-400 font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Add / update stock</h2>
            <div className="flex gap-2 mb-4">
              <input
                className="flex-1 border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                placeholder="Search medicine catalogue"
                value={medicineSearch}
                onChange={(e) => setMedicineSearch(e.target.value)}
              />
              <button
                type="button"
                onClick={searchMedicines}
                className="px-4 py-2 rounded-lg bg-cyan-600 text-white text-sm font-semibold"
              >
                Search
              </button>
            </div>
            {searchResults.length > 0 && (
              <div className="mb-4 max-h-40 overflow-y-auto space-y-1">
                {searchResults.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setInvForm({
                        ...invForm,
                        medicineId: m.id,
                        price: String(m.price || ""),
                      })
                    }
                    className={`w-full text-left px-3 py-2 rounded text-sm ${
                      invForm.medicineId === m.id
                        ? "bg-cyan-600 text-white"
                        : "bg-slate-800 text-slate-200"
                    }`}
                  >
                    {m.name} — {m.company}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={saveInventory} className="space-y-3">
              <input
                className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                placeholder="Quantity"
                type="number"
                min="0"
                value={invForm.quantity}
                onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })}
              />
              <input
                className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                placeholder="Price (₹)"
                type="number"
                min="1"
                value={invForm.price}
                onChange={(e) => setInvForm({ ...invForm, price: e.target.value })}
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-emerald-600 text-white font-semibold"
              >
                Save inventory
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5">
              <p className="text-xs font-semibold uppercase text-slate-400">Open requests</p>
              <p className="text-3xl font-bold text-amber-600 mt-1">{placedCount}</p>
            </div>
            <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5">
              <p className="text-xs font-semibold uppercase text-slate-400">Total in queue</p>
              <p className="text-3xl font-bold text-white mt-1">{orders.length}</p>
            </div>
            <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 p-5">
              <p className="text-xs font-semibold uppercase text-slate-400">Your hub</p>
              <p className="text-sm font-medium text-slate-200 mt-2 truncate">{user?.name}</p>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl border border-cyan-300/20 overflow-hidden">
            <div className="px-6 py-4 border-b border-cyan-300/10 flex justify-between">
              <h2 className="text-lg font-semibold text-white">Incoming orders</h2>
              <button type="button" onClick={fetchOrders} className="text-sm text-cyan-300">
                Refresh
              </button>
            </div>
            <div className="divide-y divide-cyan-300/10">
              {orders.length === 0 && (
                <p className="px-6 py-14 text-center text-slate-400">No orders in queue.</p>
              )}
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-slate-100">
                      #{orderShortId(order)}
                    </p>
                    <p className="text-sm text-slate-300">Status: {order.status}</p>
                    <TrackingLine status={order.status} eta={order.eta} />
                    <p className="text-sm text-slate-400">{order.items?.length ?? 0} line item(s)</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {["PLACED", "WAITING_WHOLESALER"].includes(order.status) && (
                      <>
                        <button
                          type="button"
                          onClick={() => respondOrder(order._id, "accept")}
                          className="px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => respondOrder(order._id, "reject")}
                          className="px-5 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-semibold"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {order.status === "ACCEPTED" && (
                      <button
                        type="button"
                        onClick={() => packOrder(order._id)}
                        className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                      >
                        Mark packed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
