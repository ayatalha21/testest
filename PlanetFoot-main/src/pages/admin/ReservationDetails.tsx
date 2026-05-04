import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft, 
  User, 
  Calendar, 
  Clock, 
  MapPin, 
  CreditCard, 
  History, 
  FileText,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock3,
  Edit2,
  Check,
  Ban,
  Printer
} from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Reservation {
  _id: string;
  clientId: {
    _id: string;
    fullName: string;
    email: string;
    phone: string;
    isActive: boolean;
  };
  reservationCode: string;
  terrain: string;
  date: string;
  time: string;
  status: string;
  price: number;
  paymentStatus: string;
  paymentMethod?: string;
  paymentDate?: string;
  recordedBy?: string;
  category: string;
  type: string;
  isFree: boolean;
  createdAt: string;
}

interface HistoryEntry {
  _id: string;
  oldStatus: string;
  newStatus: string;
  changedByType: string;
  changedByAdminId?: string;
  changedByClientId?: { fullName: string };
  reason: string;
  createdAt: string;
}

export default function ReservationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);

  // Edit form states
  const [editCategory, setEditCategory] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editTerrain, setEditTerrain] = useState("");

  const loadReservation = async () => {
    try {
      setLoading(true);
      const [data, historyData] = await Promise.all([
        fetchWithAuth(`/reservations/${id}`),
        fetchWithAuth(`/reservations/${id}/history`)
      ]);
      setReservation(data);
      setHistory(historyData);
      // Initialize edit states
      setEditCategory(data.category);
      setEditDate(data.date);
      setEditTime(data.time);
      setEditTerrain(data.terrain);
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
      navigate("/admin/reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservation();
  }, [id, navigate]);

  const handleUpdateStatus = async (newStatus: string) => {
    // Determine if we need confirmation
    if (["Consommée", "Absence", "Annulée"].includes(newStatus) && pendingStatus !== newStatus) {
      setPendingStatus(newStatus);
      return;
    }

    try {
      setUpdating(true);
      await fetchWithAuth(`/reservations/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Statut mis à jour: ${newStatus}`);
      setPendingStatus(null);
      loadReservation();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const getConfirmationText = () => {
    switch(pendingStatus) {
      case "Consommée": 
        return { title: "Marquer comme consommée ?", desc: "Cette action est définitive. Confirmer que le client est venu et a utilisé le créneau ?" };
      case "Absence": 
        return { title: "Marquer comme absence ?", desc: "Cette action est définitive. Confirmer que le client ne s'est pas présenté ? Cela incrémentera son compteur d'absences." };
      case "Annulée": 
        return { title: "Annuler la réservation ?", desc: "Cette action est définitive. Le créneau et le terrain seront libérés." };
      default: return { title: "Confirmer ?", desc: "Êtes-vous sûr ?" };
    }
  };

  const handleRecordPayment = async () => {
    try {
      setUpdating(true);
      await fetchWithAuth(`/reservations/${id}/payment`, {
        method: "PUT",
        body: JSON.stringify({ 
          recordedBy: "Admin" 
        }),
      });
      toast.success("Paiement enregistré et réservation confirmée");
      loadReservation();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setUpdating(true);
      await fetchWithAuth(`/reservations/${id}`, {
        method: "PUT",
        body: JSON.stringify({ 
          category: editCategory,
          date: editDate,
          time: editTime,
          terrain: editTerrain
        }),
      });
      toast.success("Réservation modifiée avec succès");
      setIsEditOpen(false);
      loadReservation();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <div className="flex items-center justify-center h-[400px] text-muted-foreground animate-pulse">Chargement des détails...</div>;
  if (!reservation) return null;

  const statusColors: Record<string, string> = {
    "Confirmée": "bg-green-500/10 text-green-500 border-green-500/20",
    "Annulée": "bg-destructive/10 text-destructive border-destructive/20",
    "Absence": "bg-destructive/10 text-destructive border-destructive/20",
    "En attente": "bg-amber-500/10 text-amber-500 border-amber-500/20",
    "Consommée": "bg-green-500/10 text-green-500 border-green-500/20",
  };

  const isPast = new Date(`${reservation.date}T${reservation.time.substring(0, 5)}:00`) < new Date();

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Print Specific Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * { visibility: hidden; }
          #printable-content, #printable-content * { visibility: visible; }
          #printable-content { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            padding: 40px;
            color: black !important;
            background: white !important;
          }
          .no-print { display: none !important; }
        }
      `}} />

      {/* Header Section */}
      <div className="flex flex-col gap-4 no-print">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Détail réservation</h1>
        
        {/* Status Alert Bar */}
        <div className={cn(
          "w-full py-3 px-4 rounded-lg border text-sm font-medium",
          reservation.status === "Confirmée" ? "bg-green-500/10 border-green-500/20 text-green-500" :
          reservation.status === "Annulée" || reservation.status === "Absence" ? "bg-destructive/10 border-destructive/20 text-destructive" :
          reservation.status === "En attente" ? "bg-amber-500/10 border-amber-500/20 text-amber-500" :
          "bg-muted/50 border-border text-muted-foreground"
        )}>
          {reservation.status === "En attente" ? "Réservation en attente de confirmation." : `Réservation ${reservation.status.toLowerCase()}.`}
        </div>

        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" asChild className="gap-2 bg-background border-border h-9">
            <Link to="/admin/reservations"><ArrowLeft className="w-4 h-4"/> Retour</Link>
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9 px-4 text-xs font-bold border-border gap-2" onClick={handlePrint}>
              <Printer className="w-4 h-4" /> Imprimer le reçu
            </Button>
            
            {/* Edit Button only if not a terminal state */}
            {!["Consommée", "Absence", "Annulée"].includes(reservation.status) && (
              <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogTrigger asChild>
                  <Button variant="secondary" size="sm" className="h-9 px-4 text-xs font-bold" disabled={updating}>
                    <Edit2 className="w-3.5 h-3.5 mr-2" /> Modifier
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Modifier la réservation</DialogTitle>
                    <DialogDescription className="hidden">
                      Modifiez les détails de cette réservation.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUpdateReservation} className="space-y-6 pt-4">
                    <div className="space-y-2">
                      <Label>Catégorie</Label>
                      <Select value={editCategory} onValueChange={setEditCategory} required>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="6v6">6v6</SelectItem>
                          <SelectItem value="7v7">7v7</SelectItem>
                          <SelectItem value="Padel">Padel</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Date de créneau</Label>
                      <Input type="date" value={editDate} onChange={e=>setEditDate(e.target.value)} required />
                    </div>

                    <div className="space-y-2">
                      <Label>Horaire (ex: 18:00 - 19:00)</Label>
                      <Input value={editTime} onChange={e=>setEditTime(e.target.value)} required placeholder="18:00 - 19:00" />
                    </div>

                    <div className="space-y-2">
                      <Label>Terrain</Label>
                      <Select value={editTerrain} onValueChange={setEditTerrain} required>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Terrain 1">Terrain 1</SelectItem>
                          <SelectItem value="Terrain 2">Terrain 2</SelectItem>
                          <SelectItem value="Terrain 3">Terrain 3</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Annuler</Button>
                      <Button type="submit" className="bg-green-600 hover:bg-green-700 text-white" disabled={updating}>
                        {updating ? "Enregistrement..." : "Enregistrer les modifications"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}

            {/* Action Buttons based on Status */}
            {reservation.status === "En attente" && (
              <>
                <Button 
                  variant="default" 
                  size="sm" 
                  className="h-9 px-6 text-xs font-bold bg-blue-600 hover:bg-blue-700"
                  onClick={() => handleUpdateStatus("Confirmée")}
                  disabled={updating}
                >
                  Confirmer
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-9 px-4 text-xs font-bold text-destructive hover:bg-destructive/5 hover:text-destructive border-border"
                  onClick={() => handleUpdateStatus("Annulée")}
                  disabled={updating}
                >
                  Annuler
                </Button>
              </>
            )}

            {reservation.status === "Confirmée" && (
              <>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-9 px-4 text-xs font-bold border-green-500/20 text-green-500 hover:bg-green-500/10"
                  onClick={() => handleUpdateStatus("Consommée")}
                  disabled={updating}
                >
                  Marquer consommée
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-9 px-4 text-xs font-bold text-destructive border-destructive/20 hover:bg-destructive/10"
                  onClick={() => handleUpdateStatus("Absence")}
                  disabled={updating}
                >
                  Marquer absence
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-9 px-4 text-xs font-bold text-destructive hover:bg-destructive/5 hover:text-destructive border-border"
                  onClick={() => handleUpdateStatus("Annulée")}
                  disabled={updating}
                >
                  Annuler
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div id="printable-content" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Informations */}
        <Card className="lg:col-span-2 bg-[#0a0a0a] border-border/40 shadow-2xl print:border-none print:shadow-none">
          <CardHeader className="border-b border-border/40 pb-4 print:border-black">
            <CardTitle className="text-base font-bold text-muted-foreground uppercase tracking-wider print:text-black">Informations</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Code unique</span>
              <span className="font-mono text-sm text-green-500 font-bold print:text-black">{reservation.reservationCode}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Statut</span>
              <Badge className={cn("text-[10px] h-5 px-2 uppercase font-bold print:bg-transparent print:border print:border-black print:text-black", statusColors[reservation.status])}>
                {reservation.status}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Date réservation</span>
              <span className="text-sm font-medium print:text-black">
                {format(new Date(reservation.createdAt), "dd/MM/yyyy 'à' HH'h'mm", { locale: fr })}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Date créneau</span>
              <span className="text-sm font-bold print:text-black">
                {format(new Date(reservation.date), "dd/MM/yyyy")}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Horaire</span>
              <span className="text-sm font-bold print:text-black">{reservation.time.replace(':', 'h').replace(' - ', ' - ').replace(':', 'h')}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Catégorie</span>
              <span className="text-sm font-bold print:text-black">{reservation.category}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground print:text-black">Terrain</span>
              <span className="text-sm font-bold text-green-500 print:text-black">{reservation.terrain}</span>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Client & Paiement */}
        <div className="space-y-6">
          {/* Client Block */}
          <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl print:border-none print:shadow-none">
            <CardHeader className="border-b border-border/40 pb-4 print:border-black">
              <CardTitle className="text-base font-bold text-muted-foreground uppercase tracking-wider print:text-black">Client</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground print:text-black">Nom</span>
                <span className="text-sm font-bold text-green-500 print:text-black">{reservation.clientId?.fullName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground print:text-black">Téléphone</span>
                <span className="text-sm font-bold print:text-black">{reservation.clientId?.phone}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground print:text-black">Statut</span>
                <Badge className={cn(
                  "text-[10px] h-5 px-2 uppercase font-bold print:bg-transparent print:border print:border-black print:text-black",
                  reservation.clientId?.isActive ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"
                )}>
                  {reservation.clientId?.isActive ? "Actif" : "Inactif"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Paiement Block */}
          <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl print:border-none print:shadow-none">
            <CardHeader className="border-b border-border/40 pb-4 print:border-black">
              <CardTitle className="text-base font-bold text-muted-foreground uppercase tracking-wider print:text-black">Paiement</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground print:text-black">Statut</span>
                <Badge className={cn(
                  "text-[10px] h-5 px-2 uppercase font-bold print:bg-transparent print:border print:border-black print:text-black",
                  reservation.paymentStatus === "Payée" ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"
                )}>
                  {reservation.paymentStatus}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground print:text-black">Montant</span>
                <span className="text-sm font-bold print:text-black">{reservation.price} MAD</span>
              </div>

              {reservation.paymentStatus === "Payée" ? (
                <div className="pt-4 border-t border-border/40 space-y-3 print:border-black">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground print:text-black">Date paiement</span>
                    <span className="print:text-black">{reservation.paymentDate ? format(new Date(reservation.paymentDate), "dd/MM/yyyy") : "-"}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground print:text-black">Méthode</span>
                    <span className="print:text-black">Paiement sur place</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground print:text-black">Admin</span>
                    <span className="text-green-500 font-medium print:text-black">{reservation.recordedBy}</span>
                  </div>
                </div>
              ) : (
                <Button 
                  onClick={handleRecordPayment} 
                  className="w-full mt-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs h-9 no-print"
                  disabled={updating}
                >
                  Enregistrer le paiement
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Historique des Statuts */}
      <div className="mt-8 no-print">
        <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl">
          <CardHeader className="border-b border-border/40 pb-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-muted-foreground" />
              <CardTitle className="text-base font-bold uppercase tracking-wider">Historique des statuts</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="rounded-md border border-border/40 overflow-hidden mt-4">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/10 hover:bg-muted/10">
                    <TableHead className="font-bold">Date & Heure</TableHead>
                    <TableHead className="font-bold">Ancien Statut</TableHead>
                    <TableHead className="font-bold">Nouveau Statut</TableHead>
                    <TableHead className="font-bold">Modifié par</TableHead>
                    <TableHead className="font-bold">Raison</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.length > 0 ? history.map((entry) => (
                    <TableRow key={entry._id} className="hover:bg-muted/5 transition-colors">
                      <TableCell className="text-xs">
                        {format(new Date(entry.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px] h-5", entry.oldStatus === 'NONE' ? "bg-muted" : statusColors[entry.oldStatus])}>
                          {entry.oldStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px] h-5", statusColors[entry.newStatus])}>
                          {entry.newStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {entry.changedByType === 'ADMIN' ? (
                          <span className="text-green-500 font-medium">Admin ({entry.changedByAdminId || 'N/A'})</span>
                        ) : entry.changedByType === 'SYSTEM' ? (
                          <span className="text-blue-500 font-medium">Système</span>
                        ) : (
                          <span className="text-amber-500 font-medium">Client ({entry.changedByClientId?.fullName || 'N/A'})</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {entry.reason || '-'}
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-muted-foreground italic text-xs">
                        Aucun historique disponible.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!pendingStatus} onOpenChange={(open) => !open && setPendingStatus(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getConfirmationText().title}</AlertDialogTitle>
            <AlertDialogDescription>
              {getConfirmationText().desc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => pendingStatus && handleUpdateStatus(pendingStatus)}
              className={pendingStatus === "Absence" || pendingStatus === "Annulée" ? "bg-destructive hover:bg-destructive/90 text-white" : "bg-green-600 hover:bg-green-700 text-white"}
            >
              Confirmer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
