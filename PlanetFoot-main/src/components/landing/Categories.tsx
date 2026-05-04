import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { categories as initialCategories } from "@/data/mock";

export const Categories = () => {
  const root = useRef<HTMLElement>(null);
  const [pricing, setPricing] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/pricing`)
      .then(res => res.json())
      .then(data => setPricing(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".cat-title-line", {
        y: 100,
        opacity: 0,
        stagger: 0.1,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: ".cat-title", start: "top 80%" },
      });

      gsap.utils.toArray<HTMLElement>(".cat-card").forEach((card, i) => {
        gsap.from(card, {
          y: 120,
          opacity: 0,
          rotateX: -25,
          duration: 1,
          ease: "power3.out",
          delay: i * 0.12,
          scrollTrigger: { trigger: card, start: "top 85%" },
        });

        // Tilt
        const onMove = (e: MouseEvent) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          gsap.to(card, {
            rotateY: (x - 0.5) * 18,
            rotateX: (y - 0.5) * -18,
            duration: 0.6,
            ease: "power2.out",
            transformPerspective: 1000,
            transformOrigin: "center",
          });
          const img = card.querySelector(".cat-img") as HTMLElement;
          if (img) gsap.to(img, { x: (x - 0.5) * -20, y: (y - 0.5) * -20, duration: 0.6 });
        };
        const onLeave = () =>
          gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "power3.out" });
        card.addEventListener("mousemove", onMove);
        card.addEventListener("mouseleave", onLeave);
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const dynamicCategories = initialCategories.map(c => {
    const codeMap: Record<string, string> = {
      "Football 6v6": "FOOT_6V6",
      "Football 7v7": "FOOT_7V7",
      "Padel": "PADEL"
    };
    const dbCode = codeMap[c.name];
    const dbPricing = pricing.find(p => p.categoryId?.code === dbCode);
    return { ...c, price: dbPricing ? dbPricing.priceAmount : c.price };
  });

  return (
    <section
      ref={root}
      id="categories"
      className="relative py-32 bg-background overflow-hidden"
    >
      <div className="container">
        <div className="cat-title flex flex-col md:flex-row md:items-end justify-between mb-20 gap-6">
          <h2 className="font-display text-6xl md:text-8xl uppercase leading-none">
            <span className="block overflow-hidden"><span className="cat-title-line inline-block">Choisis</span></span>
            <span className="block overflow-hidden"><span className="cat-title-line inline-block text-primary">ton terrain.</span></span>
          </h2>
          <p className="cat-title-line max-w-sm text-muted-foreground">
            Trois formats, une seule promesse : un créneau garanti, un terrain prêt à jouer.
          </p>
        </div>

        <div className="perspective-stadium grid md:grid-cols-3 gap-6">
          {dynamicCategories.map((c, i) => (
            <article
              key={c.id}
              className="cat-card preserve-3d group relative aspect-[3/4] rounded-2xl overflow-hidden bg-card border border-border cursor-pointer"
              style={{ transformStyle: "preserve-3d" }}
            >
              <img
                src={c.image}
                alt={c.name}
                className="cat-img absolute inset-0 w-full h-full object-cover scale-110 transition-transform duration-700 group-hover:scale-125"
                loading="lazy"
                width={1024}
                height={1280}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
              <div className="absolute inset-0 ring-1 ring-inset ring-primary/0 group-hover:ring-primary/40 transition" />

              <div className="absolute top-6 left-6 flex items-center gap-3">
                <span className="font-mono-pf text-xs text-primary">0{i + 1}</span>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">{c.tag}</span>
              </div>

              <div className="absolute bottom-0 inset-x-0 p-6 md:p-8" style={{ transform: "translateZ(40px)" }}>
                <h3 className="font-display text-3xl md:text-4xl uppercase mb-2">{c.name}</h3>
                <p className="text-sm text-muted-foreground mb-5 max-w-xs">{c.desc}</p>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="font-display text-3xl text-primary">
                      {c.price}<span className="text-base text-muted-foreground"> MAD</span>
                    </div>
                    <div className="text-xs font-mono-pf uppercase tracking-widest text-muted-foreground">
                      / {c.duration}
                    </div>
                  </div>
                  <button className="h-12 w-12 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center shadow-neon group-hover:scale-110 transition-transform">
                    →
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};