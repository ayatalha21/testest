import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TerrainBlockForm from "./TerrainBlockForm";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Edit2, Ban, Power } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface SportCategory {
  _id: string;
  code: string;
  label: string;
}

interface Terrain {
  _id: string;
  terrainId: string;
  internalName: string;
  categoryId: SportCategory;
  status: "ACTIVE" | "INACTIVE";
  activeBlock?: {
    _id: string;
    blockType: string;
    startDatetime: string;
    endDatetime: string;
    reason: string;
  };
  futureBlocks?: {
    _id: string;
    blockType: string;
    startDatetime: string;
    endDatetime: string;
    reason: string;
  }[];
}

interface TerrainStatusHistory {
  _id: string;
  terrainId: { _id: string; terrainId: string; internalName: string };
  actionType: string;
  comment: string;
  performedBy: string;
  createdAt: string;
}

export default function AdminTerrains() {
  const [terrains, setTerrains] = useState<Terrain[]>([]);
  const [categories, setCategories] = useState<SportCategory[]>([]);
  const [history, setHistory] = useState<TerrainStatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters for Terrains
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  
  // Filters for History
  const [historySearch, setHistorySearch] = useState("");
  const [historyActionFilter, setHistoryActionFilter] = useState("ALL");
  const [statusComment, setStatusComment] = useState("");

  // Block Form State
  const [blockFormOpen, setBlockFormOpen] = useState(false);
  const [selectedTerrain, setSelectedTerrain] = useState<{ id: string, name: string } | null>(null);

  const loadData = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const [terrainsData, catsData, historyData] = await Promise.all([
        fetchWithAuth("/terrains"),
        fetchWithAuth("/sport-categories").catch(() => []),
        fetchWithAuth("/terrains/history/all").catch(() => [])
      ]);
      setTerrains(terrainsData);
      setCategories(catsData);
      setHistory(historyData || []);
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  const handleStatusChange = async (id: string, newStatus: string, comment: string) => {
    try {
      await fetchWithAuth(`/terrains/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus, comment }),
      });
      toast.success("Statut mis à jour avec succès");
      setStatusComment("");
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getStatusBadge = (terrain: Terrain) => {
    if (terrain.status === "INACTIVE") {
      return <Badge variant="destructive" className="uppercase text-[10px] h-5 font-bold">Désactivé</Badge>;
    }
    return <Badge className="bg-green-500/10 text-green-500 border-green-500/20 uppercase text-[10px] h-5 font-bold">Activé</Badge>;
  };

  const getBlockingRecap = (terrain: Terrain) => {
    const blocks = [];
    if (terrain.activeBlock) blocks.push(terrain.activeBlock);
    if (terrain.futureBlocks) blocks.push(...terrain.futureBlocks);

    if (blocks.length === 0) return <span className="text-muted-foreground text-[10px] italic">Aucun</span>;

    return (
      <div className="flex flex-col gap-1">
        {blocks.map((b, i) => {
          const start = new Date(b.startDatetime);
          const end = new Date(b.endDatetime);
          const durationHrs = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60));
          const isCurrentlyActive = new Date(b.startDatetime) <= new Date() && new Date(b.endDatetime) >= new Date();
          
          return (
            <div key={b._id} className={cn("flex flex-col border-l-2 pl-2", isCurrentlyActive ? "border-amber-500 bg-amber-500/5" : "border-muted")}>
              <span className={cn("text-[10px] font-bold", isCurrentlyActive ? "text-amber-500" : "text-foreground")}>
                {isCurrentlyActive ? "En cours : " : "À venir : "} 
                {start.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} ({durationHrs}h)
              </span>
              <span className="text-[9px] text-muted-foreground truncate max-w-[150px]">
                {start.getHours()}h - {end.getHours()}h • {b.reason || b.blockType}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const getCategoryStats = (code: string) => {
    return terrains.filter(t => t.categoryId?.code === code).length;
  };

  const filteredTerrains = terrains.filter(t => {
    const internalName = t.internalName || "";
    const terrainId = t.terrainId || "";
    const _id = t._id || "";
    
    const matchesSearch = internalName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          terrainId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          _id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "ALL" || t.categoryId?._id === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredHistory = history.filter(h => {
    let terrainIdentifier = "";
    if (h.terrainId) {
      if (typeof h.terrainId === 'object') {
        terrainIdentifier = h.terrainId.terrainId || h.terrainId._id || "";
      } else {
        terrainIdentifier = String(h.terrainId);
      }
    }
    
    const matchesSearch = terrainIdentifier.toLowerCase().includes(historySearch.toLowerCase());
    const matchesAction = historyActionFilter === "ALL" || h.actionType === historyActionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Terrains</h1>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
            <span>6v6 : <span className="text-foreground font-bold">{getCategoryStats('FOOT_6V6')} terrains</span></span>
            <span>7v7 : <span className="text-foreground font-bold">{getCategoryStats('FOOT_7V7')} terrains</span></span>
            <span>Padel : <span className="text-foreground font-bold">{getCategoryStats('PADEL')} terrains</span></span>
          </div>
        </div>
        <Button asChild className="bg-green-600 hover:bg-green-700 text-white gap-2 h-10 px-4">
          <Link to="/admin/terrains/new">
            <Plus className="w-4 h-4" /> Nouveau terrain
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="terrains" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="terrains">Liste des Terrains</TabsTrigger>
          <TabsTrigger value="history">Historique des Statuts</TabsTrigger>
        </TabsList>

        <TabsContent value="terrains" className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-lg border border-border/40 shadow-sm">
        <div className="relative w-full sm:max-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher par nom ou ID..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-muted/10 border-border/40 focus:ring-green-500/20"
          />
        </div>
        <div className="w-full sm:max-w-[200px]">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-10 bg-muted/10 border-border/40">
              <SelectValue placeholder="Toutes les catégories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Toutes les catégories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat._id} value={cat._id}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/40 bg-muted/5">
                <TableHead className="w-[80px] font-bold text-muted-foreground pl-6 h-12 uppercase text-[10px]">ID</TableHead>
                <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Nom</TableHead>
                <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Catégorie</TableHead>
                <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Statut</TableHead>
                <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Blocage temporaire</TableHead>
                <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px] text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell colSpan={6} className="h-16 bg-muted/5"></TableCell>
                  </TableRow>
                ))
              ) : filteredTerrains.map((t, index) => (
                <TableRow key={t._id} className="border-b border-border/20 hover:bg-muted/10 transition-colors">
                  <TableCell className="text-[11px] font-bold text-primary font-mono pl-6">{t.terrainId || t._id.slice(-6).toUpperCase()}</TableCell>
                  <TableCell className="font-bold text-sm text-foreground">{t.internalName}</TableCell>
                  <TableCell className="text-xs font-medium">{t.categoryId?.label || 'Inconnu'}</TableCell>
                  <TableCell>{getStatusBadge(t)}</TableCell>
                  <TableCell>{getBlockingRecap(t)}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1 px-2">
                      <Button variant="ghost" size="icon" asChild title="Détails" className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10">
                        <Link to={`/admin/terrains/${t._id}`}>
                          <Eye className="w-4 h-4" />
                        </Link>
                      </Button>
                      
                      <Button variant="ghost" size="icon" asChild title="Modifier" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <Link to={`/admin/terrains/edit/${t._id}`}>
                          <Edit2 className="w-4 h-4" />
                        </Link>
                      </Button>

                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 disabled:opacity-30"
                        onClick={() => {
                          setSelectedTerrain({ id: t._id, name: t.internalName });
                          setBlockFormOpen(true);
                        }}
                        disabled={t.status === "INACTIVE" || !!t.activeBlock}
                        title={t.activeBlock ? "Terrain déjà bloqué" : "Bloquer temporairement"}
                      >
                        <Ban className="w-4 h-4" />
                      </Button>

                      <AlertDialog onOpenChange={(open) => !open && setStatusComment("")}>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-green-500 hover:text-green-600 hover:bg-green-500/10 disabled:opacity-30"
                            disabled={t.status === "ACTIVE"}
                            title="Réactiver le terrain"
                          >
                            <Power className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Réactiver le terrain ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Le terrain sera de nouveau disponible pour les réservations.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <div className="py-4 space-y-2">
                            <Label>Motif / Commentaire (Optionnel)</Label>
                            <Input 
                              placeholder="Raison de la réactivation..." 
                              value={statusComment}
                              onChange={(e) => setStatusComment(e.target.value)}
                            />
                          </div>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction 
                              className="bg-green-600 hover:bg-green-700 text-white" 
                              onClick={() => handleStatusChange(t._id, "ACTIVE", statusComment)}
                            >
                              Confirmer la réactivation
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                      <AlertDialog onOpenChange={(open) => !open && setStatusComment("")}>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10 disabled:opacity-30"
                            disabled={t.status === "INACTIVE"}
                            title="Désactiver le terrain"
                          >
                            <Power className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Désactiver le terrain ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Êtes-vous sûr de vouloir désactiver ce terrain ? Cette action est recommandée en cas de maintenance prolongée. Le terrain ne sera plus disponible.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <div className="py-4 space-y-2">
                            <Label>Motif / Commentaire (Obligatoire)</Label>
                            <Input 
                              placeholder="Raison de la désactivation..." 
                              value={statusComment}
                              onChange={(e) => setStatusComment(e.target.value)}
                            />
                          </div>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction 
                              disabled={!statusComment.trim()}
                              className="bg-destructive hover:bg-destructive/90 text-white" 
                              onClick={() => handleStatusChange(t._id, "INACTIVE", statusComment)}
                            >
                              Confirmer la désactivation
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && filteredTerrains.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                    Aucun terrain trouvé.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="history" className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-lg border border-border/40 shadow-sm">
          <div className="relative w-full sm:max-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher par ID terrain..." 
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              className="pl-9 h-10 bg-muted/10 border-border/40 focus:ring-green-500/20"
            />
          </div>
          <div className="w-full sm:max-w-[200px]">
            <Select value={historyActionFilter} onValueChange={setHistoryActionFilter}>
              <SelectTrigger className="h-10 bg-muted/10 border-border/40">
                <SelectValue placeholder="Toutes les actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Toutes les actions</SelectItem>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="BLOCKED">BLOCKED</SelectItem>
                <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                <SelectItem value="MAINTENANCE">MAINTENANCE</SelectItem>
                <SelectItem value="CREATED">CREATED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card className="bg-[#0a0a0a] border-border/40 shadow-2xl">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/40 bg-muted/5">
                  <TableHead className="w-[120px] font-bold text-muted-foreground pl-6 h-12 uppercase text-[10px]">ID Terrain</TableHead>
                  <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Action</TableHead>
                  <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Date</TableHead>
                  <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px]">Commentaire</TableHead>
                  <TableHead className="font-bold text-muted-foreground h-12 uppercase text-[10px] text-right pr-6">Opérateur</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="animate-pulse">
                      <TableCell colSpan={5} className="h-16 bg-muted/5"></TableCell>
                    </TableRow>
                  ))
                ) : filteredHistory.map((h) => (
                  <TableRow key={h._id} className="border-b border-border/20 hover:bg-muted/10 transition-colors">
                    <TableCell className="text-[11px] font-bold text-primary font-mono pl-6">
                      {h.terrainId ? (h.terrainId.terrainId || h.terrainId._id.slice(-6).toUpperCase()) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] uppercase">{h.actionType}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(h.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                    </TableCell>
                    <TableCell className="text-xs">{h.comment}</TableCell>
                    <TableCell className="text-xs text-right font-medium pr-6">{h.performedBy}</TableCell>
                  </TableRow>
                ))}
                {!loading && filteredHistory.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                      Aucun historique trouvé.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
      </Tabs>

      {selectedTerrain && (
        <TerrainBlockForm
          isOpen={blockFormOpen}
          onClose={() => setBlockFormOpen(false)}
          onSuccess={loadData}
          terrainId={selectedTerrain.id}
          terrainName={selectedTerrain.name}
        />
      )}
    </div>
  );
}
