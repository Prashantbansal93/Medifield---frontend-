import React, { useState, useEffect } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import LiveMapPanel from "../components/LiveMapPanel";
import { getSocket, disconnectSocket } from "../utils/socket";
import TrackingLine from "../components/TrackingLine";
import MedicineImage from "../components/MedicineImage";

const CANCELLABLE = ["PLACED", "WAITING_WHOLESALER", "ACCEPTED", "PACKED"];

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RetailerDashboard({ setUser, user }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("shop");
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState([]);
  const [slot, setSlot] = useState("Afternoon");
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    shopAddress: "",
    city: "",
    pinCode: "",
    lat: "",
    lng: "",
    gstNumber: "",
    profileImageUrl: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    fetchOrders();
    const socket = getSocket();
    const onOrderEvent = () => {
      fetchOrders();
      if (activeTab === "history") fetchHistory();
    };
    socket?.on("order:created", onOrderEvent);
    socket?.on("order:updated", onOrderEvent);
    return () => {
      socket?.off("order:created", onOrderEvent);
      socket?.off("order:updated", onOrderEvent);
    };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "profile") fetchProfile();
    if (activeTab === "history") fetchHistory();
  }, [activeTab]);

  const fetchOrders = async () => {
    try {
      const res = await api.get("/orders");
      const active = (res.data.orders || []).filter((o) => o.status !== "DELIVERED");
      setOrders(active);
    } catch {
      setOrders([]);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get("/retailers/orders/history?limit=20");
      setHistory(res.data.history || []);
    } catch {
      setHistory([]);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await api.get("/retailers/profile");
      const u = res.data.user;
      setProfileForm({
        name: u.name || "",
        phone: u.phone || "",
        shopAddress: u.profile?.shopAddress || "",
        city: u.profile?.city || "",
        pinCode: u.profile?.pinCode || "",
        lat: u.profile?.lat ?? "",
        lng: u.profile?.lng ?? "",
        gstNumber: u.profile?.gstNumber || "",
        profileImageUrl: u.profile?.profileImageUrl || "",
      });
    } catch {
      /* keep existing form */
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await api.put("/retailers/profile", {
        name: profileForm.name,
        phone: profileForm.phone,
        profile: {
          shopAddress: profileForm.shopAddress,
          city: profileForm.city,
          pinCode: profileForm.pinCode,
          lat: Number(profileForm.lat),
          lng: Number(profileForm.lng),
          gstNumber: profileForm.gstNumber,
          profileImageUrl: profileForm.profileImageUrl || undefined,
        },
      });
      const updated = res.data.user;
      localStorage.setItem("user", JSON.stringify(updated));
      setUser(updated);
      alert("Profile updated successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Profile update failed");
    } finally {
      setProfileSaving(false);
    }
  };

  const openBill = async (orderId) => {
    try {
      const res = await api.get(`/retailers/orders/history/${orderId}`);
      setSelectedBill(res.data.bill);
    } catch (err) {
      alert(err.response?.data?.message || "Could not load bill");
    }
  };

  const handleSearch = async () => {
    try {
      const res = await api.get(`/medicines/search?q=${encodeURIComponent(searchTerm)}`);
      setMedicines(res.data.medicines || []);
    } catch {
      setMedicines([]);
    }
  };

  const addToCart = (medicine) => {
    if (!medicine.available) return;
    const existing = cart.find((item) => item.id === medicine.id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.id === medicine.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setCart([...cart, { ...medicine, quantity: 1 }]);
    }
  };

  const removeFromCart = (id) => setCart(cart.filter((item) => item.id !== id));

  const placeOrder = async () => {
    if (cart.length === 0) {
      alert("Cart is empty!");
      return;
    }
    try {
      await api.post("/orders/create", {
        items: cart.map((i) => ({ medicineId: i.id, quantity: i.quantity })),
        slot,
      });
      alert("Order placed successfully!");
      setCart([]);
      fetchOrders();
    } catch (err) {
      alert("Order failed: " + (err.response?.data?.message || err.message));
    }
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm("Cancel this order? Stock will be restored if already deducted.")) return;
    try {
      await api.post("/orders/cancel", { orderId });
      fetchOrders();
      alert("Order cancelled.");
    } catch (err) {
      alert(err.response?.data?.message || "Cancellation failed");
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

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const tabs = [
    { id: "shop", label: "Shop" },
    { id: "tracking", label: "Live tracking" },
    { id: "history", label: "Past orders" },
    { id: "profile", label: "Profile" },
  ];

  return (
    <DashboardLayout
      user={user}
      pageTitle="Retailer workspace"
      pageSubtitle="Search medicines, track deliveries, view bills, and manage your shop profile."
      onSignOut={handleSignOut}
    >
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-cyan-500 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "shop" && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900/60 rounded-xl border border-cyan-400/20 shadow-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Medicine catalogue</h2>
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input
                  className="flex-1 border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-4 py-2.5"
                  placeholder="Search catalogue (e.g. Paracetamol)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleSearch}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold"
                >
                  Search
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {medicines.length === 0 && (
                  <p className="col-span-full text-slate-400 text-sm">Search to load medicines.</p>
                )}
                {medicines.map((med) => (
                  <div key={med.id} className="border border-cyan-300/20 rounded-xl p-4 bg-slate-950/60">
                    <MedicineImage
                      src={med.imageUrl}
                      alt={med.name}
                      className="w-full h-28 rounded-lg object-cover mb-3 border border-cyan-300/10"
                    />
                    <h3 className="font-semibold text-slate-100">{med.name}</h3>
                    <p className="text-sm text-slate-400">{med.company}</p>
                    <p className="text-lg font-bold text-emerald-600 mt-2">₹{med.price}</p>
                    <button
                      type="button"
                      onClick={() => addToCart(med)}
                      disabled={!med.available}
                      className="mt-3 w-full py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50"
                    >
                      {med.available ? "Add to cart" : "Out of stock"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl border border-cyan-400/20 p-6 sticky top-24 h-fit">
            <h2 className="text-lg font-semibold text-white mb-4">Cart · ₹{cartTotal}</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between text-sm text-slate-200">
                  <span>{item.name} × {item.quantity}</span>
                  <button type="button" onClick={() => removeFromCart(item.id)} className="text-red-400">
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <select
              className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2 mb-4"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            >
              <option value="Afternoon">Afternoon (1 PM – 2 PM)</option>
              <option value="Evening">Evening (6 PM – 7 PM)</option>
            </select>
            <button
              type="button"
              onClick={placeOrder}
              className="w-full py-3 rounded-lg bg-slate-100 text-slate-900 font-semibold"
            >
              Confirm order
            </button>
          </div>
        </div>
      )}

      {activeTab === "tracking" && (
        <div className="bg-slate-900/60 rounded-xl border border-cyan-400/20 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Active orders</h2>
          {orders.length === 0 && <p className="text-sm text-slate-400">No active orders.</p>}
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order._id} className="border border-cyan-300/20 rounded-lg p-4">
                <p className="font-semibold text-slate-100">
                  {order.billNumber || `Order #${order._id.slice(-6).toUpperCase()}`}
                </p>
                <p className="text-sm text-slate-300">Status: {order.status}</p>
                <TrackingLine status={order.status} eta={order.eta} />
                {order.eta?.etaLabel && (
                  <p className="text-sm text-emerald-300">{order.eta.etaLabel}</p>
                )}
                <p className="text-sm text-slate-300">Amount: ₹{order.totalAmount}</p>
                {CANCELLABLE.includes(order.status) && (
                  <button
                    type="button"
                    onClick={() => cancelOrder(order._id)}
                    className="mt-2 text-sm text-rose-400 font-semibold hover:text-rose-300"
                  >
                    Cancel order
                  </button>
                )}
                {order.deliveryTracking?.currentLat && (
                  <div className="mt-4">
                    <LiveMapPanel
                      title="Live delivery"
                      subtitle="Rider en route to your shop"
                      lat={order.deliveryTracking.currentLat}
                      lng={order.deliveryTracking.currentLng}
                      destLat={order.deliveryTracking.retailerLat}
                      destLng={order.deliveryTracking.retailerLng}
                      etaLabel={order.eta?.etaLabel}
                      distanceKm={order.eta?.distanceKm}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-slate-900/60 rounded-xl border border-cyan-400/20 p-6">
            <h2 className="text-lg font-semibold text-white mb-1">Past orders</h2>
            <p className="text-sm text-slate-400 mb-4">Delivered bills — like your Swiggy order history</p>
            {history.length === 0 && <p className="text-sm text-slate-400">No delivered orders yet.</p>}
            <div className="space-y-3">
              {history.map((bill) => (
                <button
                  key={bill.orderId}
                  type="button"
                  onClick={() => openBill(bill.orderId)}
                  className="w-full text-left border border-cyan-300/20 rounded-lg p-4 hover:bg-slate-800/60 transition"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <p className="font-semibold text-white">{bill.billNumber || "Bill"}</p>
                      <p className="text-sm text-slate-400">
                        {bill.itemCount} items · ₹{bill.totalAmount}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Ordered {formatDateTime(bill.orderedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-1 rounded bg-emerald-900/50 text-emerald-300 text-xs font-semibold">
                        Delivered
                      </span>
                      {bill.deliveryTimeLabel && (
                        <p className="text-xs text-cyan-300 mt-2">{bill.deliveryTimeLabel}</p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl border border-cyan-400/20 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Bill details</h2>
            {!selectedBill && (
              <p className="text-sm text-slate-400">Select an order to view the full bill and timeline.</p>
            )}
            {selectedBill && (
              <div className="space-y-4">
                <div>
                  <p className="text-cyan-300 font-mono text-sm">{selectedBill.billNumber}</p>
                  <p className="text-2xl font-bold text-white mt-1">₹{selectedBill.totalAmount}</p>
                  <p className="text-sm text-slate-400">{selectedBill.slot} slot</p>
                </div>

                <div className="border-t border-slate-700 pt-4 space-y-2">
                  {selectedBill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm text-slate-200">
                      <span>{item.name} × {item.quantity}</span>
                      <span>₹{item.lineTotal}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-700 pt-4 space-y-2">
                  <p className="text-sm text-slate-300">
                    <span className="text-slate-500">Ordered:</span> {formatDateTime(selectedBill.orderedAt)}
                  </p>
                  <p className="text-sm text-slate-300">
                    <span className="text-slate-500">Delivered:</span> {formatDateTime(selectedBill.deliveredAt)}
                  </p>
                  {selectedBill.deliveryTimeLabel && (
                    <p className="text-sm text-emerald-400">
                      Total delivery time: {selectedBill.deliveryTimeLabel}
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-700 pt-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase mb-3">Timeline</p>
                  <div className="space-y-3">
                    {selectedBill.timeline.map((step, idx) => (
                      <div key={idx} className="flex gap-3">
                        <div className="w-2 h-2 mt-1.5 rounded-full bg-cyan-400 shrink-0" />
                        <div>
                          <p className="text-sm text-white">{step.label}</p>
                          <p className="text-xs text-slate-500">{formatDateTime(step.at)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "profile" && (
        <div className="max-w-2xl bg-slate-900/60 rounded-xl border border-cyan-400/20 p-6">
          <h2 className="text-lg font-semibold text-white mb-1">Shop profile</h2>
          <p className="text-sm text-slate-400 mb-6">Update your contact and shop details.</p>
          <form onSubmit={saveProfile} className="space-y-4">
            {[
              ["name", "Full name"],
              ["phone", "Phone"],
              ["shopAddress", "Shop address"],
              ["city", "City"],
              ["pinCode", "PIN code"],
              ["gstNumber", "GST number (optional)"],
              ["profileImageUrl", "Profile image URL (optional)"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-400 mb-1">{label}</label>
                <input
                  className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                  value={profileForm[key]}
                  onChange={(e) => setProfileForm({ ...profileForm, [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Latitude</label>
                <input
                  className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                  value={profileForm.lat}
                  onChange={(e) => setProfileForm({ ...profileForm, lat: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Longitude</label>
                <input
                  className="w-full border border-cyan-300/20 bg-slate-950/80 text-white rounded-lg px-3 py-2"
                  value={profileForm.lng}
                  onChange={(e) => setProfileForm({ ...profileForm, lng: e.target.value })}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={profileSaving}
              className="px-6 py-2.5 rounded-lg bg-cyan-500 text-white font-semibold disabled:opacity-50"
            >
              {profileSaving ? "Saving…" : "Save profile"}
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
