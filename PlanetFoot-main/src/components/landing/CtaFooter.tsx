import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { Link } from "react-router-dom";

export const CtaFooter = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".cta-word", {
        y: 200,
        opacity: 0,
        rotateX: -90,
        stagger: 0.1,
        duration: 1.1,
        ease: "power4.out",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });
      gsap.from(".cta-btn", {
        scale: 0.7,
        opacity: 0,
        duration: 0.8,
        ease: "back.out(1.6)",
        scrollTrigger: { trigger: root.current, start: "top 70%" },
        delay: 0.5,
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <footer ref={root} className="relative pt-32 pb-12 bg-gradient-pitch overflow-hidden perspective-stadium">
      <div className="absolute inset-0 bg-grid-pitch opacity-30" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[900px] rounded-full bg-primary/15 blur-[200px]" />

      <div className="container relative text-center">
        <h2 className="font-display text-[clamp(4rem,15vw,16rem)] uppercase leading-[0.85] preserve-3d">
          <span className="block overflow-hidden">
            <span className="cta-word inline-block">Prêt à</span>
          </span>
          <span className="block overflow-hidden">
            <span className="cta-word inline-block text-primary">jouer</span>
            <span className="cta-word inline-block">?</span>
          </span>
        </h2>

        <Link to="/booking" className="cta-btn mt-10 inline-flex items-center gap-3 px-12 py-5 bg-primary text-primary-foreground font-display text-2xl uppercase tracking-wider rounded-md shadow-neon hover:shadow-[0_0_80px_hsl(var(--primary)/0.8)] transition-all hover:scale-105">
          Réserver mon créneau
          <span>→</span>
        </Link>

        <div className="mt-32 pt-10 border-t border-border grid md:grid-cols-3 gap-8 text-left">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-primary text-primary-foreground font-display">P</span>
              <span className="font-display text-xl">PLANÈTE<span className="text-primary">.</span>FOOT</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Le complexe sportif premium pour vivre le foot et le padel comme jamais.
            </p>
          </div>
          <div>
            <p className="font-mono-pf text-xs uppercase tracking-widest text-primary mb-4">Contact</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>contact@planetefoot.ma</li>
              <li>+212 5 22 00 00 00</li>
              <li>Casablanca, Maroc</li>
            </ul>
          </div>
          <div>
            <p className="font-mono-pf text-xs uppercase tracking-widest text-primary mb-4">Légal</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#regles" className="hover:text-primary transition">Règles d'usage</a></li>
              <li><a href="#" className="hover:text-primary transition">CGU</a></li>
              <li><a href="#" className="hover:text-primary transition">Confidentialité</a></li>
            </ul>
          </div>
        </div>

        <p className="mt-12 text-xs font-mono-pf uppercase tracking-widest text-muted-foreground">
          © 2026 Planète Foot · Tous droits réservés
        </p>
      </div>
    </footer>
  );
};