import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import g1 from "@/assets/gallery-1.jpg";
import g2 from "@/assets/gallery-2.jpg";
import g3 from "@/assets/gallery-3.jpg";
import g4 from "@/assets/gallery-4.jpg";

const items = [
  { src: g1, label: "Performance" },
  { src: g2, label: "Action" },
  { src: g3, label: "Vestiaires" },
  { src: g4, label: "Victoire" },
  { src: g1, label: "Détail" },
  { src: g2, label: "Lumière" },
];

export const Gallery = () => {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const t = track.current!;
      const distance = t.scrollWidth - window.innerWidth + 64;
      gsap.to(t, {
        x: -distance,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => `+=${distance}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative bg-background overflow-hidden h-screen">
      <div className="absolute top-10 left-0 right-0 z-10 container flex items-end justify-between">
        <h2 className="font-display text-5xl md:text-7xl uppercase leading-none">
          Le<br /><span className="text-primary">complexe</span>
        </h2>
        <div className="hidden md:block text-xs font-mono-pf uppercase tracking-[0.3em] text-muted-foreground">
          Scroll pour explorer →
        </div>
      </div>

      <div className="absolute inset-0 flex items-center">
        <div ref={track} className="flex gap-6 pl-8 will-change-transform">
          {items.map((it, i) => (
            <figure
              key={i}
              className="relative shrink-0 w-[70vw] md:w-[42vw] h-[70vh] rounded-xl overflow-hidden border border-border group"
            >
              <img
                src={it.src}
                alt={it.label}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
              <figcaption className="absolute bottom-6 left-6 flex items-center gap-3">
                <span className="font-mono-pf text-xs text-primary">0{i + 1}</span>
                <span className="font-display text-2xl uppercase">{it.label}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};