import React from "react";
import { Link } from "react-router-dom";

const HERO_IMG =
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80";

const portals = [
  {
    role: "RETAILER",
    title: "Pharmacy & retail",
    blurb: "Order stock, manage cart, and schedule deliveries to your store.",
    image:
      "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80",
    gradient: "from-blue-600 to-cyan-600",
  },
  {
    role: "WHOLESALER",
    title: "Wholesaler",
    blurb: "Receive orders, accept fulfilment, and coordinate dispatch.",
    image:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80",
    gradient: "from-indigo-600 to-violet-600",
  },
  {
    role: "DELIVERY",
    title: "Delivery",
    blurb: "Confirm pickups and deliveries with secure OTP verification.",
    image:
      "https://images.unsplash.com/photo-1566576721346-d4a3b4e0d0bb?auto=format&fit=crop&w=800&q=80",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    role: "ADMIN",
    title: "Administration",
    blurb: "Oversee the network, users, and operations from one place.",
    image:
      "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=800&q=80",
    gradient: "from-slate-700 to-slate-900",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-sm shadow-lg">
              M
            </span>
            <span className="font-semibold tracking-tight">Medifield</span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href="#portals"
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition"
            >
              Explore portals
            </a>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,_#0ea5e9_0%,_#020617_45%,_#020617_100%)]" />
        <div className="absolute inset-0 opacity-40">
          <img
            src={HERO_IMG}
            alt=""
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-24 lg:pt-24 lg:pb-32">
          <div className="max-w-2xl">
            <p className="text-cyan-300 text-sm font-semibold uppercase tracking-widest mb-4">
              AI-enabled pharma supply network
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-6">
              A high-speed control tower for pharmacies, wholesalers, and delivery.
            </h1>
            <p className="text-lg text-slate-300 leading-relaxed mb-10">
              Choose your portal card below. Card click takes you to role-specific
              sign-in and sign-up options.
            </p>
          </div>
        </div>
      </section>

      <section
        id="portals"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24"
      >
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
            Choose your portal
          </h2>
          <p className="text-slate-400">
            Four entry points—same trusted login. We route you to the right
            workspace after you authenticate.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 lg:gap-8">
          {portals.map((p) => (
            <Link
              key={p.role}
              to={`/portal?role=${p.role}`}
              className="group rounded-2xl overflow-hidden bg-slate-900/50 border border-white/10 hover:border-white/20 transition shadow-xl flex flex-col"
            >
              <div className="relative h-48 sm:h-52 overflow-hidden">
                <img
                  src={p.image}
                  alt=""
                  className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${p.gradient} opacity-50 mix-blend-multiply`}
                />
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-xl font-bold text-white drop-shadow-md">
                    {p.title}
                  </h3>
                </div>
              </div>
              <div className="p-6 flex flex-col flex-1">
                <p className="text-slate-400 text-sm leading-relaxed flex-1 mb-6">
                  {p.blurb}
                </p>
                <div className={`text-center py-3 rounded-xl font-semibold text-white bg-gradient-to-r ${p.gradient} hover:opacity-95 transition shadow-md`}>
                  Enter {p.title} portal
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-10 text-center text-slate-500 text-sm">
        <p>© {new Date().getFullYear()} Medifield · Supply chain demo platform</p>
      </footer>
    </div>
  );
}
