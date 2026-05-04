import { useState, useEffect } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Clock, CheckCircle2, AlertTriangle, CalendarIcon } from "lucide-react";

interface ModifyReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: any;
  clientId: string;
  onSuccess: () => void;
}

export function ModifyReservationModal({ isOpen, onClose, reservation, clientId, onSuccess }: ModifyReservationModalProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(reservation.date));
  const [selectedCategory, setSelectedCategory] = useState<string>(reservation.category || '6v6');
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchSlots();
    }
  }, [isOpen, selectedDate, selectedCategory]);

  const fetchSlots = async () => {
    if (!selectedDate || !selectedCategory) return;
    setLoading(true);
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reservations/availability?date=${dateStr}&category=${selectedCategory}`);
      if (!res.ok) throw new Error("Erreur de récupération des créneaux");
      const data = await res.json();
      setSlots(data.slots || []);
    } catch (error) {
      toast.error("Impossible de charger les disponibilités");
    } finally {
      setLoading(false);
    }
  };

  const handleModify = async (newTime: string) => {
    if (!window.confirm(`Confirmez-vous le déplacement de votre réservation au ${format(selectedDate, "dd/MM/yyyy")} à ${newTime} ?`)) return;
    
    setSubmitting(true);
    try {
      const token = localStorage.getItem("userToken");
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reservations/client/${reservation._id}/modify`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          clientId,
          newDate: format(selectedDate, "yyyy-MM-dd"),
          newTime,
          newCategory: selectedCategory
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Erreur lors de la modification");
      
      toast.success("Réservation modifiée avec succès. Un email de confirmation vous a été envoyé.");
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Impossible de modifier la réservation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl bg-card border-border shadow-2xl overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase text-primary">Modifier ma réservation</DialogTitle>
          <DialogDescription className="font-mono-pf text-muted-foreground mt-2">
            Ancien créneau : {format(new Date(reservation.date), "dd/MM/yyyy")} à {reservation.time} ({reservation.category})
          </DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-12 gap-6 mt-4">
          <div className="md:col-span-5 space-y-6">
            <div className="space-y-3">
              <label className="text-sm font-display uppercase text-primary">Catégorie</label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-muted/10 border-border/40">
                  <SelectValue placeholder="Choisir" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6v6">Football 6v6</SelectItem>
                  <SelectItem value="7v7">Football 7v7</SelectItem>
                  <SelectItem value="Padel">Padel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-display uppercase text-primary">Date</label>
              <div className="border border-border/40 rounded-lg p-2 bg-muted/5 inline-block w-full">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  locale={fr}
                  disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                  className="rounded-md border-none w-full"
                />
              </div>
            </div>
            
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 flex gap-3 text-amber-500/80 text-sm">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <p>La modification est irréversible. L'ancien créneau sera libéré immédiatement après confirmation.</p>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-border/20 pb-2">
              <h3 className="font-display text-lg uppercase">Créneaux disponibles</h3>
              {loading && <span className="text-xs font-mono-pf animate-pulse text-primary">Chargement...</span>}
            </div>

            <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
              {slots.length === 0 && !loading && (
                <div className="col-span-2 text-center py-8 text-muted-foreground text-sm italic font-mono-pf">
                  Aucun créneau disponible
                </div>
              )}
              {slots.map((slot) => {
                // If the slot is exactly the same as the old one, we mark it.
                const isSameSlot = selectedCategory === reservation.category && 
                                   format(selectedDate, "yyyy-MM-dd") === reservation.date && 
                                   slot.time === reservation.time;
                                   
                return (
                  <button
                    key={slot.time}
                    disabled={(!slot.isAvailable && !isSameSlot) || submitting || isSameSlot}
                    onClick={() => handleModify(slot.time)}
                    className={`
                      relative flex items-center justify-between p-3 rounded-lg border transition-all
                      ${isSameSlot 
                        ? "border-primary bg-primary/10 cursor-default"
                        : slot.isAvailable 
                          ? "border-border/60 bg-card/20 hover:border-primary cursor-pointer" 
                          : "border-muted/10 bg-muted/5 opacity-50 cursor-not-allowed"}
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <Clock className={`w-4 h-4 ${isSameSlot ? "text-primary" : slot.isAvailable ? "text-foreground" : "text-muted-foreground"}`} />
                      <span className="font-bold text-sm">{slot.time}</span>
                    </div>
                    {isSameSlot ? (
                      <span className="text-[10px] uppercase font-mono-pf text-primary">Actuel</span>
                    ) : slot.isAvailable ? (
                      <CheckCircle2 className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
