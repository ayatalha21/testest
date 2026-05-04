import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  MapPin
} from "lucide-react";
import { format, startOfWeek, addDays, subWeeks, addWeeks, isSameDay, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

interface Reservation {
  _id: string;
  clientId: {
    fullName: string;
  };
  terrain: string;
  date: string;
  time: string;
  status: string;
  isFree?: boolean;
}

const HOURS = Array.from({ length: 15 }, (_, i) => {
  const hour = i + 8;
  return `${hour.toString().padStart(2, '0')}h00`;
});

const STATUS_COLORS: Record<string, string> = {
  "Confirmée": "bg-green-500",
  "Consommée": "bg-green-500",
  "En attente": "bg-amber-500",
  "Annulée": "bg-destructive",
  "Absence": "bg-destructive",
  "Gratuite": "bg-blue-500"
};

export default function AdminCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [selectedSlotItems, setSelectedSlotItems] = useState<any[]>([]);
  const [selectedSlotTitle, setSelectedSlotTitle] = useState("");

  const [terrains, setTerrains] = useState<any[]>([]);
  const [selectedTerrain, setSelectedTerrain] = useState("all");

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 6);

  const loadReservations = async () => {
    try {
      setLoading(true);
      const startDate = format(weekStart, "yyyy-MM-dd");
      const endDate = format(weekEnd, "yyyy-MM-dd");
      const [resData, subsData, terrainsData] = await Promise.all([
        fetchWithAuth(`/reservations?startDate=${startDate}&endDate=${endDate}`),
        fetchWithAuth(`/admin/subscriptions?status=ACTIVE`),
        fetchWithAuth(`/terrains`).catch(() => [])
      ]);
      setReservations(resData);
      setSubscriptions(subsData);
      setTerrains(terrainsData || []);
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, [currentDate]);

  const nextWeek = () => setCurrentDate(addWeeks(currentDate, 1));
  const prevWeek = () => setCurrentDate(subWeeks(currentDate, 1));

  const getDayReservations = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return reservations.filter(r => r.date === dateStr);
  };

  const getItemsForSlot = (dayDate: Date, hourStr: string) => {
    const dayDateStr = format(dayDate, "yyyy-MM-dd");
    const weekdayNum = dayDate.getDay() === 0 ? 7 : dayDate.getDay();
    const slotTime = hourStr.replace('h', ':');

    const dayRes = reservations
      .filter(r => r.date === dayDateStr && r.time.startsWith(slotTime))
      .filter(r => selectedTerrain === "all" || r.terrain === selectedTerrain)
      .map(r => ({ ...r, itemType: 'reservation' }));

    const daySubs = subscriptions
      .filter(s => {
        if (s.status !== 'ACTIVE') return false;
        if (s.weekday !== weekdayNum) return false;
        if (dayDateStr < s.startDate || dayDateStr > s.endDate) return false;
        if (selectedTerrain !== "all" && s.fieldId?.internalName !== selectedTerrain) return false;
        return s.startTime === slotTime;
      })
      .map(s => ({ ...s, itemType: 'subscription' }));

    return [...dayRes, ...daySubs];
  };

  const handleMultipleClick = (items: any[], dayDate: Date, hour: string) => {
    setSelectedSlotItems(items);
    setSelectedSlotTitle(`${format(dayDate, "EEEE d MMMM", { locale: fr })} à ${hour}`);
    setSlotModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Calendrier</h1>

        <div className="flex flex-wrap items-center gap-4">
          <div className="w-full sm:w-auto min-w-[200px]">
            <Select value={selectedTerrain} onValueChange={setSelectedTerrain}>
              <SelectTrigger className="h-10 bg-background border-border">
                <SelectValue placeholder="Tous les terrains" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les terrains</SelectItem>
                {terrains.map(t => (
                  <SelectItem key={t._id} value={t.internalName}>
                    {t.internalName} ({t.categoryId?.label || 'Terrain'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center bg-muted/50 rounded-lg p-1 border border-border">
            <Button variant="ghost" size="sm" onClick={prevWeek} className="h-8 w-8 p-0">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="px-4 text-sm font-bold min-w-[200px] text-center">
              {format(weekStart, "dd MMM", { locale: fr })} — {format(weekEnd, "dd MMM yyyy", { locale: fr })}
            </div>
            <Button variant="ghost" size="sm" onClick={nextWeek} className="h-8 w-8 p-0">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button asChild className="bg-green-600 hover:bg-green-700 text-white font-bold h-10 px-4 gap-2">
            <Link to="/admin/reservations">
              <Plus className="w-4 h-4" /> Nouvelle réservation
            </Link>
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          <span>Confirmée / Consommée</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span>En attente</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-destructive" />
          <span>Annulée / Absence</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          <span>Gratuite</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />
          <span>Abonnement Récurrent</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-4">
        {Array.from({ length: 7 }).map((_, dayIndex) => {
          const dayDate = addDays(weekStart, dayIndex);
          const isToday = isSameDay(dayDate, new Date());

          return (
            <div key={dayIndex} className="space-y-4">
              {/* Day Header */}
              <div className={cn(
                "text-center py-4 rounded-xl border border-border/40 transition-colors",
                isToday ? "bg-primary/5 border-primary/20" : "bg-[#0a0a0a]"
              )}>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mb-1">
                  {format(dayDate, "EEE", { locale: fr })}
                </div>
                <div className={cn(
                  "text-2xl font-black",
                  isToday ? "text-primary" : "text-foreground"
                )}>
                  {format(dayDate, "dd")}
                </div>
              </div>

              {/* Time Slots */}
              <div className="space-y-3">
                {HOURS.map((hour, hourIndex) => {
                  const items = getItemsForSlot(dayDate, hour);

                  return (
                    <div key={hourIndex} className="relative group">
                      {items.length === 0 ? (
                        <div className="w-full p-3 rounded-lg bg-[#111] border border-border/10 min-h-[70px] flex flex-col justify-between group-hover:border-border/30 transition-colors">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-muted-foreground">{hour}</span>
                          </div>
                          <div className="flex items-center justify-between mt-auto">
                            <span className="text-[10px] font-medium text-muted-foreground/40 italic tracking-wide">Libre</span>
                          </div>
                        </div>
                      ) : items.length === 1 ? (
                        items[0].itemType === 'reservation' ? (
                          <Link to={`/admin/reservations/${items[0]._id}`}>
                            <div className={cn(
                              "w-full p-3 rounded-lg border border-transparent transition-all hover:scale-[1.02] hover:shadow-xl cursor-pointer min-h-[70px] flex flex-col justify-between",
                              STATUS_COLORS[items[0].status] || "bg-muted"
                            )}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-bold text-white/90">{hour}</span>
                              </div>
                              <div className="space-y-0.5">
                                <div className="text-[11px] font-black text-white leading-tight truncate">
                                  {items[0].clientId?.fullName}
                                </div>
                                <div className="text-[9px] font-bold text-white/70 uppercase tracking-tighter">
                                  {items[0].terrain}
                                </div>
                              </div>
                            </div>
                          </Link>
                        ) : (
                          <Link to={`/admin/subscriptions`}>
                            <div className="w-full p-3 rounded-lg border border-transparent transition-all hover:scale-[1.02] hover:shadow-xl cursor-pointer min-h-[70px] flex flex-col justify-between bg-purple-600">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-bold text-white/90">{hour}</span>
                                <Badge variant="outline" className="text-[8px] bg-white/20 text-white border-none h-4 px-1 leading-none py-0">Abonnement</Badge>
                              </div>
                              <div className="space-y-0.5">
                                <div className="text-[11px] font-black text-white leading-tight truncate">
                                  {items[0].clientId?.fullName}
                                </div>
                                <div className="text-[9px] font-bold text-white/70 uppercase tracking-tighter">
                                  {items[0].fieldId?.internalName} ({items[0].sessionsUsed}/{items[0].sessionLimit || '∞'})
                                </div>
                              </div>
                            </div>
                          </Link>
                        )
                      ) : (
                        <div
                          onClick={() => handleMultipleClick(items, dayDate, hour)}
                          className="w-full p-3 rounded-lg border border-border/50 bg-[#1a1a1a] transition-all hover:bg-[#222] cursor-pointer min-h-[70px] flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold text-muted-foreground">{hour}</span>
                            <div className="flex -space-x-1">
                              {items.slice(0, 3).map((it, idx) => (
                                <div key={idx} className={cn("w-3 h-3 rounded-full border border-background", it.itemType === 'subscription' ? 'bg-purple-600' : STATUS_COLORS[it.status] || "bg-muted")} />
                              ))}
                              {items.length > 3 && (
                                <div className="w-3 h-3 rounded-full bg-muted border border-background flex items-center justify-center text-[6px] font-bold text-foreground">
                                  +{items.length - 3}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="mt-auto">
                            <span className="text-[11px] font-bold text-primary">{items.length} Occupations</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Multiple Items Modal */}
      <Dialog open={slotModalOpen} onOpenChange={setSlotModalOpen}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="capitalize">{selectedSlotTitle}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {selectedSlotItems.map((item, idx) => (
              item.itemType === 'reservation' ? (
                <div key={idx} className={cn("p-3 rounded-lg flex items-center justify-between", STATUS_COLORS[item.status] || "bg-muted")}>
                  <div>
                    <p className="font-bold text-sm text-white">{item.clientId?.fullName}</p>
                    <p className="text-xs text-white/80 font-medium uppercase tracking-wider">{item.terrain}</p>
                  </div>
                  <Button asChild size="sm" variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-none">
                    <Link to={`/admin/reservations/${item._id}`}>Voir Détails</Link>
                  </Button>
                </div>
              ) : (
                <div key={idx} className="p-3 rounded-lg bg-purple-600 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-white flex items-center gap-2">
                      {item.clientId?.fullName}
                      <Badge variant="outline" className="text-[10px] bg-white/20 text-white border-none">Abonnement</Badge>
                    </p>
                    <p className="text-xs text-white/80 font-medium uppercase tracking-wider">{item.fieldId?.internalName}</p>
                  </div>
                  <Button asChild size="sm" variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-none">
                    <Link to={`/admin/subscriptions`}>Voir Détails</Link>
                  </Button>
                </div>
              )
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
