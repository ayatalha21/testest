import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { rules } from "@/data/mock";

export const Rules = () => {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".rule-item", {
        x: -30,
        opacity: 0,
        stagger: 0.08,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="regles" className="relative py-32 bg-background">
      <div className="container max-w-4xl">
        <p className="text-xs font-mono-pf uppercase tracking-[0.4em] text-primary mb-4">UC-C13</p>
        <h2 className="font-display text-5xl md:text-7xl uppercase mb-16 leading-none">
          Règles<br /><span className="text-primary">du jeu.</span>
        </h2>

        <div className="border-t border-border">
          {rules.map((r, i) => (
            <div key={i} className="rule-item border-b border-border">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between gap-6 py-7 text-left group"
              >
                <div className="flex items-center gap-6">
                  <span className="font-mono-pf text-xs text-primary">0{i + 1}</span>
                  <span className="font-display text-2xl md:text-3xl uppercase group-hover:text-primary transition-colors">
                    {r.q}
                  </span>
                </div>
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-border text-2xl transition-all ${
                    open === i ? "bg-primary text-primary-foreground border-primary rotate-45" : ""
                  }`}
                >
                  +
                </span>
              </button>
              <div
                className="overflow-hidden transition-all duration-500 ease-stadium"
                style={{ maxHeight: open === i ? 200 : 0 }}
              >
                <p className="pb-7 pl-12 max-w-2xl text-muted-foreground leading-relaxed">
                  {r.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};