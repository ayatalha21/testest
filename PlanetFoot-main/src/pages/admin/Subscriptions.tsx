import { useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { 
  Repeat, AlertTriangle, Plus, Search, Calendar, Clock, MapPin, User, ChevronRight, XCircle, CheckCircle2 
} from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-500",
  CLOSED: "bg-gray-500",
  EXPIRED: "bg-red-500",
};

const WEEKDAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export default function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedSub, setSelectedSub] = useState<any>(null);

  // Form states
  const [clients, setClients] = useState<any[]>([]);
  const [fields, setFields] = useState<any[]>([]);
  
  const [form, setForm] = useState({
    clientId: "",
    fieldId: "",
    subscriptionType: "WEEKLY",
    weekday: "1",
    startTime: "18:00",
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(new Date().setMonth(new Date().getMonth() + 1)), "yyyy-MM-dd"),
    sessionLimit: "",
    priceTotal: ""
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [subsRes, alertsRes, clientsRes, fieldsRes] = await Promise.all([
        fetchWithAuth("/admin/subscriptions"),
        fetchWithAuth("/admin/subscriptions/alerts"),
        fetchWithAuth("/clients"), // Assuming this route exists
        fetchWithAuth("/terrains")
      ]);
      setSubscriptions(subsRes);
      setAlerts(alertsRes);
      setClients(clientsRes);
      setFields(fieldsRes.filter((f: any) => f.status === 'ACTIVE'));
    } catch (err: any) {
      toast.error("Erreur de chargement: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async () => {
    try {
      if (!form.clientId || !form.fieldId || !form.priceTotal) {
        return toast.error("Veuillez remplir tous les champs obligatoires");
      }
      
      const payload = {
        ...form,
        weekday: parseInt(form.weekday),
        sessionLimit: form.sessionLimit ? parseInt(form.sessionLimit) : null,
        priceTotal: parseFloat(form.priceTotal)
      };

      await fetchWithAuth("/admin/subscriptions", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      
      toast.success("Abonnement créé avec succès");
      setCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleMarkSession = async (id: string) => {
    try {
      await fetchWithAuth(`/admin/subscriptions/${id}/mark-session`, { method: "POST" });
      toast.success("Séance marquée comme consommée");
      loadData();
      if (selectedSub) {
        const updated = await fetchWithAuth(`/admin/subscriptions/${id}`);
        setSelectedSub(updated);
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCloseSub = async (id: string) => {
    if (!confirm("Clôturer cet abonnement ? Le terrain sera libéré immédiatement.")) return;
    try {
      await fetchWithAuth(`/admin/subscriptions/${id}/close`, { method: "POST" });
      toast.success("Abonnement clôturé");
      loadData();
      setDetailModalOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const markAlertRead = async (id: string) => {
    try {
      await fetchWithAuth(`/admin/subscriptions/alerts/${id}/read`, { method: "PUT" });
      setAlerts(alerts.filter(a => a._id !== id));
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const filteredSubs = subscriptions.filter(s => statusFilter === "ALL" || s.status === statusFilter);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 tracking-tight">
            <Repeat className="h-6 w-6 text-primary" />
            Gestion des Abonnements
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Créez et gérez les réservations récurrentes longue durée.</p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)} className="gap-2 font-bold">
          <Plus className="h-4 w-4" /> Nouvel Abonnement
        </Button>
      </div>

      {alerts.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2 text-amber-700 dark:text-amber-500">
              <AlertTriangle className="h-5 w-5" />
              Alertes en attente ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map(alert => (
              <div key={alert._id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border/50 text-sm">
                <div className="flex items-center gap-3">
                  {alert.alertType === 'NEAR_END' && <Clock className="h-4 w-4 text-blue-500" />}
                  {alert.alertType === 'LIMIT_REACHED' && <XCircle className="h-4 w-4 text-red-500" />}
                  {alert.alertType === 'EXPIRED' && <AlertTriangle className="h-4 w-4 text-red-500" />}
                  
                  <span>
                    <strong className="font-semibold">{alert.subscriptionId?.clientId?.fullName}</strong>
                    {' '}—{' '}
                    {alert.alertType === 'NEAR_END' && "L'abonnement arrive à expiration dans 7 jours."}
                    {alert.alertType === 'LIMIT_REACHED' && "Limite de séances atteinte (Abonnement expiré)."}
                    {alert.alertType === 'EXPIRED' && "Abonnement arrivé à date d'expiration."}
                  </span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => markAlertRead(alert._id)}>Marquer lu</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrer par statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tous les statuts</SelectItem>
            <SelectItem value="ACTIVE">Actif (ACTIVE)</SelectItem>
            <SelectItem value="CLOSED">Clôturé (CLOSED)</SelectItem>
            <SelectItem value="EXPIRED">Expiré (EXPIRED)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border/40 rounded-xl overflow-hidden bg-card shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50 border-b border-border/40">
            <tr>
              <th className="px-4 py-3 font-medium text-muted-foreground">Client</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">Terrain</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">Créneau</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">Séances</th>
              <th className="px-4 py-3 font-medium text-muted-foreground">Statut</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {filteredSubs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  Aucun abonnement trouvé.
                </td>
              </tr>
            ) : (
              filteredSubs.map(sub => (
                <tr key={sub._id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{sub.clientId?.fullName}</td>
                  <td className="px-4 py-3">{sub.fieldId?.internalName}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-primary">{WEEKDAYS[sub.weekday === 7 ? 0 : sub.weekday]}</div>
                    <div className="text-xs text-muted-foreground">{sub.startTime} → {sub.endTime}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="font-medium text-foreground">{sub.sessionsUsed}</span> / {sub.sessionLimit || "∞"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={`${STATUS_COLORS[sub.status]} text-white border-none shadow-sm`}>
                      {sub.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => { setSelectedSub(sub); setDetailModalOpen(true); }}
                    >
                      Détails <ChevronRight className="h-4 w-4 ml-1 opacity-50" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Détails de l'abonnement</DialogTitle>
          </DialogHeader>
          {selectedSub && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground block mb-1">Client</span>
                  <p className="font-semibold">{selectedSub.clientId?.fullName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Terrain</span>
                  <p className="font-semibold">{selectedSub.fieldId?.internalName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Créneau</span>
                  <p className="font-semibold">{WEEKDAYS[selectedSub.weekday === 7 ? 0 : selectedSub.weekday]} • {selectedSub.startTime} à {selectedSub.endTime}</p>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Statut</span>
                  <Badge className={`${STATUS_COLORS[selectedSub.status]} text-white border-none shadow-sm`}>
                    {selectedSub.status}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Période</span>
                  <p className="font-semibold">Du {format(parseISO(selectedSub.startDate), "dd/MM/yyyy")} au {format(parseISO(selectedSub.endDate), "dd/MM/yyyy")}</p>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Séances Consommées</span>
                  <p className="font-semibold text-lg">{selectedSub.sessionsUsed} <span className="text-muted-foreground text-sm">/ {selectedSub.sessionLimit || "∞"}</span></p>
                </div>
              </div>

              {selectedSub.status === 'ACTIVE' && (
                <div className="pt-4 border-t border-border flex flex-col gap-2">
                  <Button onClick={() => handleMarkSession(selectedSub._id)} className="w-full gap-2">
                    <CheckCircle2 className="h-4 w-4" /> Marquer une séance consommée
                  </Button>
                  <Button variant="outline" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleCloseSub(selectedSub._id)}>
                    <XCircle className="h-4 w-4 mr-2" /> Clôturer l'abonnement
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nouvel Abonnement</DialogTitle>
            <DialogDescription>
              Un abonnement bloque automatiquement le terrain sur le créneau indiqué.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Client</Label>
                <Select value={form.clientId} onValueChange={(v) => setForm({...form, clientId: v})}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                  <SelectContent>
                    {clients.map(c => <SelectItem key={c._id} value={c._id}>{c.fullName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Terrain</Label>
                <Select value={form.fieldId} onValueChange={(v) => setForm({...form, fieldId: v})}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                  <SelectContent>
                    {fields.map(f => <SelectItem key={f._id} value={f._id}>{f.internalName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.subscriptionType} onValueChange={(v) => setForm({...form, subscriptionType: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WEEKLY">Hebdomadaire</SelectItem>
                    <SelectItem value="MONTHLY">Mensuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Jour</Label>
                <Select value={form.weekday} onValueChange={(v) => setForm({...form, weekday: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Lundi</SelectItem>
                    <SelectItem value="2">Mardi</SelectItem>
                    <SelectItem value="3">Mercredi</SelectItem>
                    <SelectItem value="4">Jeudi</SelectItem>
                    <SelectItem value="5">Vendredi</SelectItem>
                    <SelectItem value="6">Samedi</SelectItem>
                    <SelectItem value="7">Dimanche</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Heure (+1h auto)</Label>
                <Input type="time" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date de début</Label>
                <Input type="date" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Date de fin</Label>
                <Input type="date" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nb Séances Max (optionnel)</Label>
                <Input type="number" placeholder="ex: 10" value={form.sessionLimit} onChange={e => setForm({...form, sessionLimit: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Prix Total (MAD)</Label>
                <Input type="number" placeholder="0.00" value={form.priceTotal} onChange={e => setForm({...form, priceTotal: e.target.value})} />
              </div>
            </div>

          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>Annuler</Button>
            <Button onClick={handleCreate}>Créer l'abonnement</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
