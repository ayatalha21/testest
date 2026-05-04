export const Marquee = () => {
  const items = ["6v6", "7v7", "PADEL", "RÉSERVATION TEMPS RÉEL", "ABONNEMENTS", "OUVERT 7J/7"];
  return (
    <div className="relative border-y border-border bg-background overflow-hidden py-6">
      <div className="flex gap-12 animate-[marquee_30s_linear_infinite] whitespace-nowrap font-display text-3xl uppercase tracking-wider">
        {[...items, ...items, ...items].map((it, i) => (
          <span key={i} className="flex items-center gap-12">
            <span className={i % 2 === 0 ? "text-foreground" : "text-stroke-primary"}>{it}</span>
            <span className="text-primary text-2xl">●</span>
          </span>
        ))}
      </div>
      <style>{`@keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-33.333%) } }`}</style>
    </div>
  );
};