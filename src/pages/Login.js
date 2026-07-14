import React, { useState, useMemo } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { isValidEmail } from "../utils/validation";
import { disconnectSocket } from "../utils/socket";

const API = "http://localhost:5000/api";

const PORTAL_LABELS = {
  RETAILER: "Pharmacy & retail",
  WHOLESALER: "Wholesaler",
  DELIVERY: "Delivery",
  ADMIN: "Administration",
};

export default function Login({ setUser }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const portalParam = searchParams.get("portal");

  const portalHint = useMemo(() => {
    if (!portalParam || !PORTAL_LABELS[portalParam]) return null;
    return PORTAL_LABELS[portalParam];
  }, [portalParam]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError("");
    setEmailError("");
    setPasswordError("");

    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      setEmailError("Enter a valid email address");
      return;
    }
    if (!password) {
      setPasswordError("Password is required");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/login`, {
        email: trimmed,
        password,
      });

      const user = res.data.user;
      localStorage.setItem("token", res.data.token);
      if (res.data.refreshToken) {
        localStorage.setItem("refreshToken", res.data.refreshToken);
      }
      localStorage.setItem("user", JSON.stringify(user));
      disconnectSocket();
      setUser(user);

      if (user.role === "RETAILER") navigate("/retailer", { replace: true });
      else if (user.role === "WHOLESALER") navigate("/wholesaler", { replace: true });
      else if (user.role === "DELIVERY") navigate("/delivery", { replace: true });
      else if (user.role === "ADMIN") navigate("/admin", { replace: true });
      else navigate("/retailer", { replace: true });
    } catch (err) {
      setFormError(
        err.response?.data?.message || err.message || "Sign in failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout authMode="signin">
      <h2 className="text-2xl font-bold text-slate-900 mb-1">Welcome back</h2>
      <p className="text-sm text-slate-500 mb-5">
        Enter the credentials for your Medifield account. After sign-in you are
        taken to the workspace that matches your registered role.
      </p>
      {portalHint && (
        <div className="mb-6 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-900 text-sm px-4 py-3">
          <span className="font-semibold">Portal:</span> {portalHint}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-5" noValidate>
        {formError && (
          <div className="rounded-lg bg-red-50 text-red-700 text-sm px-3 py-2 border border-red-200">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Email
          </label>
          <input
            type="email"
            className={`w-full border rounded-xl px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${
              emailError ? "border-red-400 bg-red-50/50" : "border-slate-200"
            }`}
            placeholder="name@yourorganization.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailError("");
              setFormError("");
            }}
            autoComplete="email"
          />
          {emailError && (
            <p className="text-xs text-red-600 mt-1">{emailError}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Password
          </label>
          <input
            type="password"
            className={`w-full border rounded-xl px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${
              passwordError ? "border-red-400 bg-red-50/50" : "border-slate-200"
            }`}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError("");
              setFormError("");
            }}
            autoComplete="current-password"
          />
          {passwordError && (
            <p className="text-xs text-red-600 mt-1">{passwordError}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition shadow-md"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthLayout>
  );
}
