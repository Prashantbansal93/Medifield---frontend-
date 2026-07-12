import React, { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";

const PORTAL_LABELS = {
  RETAILER: "Pharmacy & Retailer",
  WHOLESALER: "Wholesaler",
  DELIVERY: "Delivery Partner",
  ADMIN: "Administrator",
};

export default function PortalEntry() {
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "RETAILER";

  const label = useMemo(() => PORTAL_LABELS[role] || "Portal", [role]);

  return (
    <AuthLayout authMode="signin">
      <h2 className="text-xl font-bold text-slate-900 mb-1">{label} portal</h2>
      <p className="text-sm text-slate-500 mb-6">
        Continue with your account or create a new one for this role.
      </p>
      <div className="space-y-3">
        <Link
          to={`/signin?portal=${role}`}
          className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition shadow-md"
        >
          Sign in
        </Link>
        <Link
          to={`/register?role=${role}`}
          className="block w-full text-center border border-slate-300 text-slate-800 hover:bg-slate-50 font-semibold py-3 rounded-lg transition"
        >
          Sign up
        </Link>
        <Link
          to="/"
          className="block text-center text-sm text-slate-600 hover:text-slate-900 mt-2"
        >
          Back to all portals
        </Link>
      </div>
    </AuthLayout>
  );
}
