import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import showreel1 from "@/assets/showreel-1.mp4.asset.json";
import showreel2 from "@/assets/showreel-2.mp4.asset.json";

export const Showreel = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".reel-frame", {
        scale: 0.8,
        opacity: 0,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });
      gsap.to(".reel-frame", {
        rotateY: 12,
        rotateX: -4,
        scrollTrigger: {
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5,
        },
      });
      gsap.from(".reel-stripe", {
        x: (i) => (i % 2 === 0 ? -200 : 200),
        opacity: 0,
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="showreel"
      className="relative py-32 bg-background overflow-hidden perspective-stadium"
    >
      <div className="absolute inset-0 bg-grid-pitch opacity-30" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[700px] rounded-full bg-primary/10 blur-[180px]" />

      <div className="container relative">
        <div className="text-center mb-16">
          <p className="reel-stripe text-xs font-mono-pf uppercase tracking-[0.4em] text-primary mb-4">
            Showreel · 2026
          </p>
          <h2 className="reel-stripe font-display text-6xl md:text-8xl uppercase leading-none">
            L'expérience<br /><span className="text-stroke">Planète Foot</span>
          </h2>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 preserve-3d">
          <div className="reel-frame lg:col-span-2 relative aspect-video rounded-xl overflow-hidden border border-border bg-card shadow-deep">
            <video
              src={showreel1.url}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 ring-1 ring-inset ring-primary/20" />
            <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
              <span className="text-[10px] font-mono-pf uppercase tracking-widest">Live · 4K</span>
            </div>
          </div>
          <div className="reel-frame relative aspect-video lg:aspect-auto rounded-xl overflow-hidden border border-border bg-card shadow-deep">
            <video
              src={showreel2.url}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="font-display text-xl uppercase">Vue aérienne</p>
              <p className="text-xs text-muted-foreground font-mono-pf uppercase tracking-widest">Drone · Nuit</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};