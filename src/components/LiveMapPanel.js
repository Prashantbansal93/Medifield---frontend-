import React from "react";

function buildEmbedUrl(lat, lng) {
  const safeLat = Number.isFinite(lat) ? lat : 26.9124;
  const safeLng = Number.isFinite(lng) ? lng : 75.7873;
  return `https://www.google.com/maps?q=${safeLat},${safeLng}&z=14&output=embed`;
}

export default function LiveMapPanel({ title, lat, lng, subtitle }) {
  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/60 backdrop-blur-xl overflow-hidden shadow-2xl">
      <div className="px-5 py-3 border-b border-white/10">
        <p className="text-cyan-300 text-xs uppercase tracking-widest font-semibold">
          {title}
        </p>
        {subtitle && <p className="text-slate-300 text-sm mt-1">{subtitle}</p>}
      </div>
      <iframe
        title={title}
        src={buildEmbedUrl(lat, lng)}
        className="w-full h-64 border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
