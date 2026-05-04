import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import pitch from "@/assets/pitch-aerial.jpg";

interface ScheduleWindow {
  start: string;
  end: string;
}

interface DaySchedule {
  isOpen: boolean;
  windows: ScheduleWindow[];
}

interface PricingRule {
  _id: string;
  categoryId: {
    label: string;
    code: string;
  };
  priceAmount: number;
}

export const Schedule = () => {
  const root = useRef<HTMLElement>(null);
  const [scheduleData, setScheduleData] = useState<any>(null);
  const [pricingData, setPricingData] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [bhRes, pricingRes] = await Promise.all([
          fetch(`${API_URL}/api/business-hours`),
          fetch(`${API_URL}/api/pricing`)
        ]);
        
        const bhData = await bhRes.json();
        const pData = await pricingRes.json();
        
        setScheduleData(bhData.current?.schedule || bhData.pending?.schedule);
        setPricingData(pData);
      } catch (err) {
        console.error("Error fetching landing data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!loading && scheduleData) {
      const ctx = gsap.context(() => {
        gsap.from(".sch-row", {
          x: -40,
          opacity: 0,
          stagger: 0.06,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: { trigger: ".sch-table", start: "top 80%" },
        });
        gsap.from(".tarif-card", {
          y: 40,
          opacity: 0,
          stagger: 0.1,
          scrollTrigger: { trigger: ".tarif-grid", start: "top 80%" },
        });
      }, root);
      return () => ctx.revert();
    }
  }, [loading, scheduleData]);

  const daysMapping: { [key: string]: string } = {
    "1": "Lundi",
    "2": "Mardi",
    "3": "Mercredi",
    "4": "Jeudi",
    "5": "Vendredi",
    "6": "Samedi",
    "7": "Dimanche"
  };

  if (loading) return null;

  return (
    <section ref={root} id="horaires" className="relative py-32 overflow-hidden">
      <img
        src={pitch}
        alt=""
        aria-hidden
        className="sch-pitch absolute inset-0 w-full h-[120%] object-cover opacity-15"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/80 to-background" />

      <div className="container relative max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-mono-pf uppercase tracking-[0.4em] text-primary mb-4">HORAIRES</p>
          <h2 className="font-display text-5xl md:text-7xl uppercase leading-none">
            Horaires<br /><span className="text-primary">d'ouverture</span>
          </h2>
        </div>
        
        <div className="sch-table border-t border-border">
          {scheduleData && Object.entries(daysMapping).map(([key, label]) => {
            const dayInfo = scheduleData[key] as DaySchedule;
            const hoursDisplay = dayInfo?.isOpen 
              ? dayInfo.windows.map(w => `${w.start} - ${w.end}`).join(", ")
              : "Fermé";
            
            return (
              <div
                key={key}
                className="sch-row flex items-center justify-between py-5 border-b border-border group hover:border-primary transition-colors"
              >
                <span className="font-display text-2xl uppercase group-hover:text-primary transition-colors">
                  {label}
                </span>
                <span className="font-mono-pf text-foreground">{hoursDisplay}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};