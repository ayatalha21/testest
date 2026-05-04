import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Marquee } from "@/components/landing/Marquee";
import { Categories } from "@/components/landing/Categories";
import { Stats } from "@/components/landing/Stats";
import { Gallery } from "@/components/landing/Gallery";
import { Showreel } from "@/components/landing/Showreel";
import { Schedule } from "@/components/landing/Schedule";
import { Rules } from "@/components/landing/Rules";
import { PricingSection } from "@/components/landing/PricingSection";
import { CtaFooter } from "@/components/landing/CtaFooter";

const Index = () => {
  return (
    <main className="bg-background text-foreground">
      <Nav />
      <Hero />
      <Marquee />
      <Categories />
      <Stats />
      <Gallery />
      <Showreel />
      <Schedule />
      <PricingSection />
      <Rules />
      <CtaFooter />
    </main>
  );
};

export default Index;
