import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";
import { ArrowLeft, ArrowRight, Edit2, ShieldAlert, CheckCircle, Clock, Trash2, Calendar, History } from "lucide-react";
import TerrainBlockForm from "./TerrainBlockForm";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  createdAt: string;
  updatedAt: string;
}

interface TerrainStatusHistory {
  _id: string;
  actionType: string;
  comment: string;
  performedBy: string;
  createdAt: string;
}

export default function TerrainDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [terrain, setTerrain] = useState<Terrain | null>(null);
  const [history, setHistory] = useState<TerrainStatusHistory[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusComment, setStatusComment] = useState("");
  const [historyActionFilter, setHistoryActionFilter] = useState("ALL");
  
  // Block Form State
  const [blockFormOpen, setBlockFormOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<any>(null);

  const loadTerrain = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const [terrainData, historyData, blocksData] = await Promise.all([
        fetchWithAuth(`/terrains/${id}`),
        fetchWithAuth(`/terrains/${id}/status-history`),
        fetchWithAuth(`/terrains/${id}/blocks`)
      ]);
      setTerrain(terrainData);
      setHistory(historyData);
      setBlocks(blocksData);
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
      if (isInitial) navigate("/admin/terrains");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTerrain(true);
  }, [id]);

  const handleStatusChange = async (newStatus: string, comment: string) => {
    try {
      await fetchWithAuth(`/terrains/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus, comment }),
      });
      toast.success("Statut mis à jour avec succès");
      setStatusComment("");
      loadTerrain();
    } catch (err: any) {
      if (err.message.includes("réservation")) {
        toast.error(err.message, { duration: 5000 });
      } else {
        toast.error(err.message);
      }
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    try {
      await fetchWithAuth(`/terrains/blocks/${blockId}`, { method: "DELETE" });
      toast.success("Blocage supprimé");
      loadTerrain();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const filteredHistory = history.filter(h => {
    return historyActionFilter === "ALL" || h.actionType === historyActionFilter;
  });

  if (loading && !terrain) return <div className="flex justify-center p-12 text-primary font-medium italic animate-pulse">Chargement des données...</div>;
  if (!terrain) return <div className="p-12 text-center text-destructive">Terrain introuvable.</div>;

  const getStatusBadge = (terrain: Terrain) => {
    if (terrain.status === "INACTIVE") {
      return <Badge variant="destructive" className="uppercase font-bold">Désactivé</Badge>;
    }

    if (terrain.activeBlock) {
      const endDate = new Date(terrain.activeBlock.endDatetime).toLocaleString('fr-FR', { 
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' 
      });
      return (
        <div className="flex flex-col gap-1">
          <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 uppercase font-bold">
            Bloqué
          </Badge>
          <span className="text-[10px] text-amber-500/80 font-medium italic">
            Jusqu'au {endDate}
          </span>
        </div>
      );
    }

    return <Badge className="bg-green-500/10 text-green-500 border-green-500/20 uppercase font-bold">Actif</Badge>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link to="/admin/terrains"><ArrowLeft className="w-4 h-4"/></Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Détails du Terrain</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="gap-2">
            <Link to={`/admin/terrains/edit/${terrain._id}`}>
              <Edit2 className="w-4 h-4" /> Modifier
            </Link>
          </Button>

          {terrain.status === "ACTIVE" && (
            <Button 
              variant="outline" 
              className="gap-2 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 border-amber-500/20"
              disabled={!!terrain.activeBlock}
              onClick={() => {
                setSelectedBlock(null);
                setBlockFormOpen(true);
              }}
              title={terrain.activeBlock ? "Ce terrain est déjà bloqué" : ""}
            >
              <ShieldAlert className="w-4 h-4" /> 
              {terrain.activeBlock ? "Déjà bloqué" : "Bloquer temporairement"}
            </Button>
          )}

          {terrain.status === "ACTIVE" && (
            <AlertDialog onOpenChange={(open) => !open && setStatusComment("")}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="gap-2">
                  Désactiver
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Désactiver ce terrain ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    La désactivation rendra ce terrain totalement inactif dans le système. Action refusée si des réservations futures existent.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4 space-y-2">
                  <Label>Motif / Commentaire (Optionnel)</Label>
                  <Input 
                    placeholder="Raison de la désactivation..." 
                    value={statusComment}
                    onChange={(e) => setStatusComment(e.target.value)}
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction 
                    className="bg-destructive hover:bg-destructive/90 text-white" 
                    onClick={() => handleStatusChange("INACTIVE", statusComment)}
                  >
                    Confirmer la désactivation
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {terrain.status === "INACTIVE" && (
            <AlertDialog onOpenChange={(open) => !open && setStatusComment("")}>
              <AlertDialogTrigger asChild>
                <Button className="gap-2 bg-green-600 hover:bg-green-700 text-white">
                  <CheckCircle className="w-4 h-4" /> Réactiver
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Réactiver ce terrain ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    L'activation rendra ce terrain disponible pour de nouvelles réservations.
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
                  <AlertDialogAction className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleStatusChange("ACTIVE", statusComment)}>
                    Confirmer la réactivation
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-primary/20 bg-[#0a0a0a] shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Informations Générales</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-1 pb-3 border-b border-muted/20">
              <span className="text-xs uppercase font-bold text-muted-foreground">ID du Terrain</span>
              <span className="font-mono text-sm font-bold text-primary">{terrain.terrainId || terrain._id.slice(-6).toUpperCase()}</span>
            </div>
            <div className="flex flex-col gap-1 pb-3 border-b border-muted/20">
              <span className="text-xs uppercase font-bold text-muted-foreground">Nom Interne</span>
              <span className="font-bold text-lg">{terrain.internalName || 'Nom inconnu'}</span>
            </div>
            <div className="flex flex-col gap-1 pb-3 border-b border-muted/20">
              <span className="text-xs uppercase font-bold text-muted-foreground">Catégorie de Sport</span>
              <span className="font-semibold">{terrain.categoryId?.label || 'Inconnue'} ({terrain.categoryId?.code})</span>
            </div>
            <div className="flex flex-col gap-1 pb-3">
              <span className="text-xs uppercase font-bold text-muted-foreground">Statut Actuel</span>
              <div className="mt-1">{getStatusBadge(terrain)}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-[#0a0a0a] shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xl">Blocages Temporaires</CardTitle>
            <Calendar className="w-5 h-5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[300px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/10 sticky top-0">
                  <tr>
                    <th className="p-3 font-medium text-muted-foreground">Période</th>
                    <th className="p-3 font-medium text-muted-foreground">Type</th>
                    <th className="p-3 font-medium text-muted-foreground text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {blocks.map(b => (
                    <tr key={b._id} className="hover:bg-muted/5">
                      <td className="p-3 text-[11px]">
                        <div className="flex flex-col gap-0.5">
                          <div className="font-bold text-primary flex items-center gap-1.5">
                            <span className="text-[9px] uppercase text-muted-foreground font-medium w-6">Début</span>
                            {new Date(b.startDatetime).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-muted-foreground flex items-center gap-1.5 font-medium">
                            <span className="text-[9px] uppercase text-muted-foreground font-medium w-6">Fin</span>
                            {new Date(b.endDatetime).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">{b.blockType}</Badge>
                      </td>
                      <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7"
                              onClick={() => {
                                setSelectedBlock(b);
                                setBlockFormOpen(true);
                              }}
                            >
                              <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                            </Button>
                            
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-7 w-7"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Supprimer ce blocage ?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Le terrain redeviendra disponible sur cette période si aucun autre blocage n'est présent.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction 
                                    className="bg-destructive hover:bg-destructive/90 text-white"
                                    onClick={() => handleDeleteBlock(b._id)}
                                  >
                                    Supprimer
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                      </td>
                    </tr>
                  ))}
                  {blocks.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-muted-foreground italic">Aucun blocage programmé.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border-primary/20 bg-[#0a0a0a] shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xl">Historique des Statuts</CardTitle>
            <div className="flex items-center gap-2">
              <Select value={historyActionFilter} onValueChange={setHistoryActionFilter}>
                <SelectTrigger className="h-8 w-[150px] text-xs">
                  <SelectValue placeholder="Filtrer par action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toutes les actions</SelectItem>
                  <SelectItem value="ACTIVE">Activations</SelectItem>
                  <SelectItem value="INACTIVE">Désactivations</SelectItem>
                  <SelectItem value="BLOCK_CREATED">Blocages</SelectItem>
                  <SelectItem value="BLOCK_DELETED">Déblocages</SelectItem>
                </SelectContent>
              </Select>
              <History className="w-5 h-5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[300px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/10 sticky top-0">
                  <tr>
                    <th className="p-3 font-medium text-muted-foreground">Action</th>
                    <th className="p-3 font-medium text-muted-foreground">Date</th>
                    <th className="p-3 font-medium text-muted-foreground">Commentaire</th>
                    <th className="p-3 font-medium text-muted-foreground text-right">Opérateur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredHistory.map(h => (
                    <tr key={h._id} className="hover:bg-muted/5">
                      <td className="p-3">
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] uppercase ${
                            h.actionType.startsWith('BLOCK') ? 'border-amber-500/50 text-amber-500' : 
                            h.actionType === 'ACTIVE' ? 'border-green-500/50 text-green-500' : 
                            h.actionType === 'INACTIVE' ? 'border-destructive/50 text-destructive' : ''
                          }`}
                        >
                          {h.actionType.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(h.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="p-3 text-xs">{h.comment}</td>
                      <td className="p-3 text-xs text-right font-medium">{h.performedBy}</td>
                    </tr>
                  ))}
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-muted-foreground italic">Aucun historique trouvé.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {terrain && (
        <TerrainBlockForm
          isOpen={blockFormOpen}
          onClose={() => setBlockFormOpen(false)}
          onSuccess={loadTerrain}
          terrainId={terrain._id}
          terrainName={terrain.internalName}
          blockToEdit={selectedBlock}
        />
      )}
    </div>
  );
}
