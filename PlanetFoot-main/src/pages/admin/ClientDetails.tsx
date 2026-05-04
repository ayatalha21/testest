import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";
import { ArrowLeft, Mail, Phone, Calendar as CalendarIcon, ShieldAlert, History, Edit2, User, Gift, Power, UserX, Clock, Filter, X, MessageCircle, AlertTriangle, Activity, Search, Eye, EyeOff } from "lucide-react";
import { format, isWithinInterval, parseISO, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

interface Client {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  dob?: string;
  gender?: string;
  absenceCount: number;
  isBlacklisted: boolean;
  blacklistReason?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Reservation {
  _id: string;
  reservationCode: string;
  type: 'Normale' | 'Abonnement';
  category: '6v6' | '7v7' | 'Padel';
  terrain: string;
  date: string;
  time: string;
  status: string;
  paymentStatus: string;
  isFree: boolean;
}

interface StatusHistory {
  _id: string;
  actionType: 'BLACKLIST' | 'UNBLACKLIST' | 'ACTIVATE' | 'DEACTIVATE' | 'AUTO_BLACKLIST';
  comment: string;
  performedBy: string;
  createdAt: string;
}

export default function ClientDetails() {
  const { id } = useParams();
  const [client, setClient] = useState<Client | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [statusHistory, setStatusHistory] = useState<StatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  // Action inputs
  const [blacklistInput, setBlacklistInput] = useState("");
  const [activeComment, setActiveComment] = useState("");

  // Filter states
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterCode, setFilterCode] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form states for edit
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loadDetails = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);

      const [clientData, resData, historyData] = await Promise.all([
        fetchWithAuth(`/clients/${id}`),
        fetchWithAuth(`/reservations/client/${id}`),
        fetchWithAuth(`/clients/${id}/status-history`)
      ]);
      setClient(clientData);
      setReservations(resData);
      setStatusHistory(historyData);
      
      // Sync form states
      setFullName(clientData.fullName);
      setEmail(clientData.email);
      setPhone(clientData.phone);
      setDob(clientData.dob ? new Date(clientData.dob).toISOString().split('T')[0] : "");
      setGender(clientData.gender || "");
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleEditClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchWithAuth(`/clients/${id}`, {
        method: "PUT",
        body: JSON.stringify({ fullName, email, phone, password, dob, gender }),
      });
      toast.success("Client mis à jour avec succès");
      setIsEditOpen(false);
      setPassword("");
      loadDetails(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la modification");
    }
  };

  const toggleActive = async () => {
    if (!client) return;
    if (!activeComment) {
      toast.error("Le commentaire est obligatoire.");
      return;
    }
    try {
      await fetchWithAuth(`/clients/${id}/toggle-active`, { 
        method: "PATCH",
        body: JSON.stringify({ comment: activeComment })
      });
      toast.success(client.isActive ? "Compte désactivé" : "Compte réactivé");
      setActiveComment("");
      loadDetails(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'action");
    }
  };

  const toggleBlacklist = async () => {
    if (!client) return;
    try {
      await fetchWithAuth(`/clients/${id}/toggle-blacklist`, { 
        method: "PATCH",
        body: JSON.stringify({ reason: blacklistInput })
      });
      toast.success(client.isBlacklisted ? "Retiré de la liste noire" : "Ajouté à la liste noire");
      setBlacklistInput("");
      loadDetails(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'action");
    }
  };

  if (loading) return <div className="flex justify-center p-12 text-primary font-medium">Chargement...</div>;
  if (!client) return <div className="p-12 text-center text-destructive">Client introuvable.</div>;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Confirmée": return <Badge className="bg-green-500">{status}</Badge>;
      case "En attente": return <Badge variant="secondary">{status}</Badge>;
      case "Annulée": return <Badge variant="destructive">{status}</Badge>;
      case "Absence": return <Badge variant="destructive">{status}</Badge>;
      case "Consommée": return <Badge className="bg-blue-500">{status}</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getPaymentBadge = (res: Reservation) => {
    if (res.isFree) return <Badge className="bg-yellow-500 text-black">Gratuit</Badge>;
    if (res.paymentStatus === "Payée") return <Badge className="bg-green-600">Payé</Badge>;
    return <Badge variant="destructive">Non payé</Badge>;
  };

  const getActionTypeBadge = (type: string) => {
    switch (type) {
      case 'BLACKLIST': return <Badge variant="destructive">BLACKLIST</Badge>;
      case 'UNBLACKLIST': return <Badge className="bg-green-600">DÉ-BLACKLIST</Badge>;
      case 'ACTIVATE': return <Badge className="bg-green-600">ACTIVATION</Badge>;
      case 'DEACTIVATE': return <Badge variant="destructive">DÉSACTIVATION</Badge>;
      case 'AUTO_BLACKLIST': return <Badge variant="destructive" className="border-2 border-red-200">AUTO-BLACKLIST</Badge>;
      default: return <Badge>{type}</Badge>;
    }
  };

  const filteredReservations = reservations.filter(res => {
    let matchesDate = true;
    if (dateRange?.from) {
      const resDate = startOfDay(parseISO(res.date));
      if (dateRange.to) {
        matchesDate = isWithinInterval(resDate, { 
          start: startOfDay(dateRange.from), 
          end: startOfDay(dateRange.to) 
        });
      } else {
        matchesDate = resDate.getTime() === startOfDay(dateRange.from).getTime();
      }
    }
    const matchesStatus = filterStatus === "all" || res.status === filterStatus;
    const matchesType = filterType === "all" || res.type === filterType;
    const matchesCategory = filterCategory === "all" || res.category === filterCategory;
    const matchesCode = !filterCode || res.reservationCode.toLowerCase().includes(filterCode.toLowerCase());
    return matchesDate && matchesStatus && matchesType && matchesCategory && matchesCode;
  });

  const totalPages = Math.ceil(filteredReservations.length / itemsPerPage);
  const paginatedReservations = filteredReservations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className={`space-y-6 animate-in fade-in duration-500 ${refreshing ? 'opacity-70' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link to="/admin/clients"><ArrowLeft className="w-4 h-4"/></Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Profil Client</h1>
          {refreshing && <Clock className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>

        <div className="flex items-center gap-2">
          {/* Blacklist AlertDialog */}
          <AlertDialog onOpenChange={(open) => !open && setBlacklistInput("")}>
            <AlertDialogTrigger asChild>
              <Button 
                variant="outline" 
                className={`gap-2 ${client.isBlacklisted ? 'text-primary' : 'text-destructive hover:bg-destructive/10'}`}
              >
                <UserX className="w-4 h-4"/> 
                {client.isBlacklisted ? "Dé-blacklister" : "Blacklister"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmer l'action</AlertDialogTitle>
                <AlertDialogDescription>
                  {client.isBlacklisted 
                    ? "Voulez-vous vraiment retirer ce client de la liste noire ?" 
                    : "Voulez-vous vraiment blacklister ce client ? Son compte restera ACTIF pour consultation, mais les nouvelles réservations seront bloquées."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              
              {!client.isBlacklisted && (
                <div className="py-4 space-y-2">
                  <Label htmlFor="reason">Motif (Optionnel)</Label>
                  <Input 
                    id="reason" 
                    placeholder="Motif du blacklistage..."
                    value={blacklistInput}
                    onChange={(e) => setBlacklistInput(e.target.value)}
                  />
                </div>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={toggleBlacklist} 
                  className={client.isBlacklisted ? "bg-primary" : "bg-destructive text-destructive-foreground hover:bg-destructive/90"}
                >
                  Confirmer
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Toggle Active AlertDialog */}
          <AlertDialog onOpenChange={(open) => !open && setActiveComment("")}>
            <AlertDialogTrigger asChild>
              <Button 
                variant={client.isActive === false ? "outline" : "destructive"} 
                className="gap-2"
              >
                <Power className="w-4 h-4"/>
                {client.isActive ? "Désactiver" : "Activer"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmer l'action</AlertDialogTitle>
                <AlertDialogDescription>
                  {client.isActive 
                    ? "Voulez-vous vraiment désactiver ce compte ? Le client ne pourra plus se connecter." 
                    : "Voulez-vous réactiver le compte de ce client ?"}
                </AlertDialogDescription>
              </AlertDialogHeader>
              
              <div className="py-4 space-y-2">
                <Label htmlFor="comment">Commentaire (Obligatoire)</Label>
                <Input 
                  id="comment" 
                  placeholder="Ex: Demande du client, Régularisation..." 
                  value={activeComment}
                  onChange={(e) => setActiveComment(e.target.value)}
                />
              </div>

              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction 
                  disabled={!activeComment}
                  onClick={toggleActive} 
                  className={client.isActive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : "bg-green-600 hover:bg-green-700"}
                >
                  Confirmer
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Edit2 className="w-4 h-4"/> Modifier</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Modifier les informations</DialogTitle>
                <DialogDescription className="hidden">
                  Mettez à jour les informations du client.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditClient} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Nom Complet</Label>
                  <Input value={fullName} onChange={e=>setFullName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Téléphone</Label>
                    <Input value={phone} onChange={e=>setPhone(e.target.value)} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 flex flex-col justify-end">
                    <Label>Date de naissance</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !dob && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dob ? format(parseISO(dob), "dd/MM/yyyy") : <span>Choisir...</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={dob ? parseISO(dob) : undefined}
                          onSelect={(d) => d && setDob(format(d, "yyyy-MM-dd"))}
                          initialFocus
                          locale={fr}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label>Genre</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="M">Homme</SelectItem>
                        <SelectItem value="F">Femme</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  <Label>Nouveau mot de passe (optionnel)</Label>
                  <div className="relative">
                    <Input type={showPassword ? "text" : "password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Laisser vide pour conserver l'actuel" />
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="sm" 
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  </div>
                </div>
                <Button type="submit" className="w-full">Mettre à jour</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card className={`border-primary/20 ${client.isActive === false ? 'bg-muted/10' : ''}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="w-5 h-5 text-primary" /> Profil Personnel
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex flex-col gap-1 pb-2 border-b border-muted">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Nom Complet</span>
                  <span className="font-semibold text-foreground">{client.fullName}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-primary" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Email</span>
                    <span>{client.email}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="w-4 h-4 text-primary" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Téléphone</span>
                    <span>{client.phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Gift className="w-4 h-4 text-primary" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Infos</span>
                    <span>{client.dob ? format(new Date(client.dob), 'dd MMMM yyyy', { locale: fr }) : 'N/A'} • {client.gender === 'M' ? 'Homme' : 'Femme'}</span>
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t space-y-3">
                <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Absences</span>
                  <span className={`font-bold ${client.absenceCount >= 2 ? "text-destructive" : "text-primary"}`}>
                    {client.absenceCount}/3
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Blacklisté</span>
                  <Badge variant={client.isBlacklisted ? "destructive" : "outline"} className="text-[10px]">
                    {client.isBlacklisted ? "OUI" : "NON"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Compte</span>
                  <Badge className={client.isActive ? "bg-green-600" : "bg-destructive"} style={{ fontSize: '10px' }}>
                    {client.isActive ? "ACTIVÉ" : "DÉSACTIVÉ"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>


        </div>

        <div className="md:col-span-2 space-y-6">
          {/* Reservation History Table */}
          <Card className="border-primary/20 overflow-hidden">
            <CardHeader className="bg-muted/5 pb-4 border-b">
              <div className="flex items-center justify-between mb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" /> Historique des Réservations
                </CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Input 
                      placeholder="Code..." 
                      className="h-8 w-32 text-xs pl-7" 
                      value={filterCode}
                      onChange={e => setFilterCode(e.target.value)}
                    />
                    <Search className="w-3 h-3 absolute left-2.5 top-2.5 text-muted-foreground" />
                  </div>
                  {(dateRange || filterStatus !== "all" || filterType !== "all" || filterCategory !== "all" || filterCode) && (
                    <Button variant="ghost" size="sm" className="h-8 text-[10px] text-destructive" onClick={() => {
                      setDateRange(undefined); setFilterStatus("all");
                      setFilterType("all"); setFilterCategory("all"); setFilterCode("");
                    }}>Effacer</Button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-8 text-[10px] w-[180px] justify-start">
                      <CalendarIcon className="mr-2 h-3 w-3" />
                      {dateRange?.from ? (dateRange.to ? `${format(dateRange.from, "dd MMM")} - ${format(dateRange.to, "dd MMM")}` : format(dateRange.from, "dd MMM yyyy")) : "Période"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0 w-auto" align="start">
                    <Calendar mode="range" selected={dateRange} onSelect={setDateRange} numberOfMonths={2} locale={fr} />
                  </PopoverContent>
                </Popover>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="h-8 text-[10px] w-24"><SelectValue placeholder="Type"/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    <SelectItem value="Normale">Normal</SelectItem>
                    <SelectItem value="Abonnement">Abon.</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="h-8 text-[10px] w-24"><SelectValue placeholder="Cat."/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes</SelectItem>
                    <SelectItem value="6v6">6v6</SelectItem>
                    <SelectItem value="7v7">7v7</SelectItem>
                    <SelectItem value="Padel">Padel</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-8 text-[10px] w-28"><SelectValue placeholder="Statut"/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    <SelectItem value="Confirmée">Confirmée</SelectItem>
                    <SelectItem value="En attente">En attente</SelectItem>
                    <SelectItem value="Consommée">Consommée</SelectItem>
                    <SelectItem value="Annulée">Annulée</SelectItem>
                    <SelectItem value="Absence">Absence</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/20">
                    <TableHead className="text-[11px] font-bold py-3 pl-4">Code</TableHead>
                    <TableHead className="text-[11px] font-bold">Type</TableHead>
                    <TableHead className="text-[11px] font-bold">Cat.</TableHead>
                    <TableHead className="text-[11px] font-bold">Terrain</TableHead>
                    <TableHead className="text-[11px] font-bold">Date</TableHead>
                    <TableHead className="text-[11px] font-bold text-center">Statut</TableHead>
                    <TableHead className="text-[11px] font-bold text-center pr-4">Paiement</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReservations.map((res) => (
                    <TableRow key={res._id} className="hover:bg-muted/10 transition-colors border-b last:border-0">
                      <TableCell className="font-mono text-[10px] font-bold pl-4">{res.reservationCode}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[9px] py-0 h-4">{res.type}</Badge></TableCell>
                      <TableCell className="text-[10px] font-medium">{res.category}</TableCell>
                      <TableCell className="text-[10px]">{res.terrain}</TableCell>
                      <TableCell className="text-[10px] whitespace-nowrap">{res.date}</TableCell>
                      <TableCell className="text-center">{getStatusBadge(res.status)}</TableCell>
                      <TableCell className="text-center pr-4">{getPaymentBadge(res)}</TableCell>
                    </TableRow>
                  ))}
                  {paginatedReservations.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground italic text-xs">Aucun résultat.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/5">
                  <span className="text-[10px] text-muted-foreground">Page {currentPage}/{totalPages}</span>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" className="h-7 text-[10px]" onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}>Préc.</Button>
                    <Button variant="outline" size="sm" className="h-7 text-[10px]" onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}>Suiv.</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status History Table */}
          <Card className="border-primary/20 overflow-hidden shadow-sm">
            <CardHeader className="bg-muted/5 border-b py-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" /> Historique du Statut du Compte
              </CardTitle>
              <CardDescription className="text-xs">Traçabilité complète des changements de restrictions et d'activation</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-[11px] font-bold pl-6 py-4">Action</TableHead>
                    <TableHead className="text-[11px] font-bold">Date & Heure</TableHead>
                    <TableHead className="text-[11px] font-bold">Motif / Commentaire</TableHead>
                    <TableHead className="text-[11px] font-bold text-right pr-6">Opérateur</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statusHistory.map((h) => (
                    <TableRow key={h._id} className="border-b last:border-0 hover:bg-muted/10">
                      <TableCell className="pl-6">{getActionTypeBadge(h.actionType)}</TableCell>
                      <TableCell className="text-[10px] font-medium text-muted-foreground">
                        {format(new Date(h.createdAt), 'dd/MM/yyyy • HH:mm', { locale: fr })}
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <div className="flex items-start gap-2">
                          <MessageCircle className="w-3 h-3 text-muted-foreground mt-1 shrink-0" />
                          <span className="text-[11px] font-medium leading-relaxed">{h.comment}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Badge variant="secondary" className="text-[9px] font-bold px-2 uppercase">
                          {h.performedBy}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {statusHistory.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10 text-muted-foreground italic text-xs">
                        Aucun changement de statut enregistré.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
