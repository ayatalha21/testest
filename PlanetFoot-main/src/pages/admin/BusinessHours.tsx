import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Plus, X, AlertTriangle, Calendar as CalendarIcon, Clock, Trash2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

// --- Types ---
type TimeWindow = { start: string; end: string };
type DaySchedule = { isOpen: boolean; windows: TimeWindow[] };
type WeeklySchedule = Record<string, DaySchedule>;

type ExceptionalClosure = {
  _id: string;
  date: string;
  closureType: "FULL_DAY" | "PARTIAL";
  startTime: string | null;
  endTime: string | null;
  reason: string;
};

type ImpactedReservation = {
  _id: string;
  reservationCode: string;
  date: string;
  time: string;
  clientName: string;
  status: string;
};

type BusinessHoursResponse = {
  current: { validFrom: string; schedule: WeeklySchedule } | null;
  pending: { validFrom: string; schedule: WeeklySchedule } | null;
};

const DAYS = [
  { id: "1", label: "Lundi" },
  { id: "2", label: "Mardi" },
  { id: "3", label: "Mercredi" },
  { id: "4", label: "Jeudi" },
  { id: "5", label: "Vendredi" },
  { id: "6", label: "Samedi" },
  { id: "7", label: "Dimanche" },
];

const DEFAULT_SCHEDULE: WeeklySchedule = Object.fromEntries(
  DAYS.map((d) => [d.id, { isOpen: true, windows: [{ start: "08:00", end: "23:00" }] }])
);

// --- Utils ---
const timeToMins = (t: string) => {
  if (!t) return 0;
  if (t === '23:59') return 1439;
  if (t === '00:00') return 1440; 
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

export default function BusinessHours() {
  const [schedule, setSchedule] = useState<WeeklySchedule>(DEFAULT_SCHEDULE);
  const [pendingSchedule, setPendingSchedule] = useState<{ validFrom: string; schedule: WeeklySchedule } | null>(null);
  const [closures, setClosures] = useState<ExceptionalClosure[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPastClosures, setShowPastClosures] = useState(false);

  // Modal states
  const [impactModalOpen, setImpactModalOpen] = useState(false);
  const [impactData, setImpactData] = useState<{
    validFrom: string;
    message?: string;
    confirmedImpacted: ImpactedReservation[];
    pendingImpacted: ImpactedReservation[];
  } | null>(null);

  const [closureModalOpen, setClosureModalOpen] = useState(false);
  const [newClosure, setNewClosure] = useState<Partial<ExceptionalClosure>>({
    closureType: "FULL_DAY",
    date: "",
    startTime: "",
    endTime: "",
    reason: "",
  });
  
  const [closureImpactModalOpen, setClosureImpactModalOpen] = useState(false);
  const [closureImpactData, setClosureImpactData] = useState<ImpactedReservation[]>([]);

  const [deleteClosureId, setDeleteClosureId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [hoursRes, closuresRes] = await Promise.all([
        fetch(`${API}/api/business-hours`),
        fetch(`${API}/api/exceptional-closures`)
      ]);

      if (hoursRes.ok) {
        const hoursData: BusinessHoursResponse = await hoursRes.json();
        if (hoursData.current) {
          setSchedule(hoursData.current.schedule);
        }
        setPendingSchedule(hoursData.pending);
      }
      if (closuresRes.ok) {
        setClosures(await closuresRes.json());
      }
    } catch (error) {
      toast.error("Erreur de chargement des données.");
    } finally {
      setLoading(false);
    }
  };

  // --- Schedule Handlers ---
  const handleToggleDay = (dayId: string, isOpen: boolean) => {
    setSchedule((prev) => {
      const currentDay = prev[dayId] || { windows: [] };
      return {
        ...prev,
        [dayId]: { 
          ...currentDay, 
          isOpen, 
          windows: currentDay.windows.length === 0 ? [{ start: "08:00", end: "23:00" }] : currentDay.windows 
        },
      };
    });
  };

  const handleTimeChange = (dayId: string, windowIdx: number, field: "start" | "end", value: string) => {
    setSchedule((prev) => {
      const newWindows = [...prev[dayId].windows];
      newWindows[windowIdx] = { ...newWindows[windowIdx], [field]: value };
      return { ...prev, [dayId]: { ...prev[dayId], windows: newWindows } };
    });
  };

  const handleAddWindow = (dayId: string) => {
    setSchedule((prev) => {
      if (prev[dayId].windows.length >= 2) return prev;
      return {
        ...prev,
        [dayId]: {
          ...prev[dayId],
          windows: [...prev[dayId].windows, { start: "14:00", end: "23:00" }],
        },
      };
    });
  };

  const handleRemoveWindow = (dayId: string, windowIdx: number) => {
    setSchedule((prev) => {
      const newWindows = prev[dayId].windows.filter((_, idx) => idx !== windowIdx);
      return { ...prev, [dayId]: { ...prev[dayId], windows: newWindows } };
    });
  };

  const validateSchedule = () => {
    for (const [dayId, dayData] of Object.entries(schedule)) {
      if (!dayData.isOpen) continue;
      const dayLabel = DAYS.find(d => d.id === dayId)?.label;
      
      if (dayData.windows.length === 0) {
         toast.error(`Une plage horaire est requise pour le jour ${dayLabel} si ouvert.`);
         return false;
      }

      for (const w of dayData.windows) {
        if (!w.start || !w.end) {
          toast.error(`Heures incomplètes pour le ${dayLabel}.`);
          return false;
        }
        const sMins = timeToMins(w.start);
        let eMins = timeToMins(w.end);
        if (w.end === '00:00') eMins = 1440; // End of day

        if (sMins >= eMins) {
           toast.error("L'heure de fin doit être supérieure à l'heure de début");
           return false;
        }
        if (eMins > 1439 && w.end !== '23:59' && w.end !== '00:00') {
           toast.error("L'heure de fermeture ne peut pas dépasser 23:59");
           return false;
        }
      }
      if (dayData.windows.length === 2) {
        const eMins1 = timeToMins(dayData.windows[0].end === '00:00' ? '24:00' : dayData.windows[0].end);
        const sMins2 = timeToMins(dayData.windows[1].start);
        if (eMins1 >= sMins2) {
           toast.error("Les plages horaires se chevauchent");
           return false;
        }
      }
    }
    return true;
  };

  const saveSchedule = async (dryRun: boolean, forceValidFrom?: string) => {
    if (!dryRun && !validateSchedule()) return;
    if (dryRun && !validateSchedule()) return; // Valider aussi avant le dryRun
    
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/business-hours`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedule, dryRun, forceValidFrom }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || "Erreur de sauvegarde");

      if (dryRun) {
        if (data.confirmedImpacted.length > 0 || data.pendingImpacted.length > 0) {
           setImpactData(data);
           setImpactModalOpen(true);
        } else {
           // No impact, save for real
           await saveSchedule(false);
        }
      } else {
        toast.success("Horaires mis à jour avec succès.");
        setImpactModalOpen(false);
        fetchData();
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // --- Exceptional Closures Handlers ---
  const handleSaveClosure = async (dryRun: boolean) => {
    if (!dryRun) {
       if (!newClosure.date) return toast.error("Date requise.");
       const today = new Date().toISOString().split('T')[0];
       if (newClosure.date < today) return toast.error("La date de fermeture doit être dans le futur");
       if (newClosure.closureType === "PARTIAL") {
         if (!newClosure.startTime || !newClosure.endTime) return toast.error("Heures requises pour fermeture partielle.");
         const sMins = timeToMins(newClosure.startTime);
         const eMins = timeToMins(newClosure.endTime);
         if (sMins >= eMins) return toast.error("L'heure de fin doit être supérieure à l'heure de début");
       }
    }

    setSaving(true);
    const adminData = localStorage.getItem("adminData");
    const adminId = adminData ? JSON.parse(adminData)._id : null;

    try {
      const payload = { ...newClosure, dryRun, adminId };
      const res = await fetch(`${API}/api/exceptional-closures`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Erreur");

      if (dryRun) {
        if (data.impacted && data.impacted.length > 0) {
           setClosureImpactData(data.impacted);
           setClosureImpactModalOpen(true);
        } else {
           await handleSaveClosure(false);
        }
      } else {
        toast.success("Fermeture exceptionnelle enregistrée.");
        setClosureModalOpen(false);
        setClosureImpactModalOpen(false);
        setNewClosure({ closureType: "FULL_DAY", date: "", startTime: "", endTime: "", reason: "" });
        fetchData();
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClosure = async () => {
    if (!deleteClosureId) return;
    try {
      const res = await fetch(`${API}/api/exceptional-closures/${deleteClosureId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erreur lors de la suppression");
      toast.success("Fermeture supprimée.");
      setDeleteClosureId(null);
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };


  if (loading && !Object.keys(schedule).length) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const futureClosures = closures.filter(c => c.date >= todayStr);
  const pastClosures = closures.filter(c => c.date < todayStr);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gestion des Horaires</h1>
        <p className="text-muted-foreground">Configurez les horaires d'ouverture et les fermetures exceptionnelles.</p>
      </div>

      <div className="grid grid-cols-10 gap-8">
        
        {/* --- COLONNE GAUCHE (70%) : Horaires Hebdomadaires --- */}
        <div className="col-span-10 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold">Horaires Hebdomadaires standards</h2>
          </div>

          <div className="space-y-4">
            {DAYS.map((day) => {
              const dayData = schedule[day.id] || { isOpen: false, windows: [] };
              const pendingData = pendingSchedule?.schedule?.[day.id];
              // Un changement est en attente si la valeur de pendingSchedule est différente
              const hasPendingChange = pendingData && JSON.stringify(dayData) !== JSON.stringify(pendingData);

              return (
                <div key={day.id} className="bg-card rounded-lg border p-4 flex flex-col gap-4 shadow-sm relative">
                  
                  {/* Current config inputs */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-center gap-4 w-56 flex-shrink-0">
                      <Label className="text-base font-medium w-24">{day.label}</Label>
                      <Switch
                        checked={dayData.isOpen}
                        onCheckedChange={(c) => handleToggleDay(day.id, c)}
                      />
                      <span className="text-sm text-muted-foreground hidden sm:inline">
                        {dayData.isOpen ? "Ouvert ✓" : "Fermé"}
                      </span>
                    </div>

                    {dayData.isOpen && (
                      <div className="flex-1 space-y-3">
                        {hasPendingChange && pendingSchedule && (
                          <div className="text-sm font-semibold text-muted-foreground mb-1">
                            Horaires actuels (jusqu'au {new Date(new Date(pendingSchedule.validFrom).getTime() - 86400000).toLocaleDateString('fr-FR')}) :
                          </div>
                        )}
                        {dayData.windows.map((window, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="text-sm font-medium w-16 text-muted-foreground">Plage {idx + 1} :</span>
                            <Input
                              type="time"
                              value={window.start}
                              onChange={(e) => handleTimeChange(day.id, idx, "start", e.target.value)}
                              className="w-28 h-9"
                            />
                            <span className="text-muted-foreground">à</span>
                            <Input
                              type="time"
                              value={window.end}
                              onChange={(e) => handleTimeChange(day.id, idx, "end", e.target.value)}
                              className="w-28 h-9"
                            />
                            {idx === 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => handleRemoveWindow(day.id, idx)}
                                title="✕ Supprimer la 2ème plage"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        {dayData.windows.length < 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-primary px-2 -ml-2"
                            onClick={() => handleAddWindow(day.id)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Ajouter une 2ème plage
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ⚠️ Nouveaux horaires en attente */}
                  {hasPendingChange && pendingSchedule && (
                     <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-md">
                        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-500 mb-2">
                           <AlertTriangle className="h-4 w-4" />
                           <span className="text-sm font-medium">⚠️ Nouveaux horaires à partir du {new Date(pendingSchedule.validFrom).toLocaleDateString('fr-FR')} :</span>
                        </div>
                        <div className="text-sm text-amber-700/80 dark:text-amber-500/80 pl-6">
                           {!pendingData.isOpen ? "Fermé" : pendingData.windows.map((w: TimeWindow, i: number) => (
                             <div key={i}>Plage {i+1} : {w.start} → {w.end}</div>
                           ))}
                        </div>
                     </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 pb-10 flex justify-center">
            <Button onClick={() => saveSchedule(true)} disabled={saving} size="lg" className="w-full sm:w-auto">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer les modifications
            </Button>
          </div>
        </div>

        {/* --- COLONNE DROITE (30%) : Fermetures exceptionnelles --- */}
        <div className="col-span-10 lg:col-span-3">
          {/* Bloc "Fermetures exceptionnelles" en colonne fixe */}
          <div className="bg-card rounded-lg border shadow-sm sticky top-6">
            <div className="p-4 border-b flex flex-col xl:flex-row xl:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-destructive" />
                <h2 className="text-base xl:text-lg font-semibold">Fermetures exceptionnelles</h2>
              </div>
              <Button size="sm" variant="outline" onClick={() => setClosureModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Déclarer
              </Button>
            </div>
            
            <div className="p-0">
               {futureClosures.length === 0 ? (
                 <div className="p-6 text-center text-muted-foreground text-sm italic">
                   Aucune fermeture programmée.
                 </div>
               ) : (
                 <Table>
                   <TableHeader>
                     <TableRow>
                       <TableHead className="w-[80px] px-2">Date</TableHead>
                       <TableHead className="px-2">Détails</TableHead>
                       <TableHead className="w-[40px] px-2"></TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {futureClosures.map((c) => (
                       <TableRow key={c._id}>
                         <TableCell className="font-medium text-xs px-2 whitespace-nowrap">
                           {new Date(c.date).toLocaleDateString('fr-FR')}
                         </TableCell>
                         <TableCell className="px-2">
                           <div className="text-xs font-semibold">
                             {c.closureType === 'FULL_DAY' ? 'Journée entière' : `${c.startTime} - ${c.endTime}`}
                           </div>
                           {c.reason && <div className="text-[10px] text-muted-foreground truncate max-w-[120px]" title={c.reason}>{c.reason}</div>}
                         </TableCell>
                         <TableCell className="px-2 text-right">
                           <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setDeleteClosureId(c._id)} title="[Suppr.]">
                             <Trash2 className="h-3 w-3" />
                           </Button>
                         </TableCell>
                       </TableRow>
                     ))}
                   </TableBody>
                 </Table>
               )}
            </div>

            {pastClosures.length > 0 && (
               <div className="p-4 border-t bg-muted/20">
                 <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setShowPastClosures(!showPastClosures)}>
                   {showPastClosures ? "Masquer les fermetures passées" : `Voir les fermetures passées (${pastClosures.length})`}
                 </Button>
                 {showPastClosures && (
                   <div className="mt-4 opacity-70">
                     <Table>
                       <TableBody>
                         {pastClosures.map((c) => (
                           <TableRow key={c._id}>
                             <TableCell className="font-medium text-[11px] whitespace-nowrap px-2">
                               {new Date(c.date).toLocaleDateString('fr-FR')}
                             </TableCell>
                             <TableCell className="text-[11px] px-2">
                               {c.closureType === 'FULL_DAY' ? 'Journée entière' : `${c.startTime} - ${c.endTime}`}
                             </TableCell>
                           </TableRow>
                         ))}
                       </TableBody>
                     </Table>
                   </div>
                 )}
               </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* Impact Modal (Business Hours) */}
      <Dialog open={impactModalOpen} onOpenChange={setImpactModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Attention : réservations impactées
            </DialogTitle>
            <DialogDescription>
              Le nouvel horaire entre en conflit avec des réservations existantes.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 space-y-6 py-4">
            
            {impactData?.message && (
               <div className="p-3 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-400 rounded-md border border-red-200 dark:border-red-900 font-semibold text-sm">
                  {impactData.message}
               </div>
            )}

            {impactData?.confirmedImpacted && impactData.confirmedImpacted.length > 0 && (
              <div className="space-y-3">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-900 flex gap-3">
                   <Info className="h-5 w-5 flex-shrink-0" />
                   <div className="text-sm">
                     <p>La modification prendra effet automatiquement à partir du <strong>{new Date(impactData.validFrom).toLocaleDateString('fr-FR')}</strong> pour protéger les réservations confirmées suivantes :</p>
                   </div>
                </div>
                <div className="border rounded-md">
                   <Table>
                     <TableBody>
                       {impactData.confirmedImpacted.map((r, i) => (
                         <TableRow key={i}>
                           <TableCell className="font-medium text-sm">{new Date(r.date).toLocaleDateString('fr-FR')}</TableCell>
                           <TableCell className="text-sm">{r.time}</TableCell>
                           <TableCell className="text-sm">{r.clientName}</TableCell>
                           <TableCell className="text-xs text-muted-foreground">{r.reservationCode}</TableCell>
                         </TableRow>
                       ))}
                     </TableBody>
                   </Table>
                </div>
              </div>
            )}

            {impactData?.pendingImpacted && impactData.pendingImpacted.length > 0 && (
              <div className="space-y-3">
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-500 rounded-md border border-amber-200 dark:border-amber-900 flex gap-3">
                   <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                   <div className="text-sm">
                     <p>⚠️ Les réservations en attente (PENDING) tombant hors des nouveaux horaires seront annulées automatiquement.</p>
                   </div>
                </div>
                <div className="border rounded-md border-destructive/20">
                   <Table>
                     <TableBody>
                       {impactData.pendingImpacted.map((r, i) => (
                         <TableRow key={i} className="bg-destructive/5">
                           <TableCell className="font-medium text-sm text-destructive/80">{new Date(r.date).toLocaleDateString('fr-FR')}</TableCell>
                           <TableCell className="text-sm text-destructive/80">{r.time}</TableCell>
                           <TableCell className="text-sm text-destructive/80">{r.clientName}</TableCell>
                         </TableRow>
                       ))}
                     </TableBody>
                   </Table>
                </div>
              </div>
            )}

          </div>
          <DialogFooter className="mt-4 flex sm:justify-between w-full">
            <Button variant="outline" onClick={() => setImpactModalOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => saveSchedule(false, impactData?.validFrom)} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* Declare Closure Modal */}
      <Dialog open={closureModalOpen} onOpenChange={setClosureModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Déclarer une fermeture exceptionnelle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input 
                 type="date" 
                 value={newClosure.date} 
                 onChange={e => setNewClosure(p => ({...p, date: e.target.value}))} 
                 min={todayStr}
              />
            </div>
            <div className="space-y-3">
              <Label>Type de fermeture</Label>
              <RadioGroup 
                 value={newClosure.closureType} 
                 onValueChange={(v: any) => setNewClosure(p => ({...p, closureType: v}))}
                 className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="FULL_DAY" id="r1" />
                  <Label htmlFor="r1">Journée entière</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="PARTIAL" id="r2" />
                  <Label htmlFor="r2">Période</Label>
                </div>
              </RadioGroup>
            </div>
            {newClosure.closureType === "PARTIAL" && (
              <div className="flex gap-4 items-center">
                <div className="space-y-2 flex-1">
                  <Label>Heure de début</Label>
                  <Input type="time" value={newClosure.startTime || ""} onChange={e => setNewClosure(p => ({...p, startTime: e.target.value}))} />
                </div>
                <div className="space-y-2 flex-1">
                  <Label>Heure de fin</Label>
                  <Input type="time" value={newClosure.endTime || ""} onChange={e => setNewClosure(p => ({...p, endTime: e.target.value}))} />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Raison (optionnel)</Label>
              <Textarea 
                 placeholder="Ex: Maintenance électrique..." 
                 value={newClosure.reason} 
                 onChange={e => setNewClosure(p => ({...p, reason: e.target.value}))}
                 maxLength={200}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosureModalOpen(false)}>Annuler</Button>
            <Button onClick={() => handleSaveClosure(true)} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Confirmer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Closure Impact Modal */}
      <Dialog open={closureImpactModalOpen} onOpenChange={setClosureImpactModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Impact sur les réservations
            </DialogTitle>
            <DialogDescription>
              La création de cette fermeture annulera automatiquement les réservations suivantes :
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] overflow-y-auto border rounded-md mt-4">
            <Table>
               <TableBody>
                 {closureImpactData.map((r, i) => (
                   <TableRow key={i}>
                     <TableCell className="text-sm font-medium">{r.time}</TableCell>
                     <TableCell className="text-sm">{r.clientName}</TableCell>
                     <TableCell className="text-xs">
                        <span className={`px-2 py-1 rounded-full ${r.status === 'Confirmée' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                          {r.status}
                        </span>
                     </TableCell>
                   </TableRow>
                 ))}
               </TableBody>
             </Table>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setClosureImpactModalOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => handleSaveClosure(false)} disabled={saving}>
               {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
               Confirmer la fermeture et annuler les réservations
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Closure Confirm Modal */}
      <Dialog open={!!deleteClosureId} onOpenChange={(o) => !o && setDeleteClosureId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer cette fermeture exceptionnelle ?</DialogTitle>
            <DialogDescription>
              Les créneaux redeviendront disponibles automatiquement.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteClosureId(null)}>Annuler</Button>
            <Button variant="destructive" onClick={handleDeleteClosure}>Supprimer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
