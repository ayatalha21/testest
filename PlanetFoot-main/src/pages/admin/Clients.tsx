import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Edit2, Eye, EyeOff, Plus, Power, Search, UserX, Clock, Calendar as CalendarIcon, ArrowUpDown, ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";

interface Client {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  dob?: string;
  gender?: string;
  absenceCount: number;
  isBlacklisted: boolean;
  isActive: boolean;
}

export default function AdminClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Pagination & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  
  const [showPasswordAdd, setShowPasswordAdd] = useState(false);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterBlacklist, setFilterBlacklist] = useState("all");
  const [sortAbsences, setSortAbsences] = useState<'asc' | 'desc' | null>(null);

  // Deactivate Reason state
  const [blacklistReasonInput, setBlacklistReasonInput] = useState("");
  const [deactivateReasonInput, setDeactivateReasonInput] = useState("");

  const loadClients = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);
      
      const data = await fetchWithAuth("/clients");
      setClients(data);
    } catch (err: any) {
      toast.error("Erreur de chargement: " + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchWithAuth("/clients", {
        method: "POST",
        body: JSON.stringify({ fullName, email, phone, password, dob, gender }),
      });
      toast.success("Client ajouté");
      setIsAddOpen(false);
      resetForm();
      loadClients(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'ajout");
    }
  };

  const handleEditClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    try {
      await fetchWithAuth(`/clients/${selectedClient._id}`, {
        method: "PUT",
        body: JSON.stringify({ fullName, email, phone, password, dob, gender }),
      });
      toast.success("Modifications enregistrées");
      setIsEditOpen(false);
      resetForm();
      loadClients(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la modification");
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean, reason?: string) => {
    try {
      await fetchWithAuth(`/clients/${id}/toggle-active`, { 
        method: "PATCH",
        body: JSON.stringify({ comment: reason || "" })
      });
      toast.success(currentStatus === false ? "Réactivé" : "Désactivé");
      setDeactivateReasonInput("");
      loadClients(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'action");
    }
  };

  const toggleBlacklist = async (id: string, currentStatus: boolean, reason?: string) => {
    try {
      await fetchWithAuth(`/clients/${id}/toggle-blacklist`, { 
        method: "PATCH",
        body: JSON.stringify({ reason })
      });
      toast.success(currentStatus ? "Retiré de la blacklist" : "Mis en blacklist");
      setBlacklistReasonInput("");
      loadClients(true);
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'action");
    }
  };

  const openEdit = (client: Client) => {
    setSelectedClient(client);
    setFullName(client.fullName);
    setEmail(client.email);
    setPhone(client.phone);
    setDob(client.dob ? new Date(client.dob).toISOString().split('T')[0] : "");
    setGender(client.gender || "");
    setPassword("");
    setIsEditOpen(true);
  };

  const resetForm = () => {
    setFullName(""); setEmail(""); setPhone(""); setPassword("");
    setDob(""); setGender("");
    setSelectedClient(null);
  };

  const getStatusBadge = (client: Client) => {
    if (client.isActive === false) return <Badge variant="secondary">INACTIF</Badge>;
    return <Badge className="bg-green-500">ACTIF</Badge>;
  };

  const filteredClients = clients
    .filter(c => {
      const matchesSearch = c.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            c.phone.includes(searchQuery);
      
      const matchesStatus = filterStatus === "all" || (filterStatus === "active" ? c.isActive !== false : c.isActive === false);
      const matchesBlacklist = filterBlacklist === "all" || (filterBlacklist === "yes" ? c.isBlacklisted : !c.isBlacklisted);

      return matchesSearch && matchesStatus && matchesBlacklist;
    })
    .sort((a, b) => {
      if (sortAbsences === 'desc') {
        return b.absenceCount - a.absenceCount;
      } else if (sortAbsences === 'asc') {
        return a.absenceCount - b.absenceCount;
      }
      return 0;
    });

  const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
  const paginatedClients = filteredClients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold tracking-tight">Gestion des Clients</h1>
          {refreshing && <Clock className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
        
        <div className="flex gap-2">
          <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="w-4 h-4"/> Nouveau Client</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Ajouter un client</DialogTitle>
                <DialogDescription className="hidden">
                  Remplissez le formulaire pour ajouter un nouveau client.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddClient} className="space-y-4 pt-4">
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
                <div className="space-y-2">
                  <Label>Mot de passe initial</Label>
                  <div className="relative">
                    <Input type={showPasswordAdd ? "text" : "password"} value={password} onChange={e=>setPassword(e.target.value)} required />
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="sm" 
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPasswordAdd(!showPasswordAdd)}
                    >
                      {showPasswordAdd ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  </div>
                </div>
                <Button type="submit" className="w-full">Créer le compte</Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={isEditOpen} onOpenChange={(val) => { setIsEditOpen(val); if(!val) resetForm(); }}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Modifier Client</DialogTitle>
                <DialogDescription className="hidden">
                  Modifiez les informations de ce client.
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
                <div className="space-y-2">
                  <Label>Changer mot de passe (optionnel)</Label>
                  <div className="relative">
                    <Input type={showPasswordEdit ? "text" : "password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Laisser vide pour ne pas changer" />
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="sm" 
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPasswordEdit(!showPasswordEdit)}
                    >
                      {showPasswordEdit ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  </div>
                </div>
                <Button type="submit" className="w-full">Enregistrer</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className={refreshing ? "opacity-70 pointer-events-none" : ""}>
        <CardHeader className="flex flex-col space-y-4 pb-4 border-b">
          <div className="flex flex-row items-center justify-between">
            <CardTitle className="text-xl font-bold text-primary">Liste des clients</CardTitle>
            {(searchQuery || filterStatus !== "all" || filterBlacklist !== "all" || sortAbsences !== null) && (
              <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive" onClick={() => {
                setSearchQuery(""); setFilterStatus("all"); setFilterBlacklist("all"); setSortAbsences(null); setCurrentPage(1);
              }}>
                Effacer les filtres
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm">
              <Input 
                type="text" 
                placeholder="Rechercher par nom, email ou tél..." 
                value={searchQuery}
                className="pl-9 h-10"
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              />
              <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground opacity-50"/>
            </div>
            <Select value={filterStatus} onValueChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}>
              <SelectTrigger className="h-10 w-[150px]"><SelectValue placeholder="Statut" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="inactive">Inactifs</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterBlacklist} onValueChange={(val) => { setFilterBlacklist(val); setCurrentPage(1); }}>
              <SelectTrigger className="h-10 w-[150px]"><SelectValue placeholder="Blacklisté" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous (Blacklist)</SelectItem>
                <SelectItem value="yes">Blacklistés</SelectItem>
                <SelectItem value="no">Non blacklistés</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-center py-10 text-muted-foreground animate-pulse">Chargement des données...</p>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-bold">Nom</TableHead>
                    <TableHead className="font-bold">Email</TableHead>
                    <TableHead className="font-bold">Téléphone</TableHead>
                    <TableHead className="font-bold text-center">
                      <div className="flex items-center justify-center">
                        Absences
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="ml-1 h-6 w-6" 
                          onClick={() => {
                            if (sortAbsences === null) setSortAbsences('desc');
                            else if (sortAbsences === 'desc') setSortAbsences('asc');
                            else setSortAbsences(null);
                          }}
                        >
                          {sortAbsences === 'desc' ? (
                            <ArrowDown className="h-3.5 w-3.5" />
                          ) : sortAbsences === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                          )}
                        </Button>
                      </div>
                    </TableHead>
                    <TableHead className="font-bold text-center">Blacklisté</TableHead>
                    <TableHead className="font-bold text-center">Statut</TableHead>
                    <TableHead className="text-right font-bold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedClients.map((client) => {
                    const isInactive = client.isActive === false;
                    const rowClass = isInactive ? "bg-muted/10" : "hover:bg-muted/30";
                    const cellClass = isInactive ? "opacity-50 grayscale-[0.5]" : "";

                    return (
                      <TableRow key={client._id} className={rowClass}>
                        <TableCell className={`font-medium ${cellClass}`}>{client.fullName}</TableCell>
                        <TableCell className={`text-sm ${cellClass}`}>{client.email}</TableCell>
                        <TableCell className={`text-sm ${cellClass}`}>{client.phone}</TableCell>
                        <TableCell className={`text-center ${cellClass}`}>
                          <span className={`px-2 py-1 rounded text-xs font-bold ${client.absenceCount >= 2 ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
                            {client.absenceCount}/3
                          </span>
                        </TableCell>
                        <TableCell className={`text-center ${cellClass}`}>
                          <Badge variant={client.isBlacklisted ? "destructive" : "outline"} className="text-[10px]">
                            {client.isBlacklisted ? "Oui" : "Non"}
                          </Badge>
                        </TableCell>
                        <TableCell className={`text-center ${cellClass}`}>{getStatusBadge(client)}</TableCell>
                        <TableCell className="text-right flex items-center justify-end gap-1 py-4">
                          <Button variant="ghost" size="sm" asChild title="Détails">
                            <Link to={`/admin/clients/${client._id}`}>
                              <Eye className="w-4 h-4 text-muted-foreground" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(client)} title="Modifier">
                            <Edit2 className="w-4 h-4 text-primary" />
                          </Button>
                          
                          {/* Confirmation for Blacklist */}
                          <AlertDialog onOpenChange={(open) => !open && setBlacklistReasonInput("")}>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                title={client.isBlacklisted ? "Retirer de la Liste Noire" : "Mettre en Liste Noire"}
                              >
                                <UserX className={`w-4 h-4 ${client.isBlacklisted ? 'text-primary' : 'text-destructive'}`} />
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
                                <div className="py-2 space-y-2">
                                  <Label>Motif du blacklistage</Label>
                                  <Input 
                                    placeholder="Ex: Absences répétées..." 
                                    value={blacklistReasonInput}
                                    onChange={(e) => setBlacklistReasonInput(e.target.value)}
                                  />
                                </div>
                              )}

                              <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                <AlertDialogAction onClick={() => toggleBlacklist(client._id, client.isBlacklisted, blacklistReasonInput)} className={client.isBlacklisted ? "bg-primary" : "bg-destructive text-destructive-foreground hover:bg-destructive/90"}>
                                  Confirmer
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          {/* Confirmation for Deactivate */}
                          <AlertDialog onOpenChange={(open) => !open && setDeactivateReasonInput("")}>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                title={client.isActive === false ? "Activer le compte" : "Désactiver le compte"}
                              >
                                <Power className={`w-4 h-4 ${client.isActive === false ? 'text-green-500' : 'text-destructive'}`} />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmer l'action</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {client.isActive === false 
                                    ? "Voulez-vous réactiver le compte de ce client ?" 
                                    : "Voulez-vous vraiment désactiver ce compte ?"}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              
                              {client.isActive !== false && (
                                <div className="py-2 space-y-2">
                                  <Label>Motif de la désactivation</Label>
                                  <Input 
                                    placeholder="Ex: Demande client, comportement..." 
                                    value={deactivateReasonInput}
                                    onChange={(e) => setDeactivateReasonInput(e.target.value)}
                                  />
                                </div>
                              )}

                              <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                <AlertDialogAction onClick={() => toggleActive(client._id, client.isActive, deactivateReasonInput)} className={client.isActive === false ? "bg-green-600 hover:bg-green-700" : "bg-destructive text-destructive-foreground hover:bg-destructive/90"}>
                                  Confirmer
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {paginatedClients.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-muted-foreground italic">Aucun client trouvé.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between space-x-2 py-4">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} sur {totalPages}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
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
                      className="w-8 h-8 p-0"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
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
