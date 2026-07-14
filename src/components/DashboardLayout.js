import React from "react";
import NotificationBell from "./NotificationBell";

const roleLabels = {
  RETAILER: "Pharmacy / Retailer",
  WHOLESALER: "Wholesaler",
  DELIVERY: "Delivery partner",
  ADMIN: "Administrator",
};

export default function DashboardLayout({
  user,
  pageTitle,
  pageSubtitle,
  onSignOut,
  children,
}) {
  const badge = roleLabels[user?.role] || user?.role || "User";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#0f172a_0%,_#020617_50%,_#020617_100%)] text-white">
      <header className="bg-slate-950/70 border-b border-cyan-400/20 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-cyan-900/60">
              M
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                Medifield
              </p>
              <p className="text-sm font-semibold text-white truncate">{pageTitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <NotificationBell />
            <span
              className="hidden sm:inline text-xs font-medium px-2.5 py-1 rounded-full bg-cyan-400/10 text-cyan-200 border border-cyan-300/30"
              title="Your role"
            >
              {badge}
            </span>
            <div className="text-right hidden md:block">
              <p className="text-sm font-medium text-white truncate max-w-[160px]">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-slate-400 truncate max-w-[160px]">
                {user?.email || ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="text-sm font-semibold text-rose-300 hover:text-white px-3 py-2 rounded-lg hover:bg-rose-500/20 transition"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {pageSubtitle && (
          <p className="text-slate-300 mb-8 text-lg">{pageSubtitle}</p>
        )}
        {children}
      </main>
    </div>
  );
}
