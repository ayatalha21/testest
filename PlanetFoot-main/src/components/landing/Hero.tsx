import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import heroBall from "@/assets/hero-ball.jpg";
import { Link } from "react-router-dom";

export const Hero = () => {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(".hero-eyebrow", { y: 30, opacity: 0, duration: 0.8 })
        .from(
          ".hero-word",
          { y: 120, opacity: 0, rotateX: -80, stagger: 0.12, duration: 1.1, transformOrigin: "50% 100%" },
          "-=0.4",
        )
        .from(".hero-sub", { y: 30, opacity: 0, duration: 0.8 }, "-=0.5")
        .from(".hero-cta", { y: 20, opacity: 0, stagger: 0.1, duration: 0.6 }, "-=0.4")
        .from(".hero-meta", { opacity: 0, y: 20, stagger: 0.08, duration: 0.6 }, "-=0.3")
        .from(".hero-ball", { scale: 0.6, opacity: 0, rotate: -180, duration: 1.6, ease: "expo.out" }, 0.2);

      // Ball: continuous float + scroll parallax
      gsap.to(".hero-ball", {
        y: "+=18",
        rotate: "+=8",
        duration: 4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });

      gsap.to(".hero-ball", {
        yPercent: 30,
        rotate: 25,
        scale: 0.85,
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });

      // 3D tilt on mouse
      const onMove = (e: MouseEvent) => {
        const { innerWidth: w, innerHeight: h } = window;
        const rx = ((e.clientY / h) - 0.5) * -10;
        const ry = ((e.clientX / w) - 0.5) * 14;
        gsap.to(".hero-ball", { rotateX: rx, rotateY: ry, duration: 1.2, ease: "power2.out", overwrite: "auto" });
      };
      window.addEventListener("mousemove", onMove);

      // Scan line
      gsap.to(".scan", { y: "100vh", duration: 4, repeat: -1, ease: "none" });

      return () => window.removeEventListener("mousemove", onMove);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      className="relative min-h-screen overflow-hidden bg-gradient-dark perspective-stadium"
    >
      {/* Pitch grid */}
      <div className="absolute inset-0 bg-grid-pitch opacity-60" />
      {/* Glow */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-primary/15 blur-[140px] pointer-events-none" />
      {/* Scan line */}
      <div className="scan absolute inset-x-0 -top-1 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-40" />

      <div className="container relative z-10 pt-40 pb-24 grid lg:grid-cols-12 gap-10 items-center min-h-screen">
        <div className="lg:col-span-7">
          <p className="hero-eyebrow inline-flex items-center gap-3 text-xs font-mono-pf uppercase tracking-[0.3em] text-primary mb-8">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-neon" />
            Complexe sportif · Casablanca
          </p>

          <h1 className="font-display text-[clamp(3.5rem,11vw,11rem)] leading-[0.85] uppercase">
            <span className="block overflow-hidden">
              <span className="hero-word inline-block">Joue</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-word inline-block text-stroke-primary">comme</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-word inline-block">
                un <span className="text-primary">pro</span>.
              </span>
            </span>
          </h1>

          <p className="hero-sub mt-8 max-w-md text-muted-foreground text-lg leading-relaxed">
            Réservez votre terrain en quelques secondes.
            Football <span className="text-foreground">6v6</span>, <span className="text-foreground">7v7</span> ou <span className="text-foreground">padel</span> — créneaux disponibles en temps réel.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link to="/booking" className="hero-cta group relative inline-flex items-center gap-3 px-8 py-4 bg-primary text-primary-foreground font-display text-lg uppercase tracking-wider rounded-md shadow-neon hover:shadow-[0_0_60px_hsl(var(--primary)/0.7)] transition-shadow ease-stadium">
              Réserver maintenant
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link to="/booking" className="hero-cta inline-flex items-center gap-3 px-8 py-4 border border-border text-foreground font-display text-lg uppercase tracking-wider rounded-md hover:border-primary hover:text-primary transition-colors">
              Voir les dispos
            </Link>
          </div>

          <div className="mt-16 flex flex-wrap gap-x-12 gap-y-6">
            {[
              ["12", "Terrains"],
              ["18h/j", "Ouverture"],
              ["98%", "Satisfaction"],
            ].map(([v, l]) => (
              <div key={l} className="hero-meta">
                <div className="font-display text-3xl text-primary">{v}</div>
                <div className="text-xs font-mono-pf uppercase tracking-widest text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 relative h-[400px] lg:h-[600px] preserve-3d">
          <div className="hero-ball absolute inset-0 preserve-3d">
            <div className="absolute inset-0 rounded-full bg-primary/40 blur-3xl scale-90" />
            <img
              src={heroBall}
              alt="Ballon de football néon vert sur terrain de stade illuminé"
              className="relative z-10 w-full h-full object-cover rounded-full shadow-deep ring-1 ring-primary/30"
              width={1200}
              height={1200}
            />
            {/* Orbit ring */}
            <div
              className="absolute inset-[-30px] rounded-full border border-primary/30"
              style={{ transform: "rotateX(70deg)" }}
            />
            <div
              className="absolute inset-[-60px] rounded-full border border-gold/20"
              style={{ transform: "rotateX(70deg) rotateZ(45deg)" }}
            />
          </div>
        </div>
      </div>

      {/* Scroll hint */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-muted-foreground">
        <span className="text-[10px] font-mono-pf uppercase tracking-[0.4em]">Scroll</span>
        <div className="h-10 w-px bg-gradient-to-b from-primary to-transparent" />
      </div>
    </section>
  );
};