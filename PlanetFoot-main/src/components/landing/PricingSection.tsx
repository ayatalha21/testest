import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface PricingRule {
  _id: string;
  categoryId: {
    _id: string;
    code: string;
    label: string;
  };
  priceAmount: number;
  currency: string;
}

export const PricingSection = () => {
  const [pricing, setPricing] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/pricing`)
      .then(res => res.json())
      .then(data => {
        setPricing(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching pricing:", err);
        setLoading(false);
      });
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  if (loading) return null;
  if (pricing.length === 0) return null;

  return (
    <section id="tarifs" className="py-24 bg-muted/30 relative overflow-hidden">
      <div className="container px-4 mx-auto relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">Nos Tarifs</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Des tarifs simples et transparents pour chaque catégorie de sport. 
            Réservez votre créneau dès maintenant.
          </p>
        </div>

        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {pricing.map((item) => (
            <motion.div
              key={item._id}
              variants={itemVariants}
              className="bg-background rounded-2xl border p-8 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full"
            >
              <div className="mb-6">
                <h3 className="text-xl font-bold text-primary mb-2">{item.categoryId.label}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{item.priceAmount}</span>
                  <span className="text-muted-foreground font-medium">{item.currency} / Heure</span>
                </div>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                <li className="flex items-center gap-3 text-sm">
                  <Check className="h-4 w-4 text-primary" />
                  <span>Terrain aux normes internationales</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <Check className="h-4 w-4 text-primary" />
                  <span>Vestiaires et douches inclus</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <Check className="h-4 w-4 text-primary" />
                  <span>Parking sécurisé gratuit</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <Check className="h-4 w-4 text-primary" />
                  <span>Ballons et chasubles fournis</span>
                </li>
              </ul>

              <Button 
                onClick={() => navigate("/booking")}
                className="w-full rounded-xl py-6 text-lg font-semibold"
              >
                Réserver
              </Button>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Decorative background elements */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10" />
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -z-10" />
    </section>
  );
};
