import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import {
  isValidEmail,
  isValidIndianPhone,
  getPasswordErrors,
} from "../utils/validation";

const API = "http://localhost:5000/api";
const VALID_ROLES = ["RETAILER", "WHOLESALER", "DELIVERY", "ADMIN"];
const ROLE_LABELS = {
  RETAILER: "Retailer",
  WHOLESALER: "Wholesaler",
  DELIVERY: "Delivery partner",
  ADMIN: "Admin",
};

export default function Registration() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "RETAILER",
    phone: "",
    aadhaarNumber: "",
    shopAddress: "",
    licenseNumber: "",
    gstNumber: "",
    profileImageUrl: "",
    documentUrls: "",
    vehicleType: "",
    vehicleNumber: "",
    drivingLicenseNumber: "",
    city: "",
    pinCode: "",
    adminCode: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleFromQuery = searchParams.get("role");
  const roleLocked = roleFromQuery && VALID_ROLES.includes(roleFromQuery);

  useEffect(() => {
    const r = searchParams.get("role");
    if (r && VALID_ROLES.includes(r)) {
      setFormData((prev) => ({ ...prev, role: r }));
    }
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const validate = () => {
    const next = {};
    if (!formData.name.trim()) next.name = "Name is required";
    if (!isValidEmail(formData.email)) {
      next.email = "Enter a valid email (e.g. name@company.com)";
    }
    if (!isValidIndianPhone(formData.phone)) {
      next.phone = "Enter a valid 10-digit Indian mobile (starts with 6–9)";
    }
    const pwErrors = getPasswordErrors(formData.password);
    if (pwErrors.length) {
      next.password = pwErrors.join(" · ");
    }
    if (formData.password !== formData.confirmPassword) {
      next.confirmPassword = "Passwords do not match";
    }
    if (formData.role === "RETAILER" || formData.role === "WHOLESALER") {
      if (!/^\d{12}$/.test(formData.aadhaarNumber)) next.aadhaarNumber = "Aadhaar must be 12 digits";
      if (!formData.shopAddress.trim()) next.shopAddress = "Shop address is required";
      if (!formData.licenseNumber.trim()) next.licenseNumber = "License number is required";
      if (formData.documentUrls.split(",").map((s) => s.trim()).filter(Boolean).length < 2) {
        next.documentUrls = "Add at least 2 document URLs separated by commas";
      }
    }
    if (formData.role === "DELIVERY") {
      if (!formData.vehicleType.trim()) next.vehicleType = "Vehicle type is required";
      if (!formData.vehicleNumber.trim()) next.vehicleNumber = "Vehicle number is required";
      if (!formData.drivingLicenseNumber.trim()) next.drivingLicenseNumber = "Driving license is required";
      if (!formData.city.trim()) next.city = "City is required";
    }
    if (formData.role === "ADMIN" && !formData.adminCode.trim()) {
      next.adminCode = "Admin code is required";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const { confirmPassword, documentUrls, ...payload } = formData;
      const profile = {
        aadhaarNumber: payload.aadhaarNumber,
        shopAddress: payload.shopAddress,
        licenseNumber: payload.licenseNumber,
        gstNumber: payload.gstNumber,
        profileImageUrl: payload.profileImageUrl,
        documentUrls: documentUrls.split(",").map((s) => s.trim()).filter(Boolean),
        vehicleType: payload.vehicleType,
        vehicleNumber: payload.vehicleNumber,
        drivingLicenseNumber: payload.drivingLicenseNumber,
        city: payload.city,
        pinCode: payload.pinCode,
        adminCode: payload.adminCode,
      };
      await axios.post(`${API}/auth/register`, {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: payload.password,
        role: payload.role,
        phone: payload.phone,
        profile,
      });
      navigate(`/signin?portal=${formData.role}`, { replace: true, state: { registered: true } });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Registration failed. Try again.";
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (name) =>
    `w-full border rounded-xl px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${
      fieldErrors[name] ? "border-red-400 bg-red-50/50" : "border-slate-200"
    }`;

  return (
    <AuthLayout authMode="register">
      <h2 className="text-2xl font-bold text-slate-900 mb-1">Create your account</h2>
      <p className="text-sm text-slate-500 mb-4">
        Register once, then sign in to access your dashboard.
      </p>
      {roleLocked && (
        <div className="mb-6 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-900 text-sm px-4 py-3">
          <span className="font-semibold">Selected portal:</span> {ROLE_LABELS[formData.role]}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {submitError && (
          <div className="rounded-lg bg-red-50 text-red-700 text-sm px-3 py-2 border border-red-200">
            {submitError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Full name
          </label>
          <input
            type="text"
            name="name"
            className={inputClass("name")}
            placeholder="e.g. Priya Sharma"
            value={formData.name}
            onChange={handleChange}
            autoComplete="name"
          />
          {fieldErrors.name && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Work email
          </label>
          <input
            type="email"
            name="email"
            className={inputClass("email")}
            placeholder="name@yourorganization.com"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
          />
          {fieldErrors.email && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
          )}
        </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Mobile number
          </label>
          <input
            type="tel"
            name="phone"
            className={inputClass("phone")}
            placeholder="10-digit mobile (e.g. 98765 43210)"
            value={formData.phone}
            onChange={handleChange}
            autoComplete="tel"
          />
          {fieldErrors.phone && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Password
          </label>
          <input
            type="password"
            name="password"
            className={inputClass("password")}
            placeholder="Create a strong password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
          />
          {fieldErrors.password && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
          )}
          <p className="text-xs text-slate-500 mt-1">
            8+ characters, upper &amp; lower case, number, special character.
          </p>
        </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Confirm password
          </label>
          <input
            type="password"
            name="confirmPassword"
            className={inputClass("confirmPassword")}
            placeholder="Re-enter your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
          />
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>
          )}
        </div>
        {!roleLocked && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Account type
            </label>
            <select
              name="role"
              className={inputClass("role")}
              value={formData.role}
              onChange={handleChange}
            >
              <option value="RETAILER">Retailer (Pharmacy)</option>
              <option value="WHOLESALER">Wholesaler</option>
              <option value="DELIVERY">Delivery partner</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        )}
        </div>

        {(formData.role === "RETAILER" || formData.role === "WHOLESALER") && (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Aadhaar number</label>
              <input type="text" name="aadhaarNumber" className={inputClass("aadhaarNumber")} value={formData.aadhaarNumber} onChange={handleChange} placeholder="12-digit Aadhaar" />
              {fieldErrors.aadhaarNumber && <p className="text-xs text-red-600 mt-1">{fieldErrors.aadhaarNumber}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Shop address</label>
              <input type="text" name="shopAddress" className={inputClass("shopAddress")} value={formData.shopAddress} onChange={handleChange} placeholder="Full shop/warehouse address" />
              {fieldErrors.shopAddress && <p className="text-xs text-red-600 mt-1">{fieldErrors.shopAddress}</p>}
            </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Drug license number</label>
              <input type="text" name="licenseNumber" className={inputClass("licenseNumber")} value={formData.licenseNumber} onChange={handleChange} placeholder="License no." />
              {fieldErrors.licenseNumber && <p className="text-xs text-red-600 mt-1">{fieldErrors.licenseNumber}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Verification documents (comma-separated URLs)</label>
              <input type="text" name="documentUrls" className={inputClass("documentUrls")} value={formData.documentUrls} onChange={handleChange} placeholder="https://doc1, https://doc2" />
              {fieldErrors.documentUrls && <p className="text-xs text-red-600 mt-1">{fieldErrors.documentUrls}</p>}
            </div>
          </>
        )}

        {formData.role === "DELIVERY" && (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle type</label>
              <input type="text" name="vehicleType" className={inputClass("vehicleType")} value={formData.vehicleType} onChange={handleChange} placeholder="Bike / Scooty" />
              {fieldErrors.vehicleType && <p className="text-xs text-red-600 mt-1">{fieldErrors.vehicleType}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle number</label>
              <input type="text" name="vehicleNumber" className={inputClass("vehicleNumber")} value={formData.vehicleNumber} onChange={handleChange} placeholder="RJ14AB1234" />
              {fieldErrors.vehicleNumber && <p className="text-xs text-red-600 mt-1">{fieldErrors.vehicleNumber}</p>}
            </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Driving license number</label>
              <input type="text" name="drivingLicenseNumber" className={inputClass("drivingLicenseNumber")} value={formData.drivingLicenseNumber} onChange={handleChange} placeholder="DL-XXXX" />
              {fieldErrors.drivingLicenseNumber && <p className="text-xs text-red-600 mt-1">{fieldErrors.drivingLicenseNumber}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
              <input type="text" name="city" className={inputClass("city")} value={formData.city} onChange={handleChange} placeholder="Jaipur" />
              {fieldErrors.city && <p className="text-xs text-red-600 mt-1">{fieldErrors.city}</p>}
            </div>
            </div>
          </>
        )}

        {formData.role === "ADMIN" && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Admin access code</label>
            <input type="text" name="adminCode" className={inputClass("adminCode")} value={formData.adminCode} onChange={handleChange} placeholder="Enter platform admin code" />
            {fieldErrors.adminCode && <p className="text-xs text-red-600 mt-1">{fieldErrors.adminCode}</p>}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition shadow-md"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
