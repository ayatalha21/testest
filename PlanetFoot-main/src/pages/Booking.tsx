import { useState, useEffect } from "react";
import { Nav } from "@/components/landing/Nav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AvailabilityService, AvailableSlot } from "@/lib/AvailabilityService";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";
import { CheckCircle2, Clock, CalendarIcon, Users, AlertCircle, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useNavigate, Link } from "react-router-dom";

interface SportCategory {
  _id: string;
  code: string;
  label: string;
}

export default function Booking() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<SportCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeReservationsCount, setActiveReservationsCount] = useState<number>(0);
  const [isBlacklisted, setIsBlacklisted] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchWithAuth("/sport-categories");
        setCategories(data);
        if (data.length > 0) setSelectedCategory(data[0]._id);
      } catch (err) {
        toast.error("Erreur lors du chargement des catégories");
      }
    };
    loadCategories();

    // Load user restrictions (reservations count & blacklist)
    const token = localStorage.getItem("userToken");
    const userDataStr = localStorage.getItem("userData");
    if (token && userDataStr) {
      try {
        const parsed = JSON.parse(userDataStr);
        // Check reservations
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reservations?clientId=${parsed._id}`, {
          headers: { "Authorization": `Bearer ${token}` }
        })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            const count = data.filter(r => {
              const isPast = new Date(`${r.date}T${r.time.substring(0, 5)}:00`) < new Date();
              return !isPast && ["Confirmée", "En attente"].includes(r.status);
            }).length;
            setActiveReservationsCount(count);
          }
        });

        // Check blacklist
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/clients/${parsed._id}`)
        .then(res => res.json())
        .then(data => {
          if (data.isBlacklisted) setIsBlacklisted(true);
        });

        // Resume booking intent if it exists
        const pendingStr = sessionStorage.getItem("pendingBooking");
        if (pendingStr) {
          try {
            const pending = JSON.parse(pendingStr);
            setSelectedCategory(pending.categoryId);
            setSelectedDate(new Date(pending.date));
            setSelectedSlot({ time: pending.slotTime, isAvailable: true });
            setShowConfirm(true);
            sessionStorage.removeItem("pendingBooking");
          } catch (e) {
            console.error("Error restoring booking intent", e);
          }
        }
      } catch (e) {
        console.error("Error loading user state", e);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedCategory && selectedDate && categories.length > 0) {
      updateAvailability();
    }
  }, [selectedCategory, selectedDate, categories]);

  const updateAvailability = async () => {
    try {
      setLoading(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const availableSlots = await AvailabilityService.checkDailyAvailability(selectedCategory, dateStr, categories);
      setSlots(availableSlots);
    } catch (err) {
      toast.error("Erreur lors de la vérification des disponibilités");
    } finally {
      setLoading(false);
    }
  };

  const handleBookingClick = (slot: AvailableSlot) => {
    const token = localStorage.getItem("userToken");
    if (!token) {
      sessionStorage.setItem("pendingBooking", JSON.stringify({
        categoryId: selectedCategory,
        date: format(selectedDate, "yyyy-MM-dd"),
        slotTime: slot.time
      }));
      toast.info("Veuillez vous connecter pour confirmer votre réservation.");
      navigate("/login");
      return;
    }
    if (isBlacklisted) {
      toast.error("Votre compte nécessite une régularisation. Contactez-nous.");
      return;
    }
    if (activeReservationsCount >= 2) {
      toast.error("Vous avez déjà atteint la limite de réservations actives. Vous pourrez en créer une nouvelle après avoir consommé ou annulé les actuelles.");
      return;
    }
    setSelectedSlot(slot);
    setShowConfirm(true);
  };

  const confirmBooking = async () => {
    if (!selectedSlot) return;
    
    setIsSubmitting(true);
    try {
      const userDataStr = localStorage.getItem("userData");
      if (!userDataStr) {
          toast.error("Session expirée. Veuillez vous reconnecter.");
          navigate("/login");
          return;
      }
      const userData = JSON.parse(userDataStr);
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      
      // Map category code to backend param
      const category = categories.find(c => c._id === selectedCategory);
      const codeMap: Record<string, string> = { 'FOOT_6V6': '6v6', 'FOOT_7V7': '7v7', 'PADEL': 'Padel' };
      const categoryLabel = codeMap[category?.code || ''] || '6v6';

      await fetchWithAuth("/reservations", {
        method: "POST",
        body: JSON.stringify({
          clientId: userData._id,
          date: dateStr,
          time: selectedSlot.time,
          category: categoryLabel,
          canal: "web",
          status: "Confirmée"
        })
      });

      toast.success("Réservation confirmée !", {
        description: `Votre terrain est réservé pour le ${dateStr} à ${selectedSlot.time}.`
      });
      setShowConfirm(false);
      updateAvailability();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la réservation");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground pb-20">
      <Nav />
      
      <div className="container pt-32 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <header className="max-w-2xl">
            <Link to="/" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 mb-6 transition-colors group">
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span className="text-sm font-mono-pf uppercase tracking-widest">Retour à l'accueil</span>
            </Link>
            <p className="text-xs font-mono-pf uppercase tracking-[0.4em] text-primary mb-4">Réservations</p>
            <h1 className="font-display text-5xl md:text-7xl uppercase leading-none mb-6">
              Trouve ton <span className="text-primary">terrain</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Sélectionne ton sport et ta date pour voir les terrains disponibles en temps réel.
            </p>
          </header>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Filters Sidebar */}
          <Card className="lg:col-span-4 bg-card/40 border-border/40 backdrop-blur-xl shadow-2xl">
            <CardContent className="p-6 space-y-8">
              <div className="space-y-4">
                <label className="text-sm font-display uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" /> Catégorie de sport
                </label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="bg-muted/10 border-border/40 h-12">
                    <SelectValue placeholder="Choisir une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat._id} value={cat._id}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-display uppercase tracking-wider flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-primary" /> Date de session
                </label>
                <div className="border border-border/40 rounded-lg p-2 bg-muted/5">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    locale={fr}
                    disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                    className="rounded-md border-none"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Slots Grid */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between border-b border-border/20 pb-4">
              <h2 className="font-display text-2xl uppercase tracking-wide">
                Créneaux pour le <span className="text-primary">{format(selectedDate, "dd MMMM", { locale: fr })}</span>
              </h2>
              {loading && <span className="text-xs font-mono-pf animate-pulse text-primary">Actualisation des données...</span>}
            </div>

            {slots.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    disabled={!slot.isAvailable || loading}
                    onClick={() => handleBookingClick(slot)}
                    className={`
                      relative group p-5 rounded-xl border text-left transition-all duration-300
                      ${slot.isAvailable 
                        ? "border-border/60 bg-card/20 hover:border-primary hover:shadow-neon/10 hover:-translate-y-1" 
                        : "border-muted/10 bg-muted/5 opacity-50 cursor-not-allowed"}
                    `}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className={`
                          p-2.5 rounded-lg
                          ${slot.isAvailable ? "bg-primary/10 text-primary" : "bg-muted/20 text-muted-foreground"}
                        `}>
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-display text-xl uppercase">{slot.time}</div>
                          <div className="text-[11px] font-mono-pf uppercase tracking-[0.2em] text-muted-foreground mt-1">
                            {slot.isAvailable ? `${slot.terrainsCount! - slot.occupiedCount!} terrains libres` : slot.reason || "Indisponible"}
                          </div>
                        </div>
                      </div>
                      {slot.isAvailable && (
                        <div className="w-8 h-8 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : !loading && (
              <div className="py-20 text-center border border-dashed border-border/40 rounded-2xl bg-muted/5">
                <p className="text-muted-foreground italic font-mono-pf text-sm">Sélectionnez une catégorie et une date pour voir les créneaux disponibles.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent className="sm:max-w-md bg-card border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl font-display uppercase tracking-wider">
                <AlertCircle className="w-6 h-6 text-primary" /> Confirmer ?
            </DialogTitle>
            <DialogDescription className="text-base pt-2">
              Vous allez réserver un terrain le <span className="text-white font-bold">{format(selectedDate, "dd MMMM", { locale: fr })}</span> à <span className="text-primary font-bold">{selectedSlot?.time}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted/10 p-5 rounded-xl space-y-3 text-sm border border-border/20">
            <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-mono-pf uppercase text-xs tracking-widest">Catégorie :</span>
                <span className="font-bold text-white uppercase">{categories.find(c => c._id === selectedCategory)?.label}</span>
            </div>
            <div className="flex justify-between items-center border-t border-border/10 pt-3">
                <span className="text-muted-foreground font-mono-pf uppercase text-xs tracking-widest">Attribution :</span>
                <span className="font-bold text-white">Automatique</span>
            </div>
            <div className="flex justify-between border-t border-border/10 pt-3 items-center">
                <span className="text-muted-foreground font-mono-pf uppercase text-xs tracking-widest">Statut :</span>
                <span className="text-primary font-bold uppercase text-xs tracking-widest bg-primary/10 px-2 py-1 rounded">Confirmation immédiate</span>
            </div>
          </div>
          <DialogFooter className="mt-6 gap-3">
            <Button variant="ghost" className="uppercase font-mono-pf text-xs tracking-widest" onClick={() => setShowConfirm(false)} disabled={isSubmitting}>
              Annuler
            </Button>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground uppercase font-bold tracking-widest h-12 px-8 rounded-lg" onClick={confirmBooking} disabled={isSubmitting}>
              {isSubmitting ? "Traitement..." : "Confirmer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
