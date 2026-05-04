import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandItem, 
  CommandList 
} from "@/components/ui/command";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Plus, Search, Trash2, Clock, X, Filter, Check, ChevronsUpDown, Eye, Calendar as CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";
import { cn } from "@/lib/utils";
import { format, isWithinInterval, parseISO, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { DateRange } from "react-day-picker";

interface Client {
  _id: string;
  fullName: string;
  email: string;
}

interface Reservation {
  _id: string;
  clientId: Client;
  reservationCode: string;
  terrain: string;
  date: string;
  time: string;
  status: string;
  type: string;
  category: string;
  paymentStatus: string;
}

const STANDARD_SLOTS = [
  "08:00 - 09:00", "09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00",
  "12:00 - 13:00", "13:00 - 14:00", "14:00 - 15:00", "15:00 - 16:00",
  "16:00 - 17:00", "17:00 - 18:00", "18:00 - 19:00", "19:00 - 20:00",
  "20:00 - 21:00", "21:00 - 22:00", "22:00 - 23:00", "23:00 - 00:00"
];

export default function AdminReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [openClientSelect, setOpenClientSelect] = useState(false);
  const [clientSearch, setClientSearch] = useState("");

  // Pagination & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPayment, setFilterPayment] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form states
  const [clientId, setClientId] = useState("");
  const [reservationCategory, setReservationCategory] = useState("6v6");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [status, setStatus] = useState("Confirmée");
  const [availableSlots, setAvailableSlots] = useState<{slot: string, available: boolean, reason?: string}[]>([]);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  useEffect(() => {
    if (date && reservationCategory && isAddOpen) {
      const checkAvailability = async () => {
        setIsCheckingAvailability(true);
        try {
          const res = await fetchWithAuth(`/reservations/availability?date=${date}&category=${reservationCategory}`);
          setAvailableSlots(res);
          // Reset time if it becomes unavailable
          const currentSlot = res.find((s: any) => s.slot === time);
          if (time && currentSlot && !currentSlot.available) {
            setTime("");
          }
        } catch (err) {
          console.error("Erreur check disponibilité", err);
        } finally {
          setIsCheckingAvailability(false);
        }
      };
      checkAvailability();
    } else {
      setAvailableSlots([]);
    }
  }, [date, reservationCategory, isAddOpen]);

  const loadData = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);

      const [resData, clientsData] = await Promise.all([
        fetchWithAuth("/reservations"),
        fetchWithAuth("/clients")
      ]);
      setReservations(resData);
      setClients(clientsData);
    } catch (err: any) {
      toast.error("Erreur de chargement: " + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      toast.error("Veuillez sélectionner un client");
      return;
    }
    try {
      await fetchWithAuth("/reservations", {
        method: "POST",
        body: JSON.stringify({ clientId, category: reservationCategory, date, time, status, canal: "sur place" }),
      });
      toast.success("Réservation créée avec succès");
      setIsAddOpen(false);
      setClientId(""); setDate(""); setTime(""); setClientSearch("");
      loadData(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la création");
    }
  };

  const getStatusBadge = (currentStatus: string) => {
    switch (currentStatus) {
      case "Confirmée": return <Badge className="bg-blue-500 hover:bg-blue-600 text-[10px] h-5">{currentStatus}</Badge>;
      case "En attente": return <Badge className="bg-amber-500 hover:bg-amber-600 text-[10px] h-5">{currentStatus}</Badge>;
      case "Annulée": return <Badge className="bg-slate-500 hover:bg-slate-600 text-[10px] h-5">{currentStatus}</Badge>;
      case "Absence": return <Badge variant="destructive" className="text-[10px] h-5">{currentStatus}</Badge>;
      case "Consommée": return <Badge className="bg-green-500 hover:bg-green-600 text-[10px] h-5">{currentStatus}</Badge>;
      default: return <Badge className="text-[10px] h-5">{currentStatus}</Badge>;
    }
  };

  const getPaymentBadge = (paymentStatus: string) => {
    if (paymentStatus === "Payée") {
      return <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 text-[10px] h-5">Payée</Badge>;
    }
    return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 text-[10px] h-5">Non payée</Badge>;
  };

  const filteredReservations = reservations.filter(res => {
    const clientName = res.clientId?.fullName || "";
    
    // Search Filter
    const matchesSearch = clientName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (res.reservationCode && res.reservationCode.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Date Range Filter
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

    // Dropdown Filters
    const matchesStatus = filterStatus === "all" || res.status === filterStatus;
    const matchesCategory = filterCategory === "all" || res.category === filterCategory;
    const matchesPayment = filterPayment === "all" || res.paymentStatus === filterPayment;
    
    const isNormal = !res.type || res.type === "Normale";
    
    return matchesSearch && matchesDate && matchesStatus && matchesCategory && matchesPayment && isNormal;
  });

  const totalPages = Math.ceil(filteredReservations.length / itemsPerPage);
  const paginatedReservations = filteredReservations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold tracking-tight">Gestion des Réservations</h1>
          {refreshing && <Clock className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) setClientSearch(""); }}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4"/> Nouvelle Réservation</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>Créer une réservation</DialogTitle>
              <DialogDescription className="hidden">
                Remplissez le formulaire ci-dessous pour créer une nouvelle réservation.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddReservation} className="space-y-6 pt-4">
              {/* Client Selector (Unified Bar) */}
              <div className="space-y-2 flex flex-col">
                <Label>Client</Label>
                <Popover open={openClientSelect} onOpenChange={setOpenClientSelect}>
                  <PopoverTrigger asChild>
                    <div className="relative group">
                      <Input 
                        placeholder="Rechercher un client..."
                        value={clientSearch}
                        onChange={(e) => {
                          setClientSearch(e.target.value);
                          if (clientId) setClientId(""); 
                          setOpenClientSelect(true);
                        }}
                        className="pr-10 h-10 transition-all focus:ring-primary/20"
                      />
                      <div className="absolute right-3 top-2.5 flex items-center gap-1.5 text-muted-foreground">
                        {clientSearch && (
                          <X 
                            className="w-3.5 h-3.5 cursor-pointer hover:text-destructive transition-colors" 
                            onClick={(e) => { e.stopPropagation(); setClientSearch(""); setClientId(""); }}
                          />
                        )}
                        <Search className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </PopoverTrigger>
                  <PopoverContent 
                    className="p-0 w-[400px] shadow-xl border-primary/10" 
                    align="start" 
                    onOpenAutoFocus={(e) => e.preventDefault()}
                  >
                    <Command className="rounded-lg border-none">
                      <CommandList className="max-h-[300px]">
                        <CommandEmpty className="py-6 text-sm text-center italic text-muted-foreground">
                          Aucun client ne correspond à "{clientSearch}"
                        </CommandEmpty>
                        <CommandGroup heading="Suggestions de clients">
                          {clients
                            .filter(c => c.fullName.toLowerCase().includes(clientSearch.toLowerCase()))
                            .slice(0, 10)
                            .map((c) => (
                            <CommandItem
                              key={c._id}
                              value={c.fullName}
                              onSelect={() => {
                                setClientId(c._id);
                                setClientSearch(c.fullName);
                                setOpenClientSelect(false);
                              }}
                              className="flex items-center justify-between py-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <Check
                                  className={cn(
                                    "h-4 w-4 text-primary",
                                    clientId === c._id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <span className="font-medium">{c.fullName}</span>
                              </div>
                              <span className="text-[10px] text-muted-foreground italic">{c.email}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Catégorie (Terrain affecté automatiquement)</Label>
                <Select value={reservationCategory} onValueChange={setReservationCategory} required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6v6">Foot 6v6</SelectItem>
                    <SelectItem value="7v7">Foot 7v7</SelectItem>
                    <SelectItem value="Padel">Padel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 flex flex-col justify-end">
                  <Label>Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(parseISO(date), "dd/MM/yyyy") : <span>Choisir...</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date ? parseISO(date) : undefined}
                        onSelect={(d) => d && setDate(format(d, "yyyy-MM-dd"))}
                        initialFocus
                        locale={fr}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2 flex flex-col justify-end">
                  <Label className="flex items-center gap-2">
                    Créneau 
                    {isCheckingAvailability && <Clock className="w-3 h-3 animate-spin text-primary" />}
                  </Label>
                  <Select value={time} onValueChange={setTime} disabled={!date || !reservationCategory || isCheckingAvailability} required>
                    <SelectTrigger>
                      <SelectValue placeholder={!date || !reservationCategory ? "Sélectionnez date & catégorie" : "Sélectionner..."} />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {(availableSlots.length > 0 
                        ? availableSlots 
                        : STANDARD_SLOTS.map(s => ({ slot: s, available: true as boolean, reason: undefined as string | undefined }))
                      ).map((slotData, idx) => (
                        <SelectItem 
                          key={idx} 
                          value={slotData.slot} 
                          disabled={!slotData.available}
                          className={cn(
                            !slotData.available && "opacity-50 text-muted-foreground bg-muted/20"
                          )}
                        >
                          <div className="flex justify-between w-full gap-4">
                            <span className={cn(!slotData.available && "line-through")}>{slotData.slot}</span>
                            {!slotData.available && slotData.reason && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-destructive/10 text-destructive/70">
                                {slotData.reason === 'RÉSERVÉ' ? 'Occupé' : 
                                 slotData.reason === 'ABONNEMENT' ? 'Abonnement' :
                                 slotData.reason === 'FERMÉ' || slotData.reason === 'HORS_HORAIRE' ? 'Fermé' :
                                 slotData.reason === 'PASSÉ' ? 'Passé' : 'Indispo.'}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Statut Initial</Label>
                <Select value={status} onValueChange={setStatus} required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Confirmée">Confirmée</SelectItem>
                    <SelectItem value="En attente">En attente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">Enregistrer la réservation</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className={refreshing ? "opacity-70 pointer-events-none" : ""}>
        <CardHeader className="border-b bg-muted/5 pb-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-primary">Liste des réservations</CardTitle>
              {(searchQuery || dateRange || filterStatus !== "all" || filterCategory !== "all" || filterPayment !== "all") && (
                <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => {
                  setSearchQuery(""); setDateRange(undefined); setFilterStatus("all"); setFilterCategory("all"); setFilterPayment("all"); setCurrentPage(1);
                }}>
                  <X className="w-3 h-3 mr-1" /> Effacer les filtres
                </Button>
              )}
            </div>
            
            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Search Bar */}
              <div className="relative w-full max-w-xs">
                <Input 
                  placeholder="Rechercher par client ou code..." 
                  className="h-10 text-sm pl-9"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                />
                <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground opacity-50" />
              </div>

              {/* Date Range Picker */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-10 justify-start text-left font-normal w-[240px]",
                      !dateRange && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "dd/MM/yyyy")} - {format(dateRange.to, "dd/MM/yyyy")}
                        </>
                      ) : (
                        format(dateRange.from, "dd/MM/yyyy")
                      )
                    ) : (
                      <span>Filtrer par date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={(range) => { setDateRange(range); setCurrentPage(1); }}
                    numberOfMonths={2}
                    locale={fr}
                  />
                </PopoverContent>
              </Popover>



              {/* Category Filter */}
              <Select value={filterCategory} onValueChange={(val) => { setFilterCategory(val); setCurrentPage(1); }}>
                <SelectTrigger className="h-10 text-xs w-[130px]">
                  <SelectValue placeholder="Catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  <SelectItem value="6v6">6v6</SelectItem>
                  <SelectItem value="7v7">7v7</SelectItem>
                  <SelectItem value="Padel">Padel</SelectItem>
                </SelectContent>
              </Select>

              {/* Status Filter */}
              <Select value={filterStatus} onValueChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}>
                <SelectTrigger className="h-10 text-xs w-[140px]">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="Confirmée">Confirmée</SelectItem>
                  <SelectItem value="En attente">En attente</SelectItem>
                  <SelectItem value="Consommée">Consommée</SelectItem>
                  <SelectItem value="Annulée">Annulée</SelectItem>
                  <SelectItem value="Absence">Absence</SelectItem>
                </SelectContent>
              </Select>

              {/* Payment Filter */}
              <Select value={filterPayment} onValueChange={(val) => { setFilterPayment(val); setCurrentPage(1); }}>
                <SelectTrigger className="h-10 text-xs w-[130px]">
                  <SelectValue placeholder="Paiement" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tout paiement</SelectItem>
                  <SelectItem value="Payée">Payée</SelectItem>
                  <SelectItem value="Non payée">Non payée</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="rounded-md border overflow-hidden mt-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-bold py-4 pl-4">Code</TableHead>
                  <TableHead className="font-bold">Client</TableHead>
                  <TableHead className="font-bold">Catégorie</TableHead>
                  <TableHead className="font-bold">Date</TableHead>
                  <TableHead className="font-bold">Horaire</TableHead>
                  <TableHead className="font-bold text-center">Statut</TableHead>
                  <TableHead className="font-bold text-center">Paiement</TableHead>
                  <TableHead className="text-right font-bold pr-4">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedReservations.map((res) => (
                  <TableRow key={res._id} className="hover:bg-muted/20 transition-colors">
                    <TableCell className="font-mono text-[10px] font-bold pl-4">{res.reservationCode || 'N/A'}</TableCell>
                    <TableCell className="font-medium text-sm">{res.clientId?.fullName || 'Inconnu'}</TableCell>
                    <TableCell className="text-xs font-bold">{res.category || 'N/A'}</TableCell>
                    <TableCell className="text-xs">{res.date}</TableCell>
                    <TableCell className="text-xs">{res.time}</TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(res.status)}
                    </TableCell>
                    <TableCell className="text-center">
                      {getPaymentBadge(res.paymentStatus)}
                    </TableCell>
                    <TableCell className="text-right pr-4">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild className="h-8 px-2 text-[11px] font-bold gap-1.5">
                          <Link to={`/admin/reservations/${res._id}`}>
                            <Eye className="w-3.5 h-3.5" /> Voir
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {paginatedReservations.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground italic">
                      <Filter className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      Aucune réservation trouvée.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-4 border-t bg-muted/5 mt-4">
              <div className="text-xs text-muted-foreground">
                Page {currentPage} sur {totalPages} ({filteredReservations.length} résultats)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Précédent
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      className="w-8 h-8 p-0 text-xs"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
