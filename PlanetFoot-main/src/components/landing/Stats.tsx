import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { stats } from "@/data/mock";

export const Stats = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".stat-num").forEach((el) => {
        const target = Number(el.dataset.value);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 2,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
          onUpdate: () => {
            el.textContent = Math.round(obj.v).toLocaleString();
          },
        });
      });

      gsap.from(".stat-block", {
        y: 60,
        opacity: 0,
        stagger: 0.12,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative py-24 bg-gradient-pitch border-y border-border">
      <div className="container grid grid-cols-2 lg:grid-cols-4 gap-8">
        {stats.map((s) => (
          <div key={s.label} className="stat-block text-center md:text-left">
            <div className="font-display text-5xl md:text-7xl text-primary leading-none flex items-baseline justify-center md:justify-start gap-1">
              <span className="stat-num" data-value={s.value}>0</span>
              <span className="text-2xl md:text-3xl text-foreground">{s.suffix}</span>
            </div>
            <div className="mt-3 text-xs font-mono-pf uppercase tracking-[0.3em] text-muted-foreground">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};