import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { fetchWithAuth } from "@/lib/api";

interface TerrainBlockFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  terrainId: string;
  terrainName: string;
  blockToEdit?: any;
}

export default function TerrainBlockForm({ 
  isOpen, 
  onClose, 
  onSuccess, 
  terrainId, 
  terrainName,
  blockToEdit 
}: TerrainBlockFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    blockType: "TEMPORARY",
    startDatetime: "",
    endDatetime: "",
    reason: "",
  });
  
  // Conflict Resolution State
  const [showConflicts, setShowConflicts] = useState(false);
  const [conflictData, setConflictData] = useState<{
    conflicts: any[],
    nextAvailable: string | null
  } | null>(null);

  const toLocalISOString = (date: Date) => {
    const tzOffset = date.getTimezoneOffset() * 60000; // offset in milliseconds
    const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16);
    return localISOTime;
  };

  useEffect(() => {
    if (blockToEdit) {
      setFormData({
        blockType: blockToEdit.blockType,
        startDatetime: toLocalISOString(new Date(blockToEdit.startDatetime)),
        endDatetime: toLocalISOString(new Date(blockToEdit.endDatetime)),
        reason: blockToEdit.reason || "",
      });
    } else {
      // Default to now and +1 hour
      const now = new Date();
      const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
      setFormData({
        blockType: "MAINTENANCE",
        startDatetime: toLocalISOString(now),
        endDatetime: toLocalISOString(inOneHour),
        reason: "",
      });
    }
  }, [blockToEdit, isOpen]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (new Date(formData.startDatetime) >= new Date(formData.endDatetime)) {
      toast.error("La date de fin doit être après la date de début");
      return;
    }

    try {
      setLoading(true);
      
      // 1. Check for conflicts first
      const checkRes = await fetchWithAuth("/terrains/blocks/check-conflicts", {
        method: "POST",
        body: JSON.stringify({
          fieldId: terrainId,
          startDatetime: formData.startDatetime,
          endDatetime: formData.endDatetime
        })
      });

      if (checkRes.conflicts && checkRes.conflicts.length > 0) {
        setConflictData(checkRes);
        setShowConflicts(true);
        setLoading(false);
        return;
      }

      // 2. If no conflicts, proceed with simple create
      const url = blockToEdit 
        ? `/terrains/blocks/${blockToEdit._id}` 
        : `/terrains/blocks`;
      
      const method = blockToEdit ? "PUT" : "POST";
      
      await fetchWithAuth(url, {
        method,
        body: JSON.stringify({
          ...formData,
          fieldId: terrainId,
          createdByAdminId: "65f1a2b3c4d5e6f7a8b9c0d1"
        }),
      });

      toast.success(blockToEdit ? "Blocage mis à jour" : "Terrain bloqué avec succès");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (strategy: 'REASSIGN' | 'CANCEL_ALL') => {
    if (!conflictData) return;
    
    try {
      setLoading(true);
      const resolutions = conflictData.conflicts.map(c => ({
        reservationId: c._id,
        type: strategy === 'CANCEL_ALL' ? 'CANCEL' : (c.canReassign ? 'REASSIGN' : 'CANCEL'),
        targetTerrainId: strategy === 'REASSIGN' && c.canReassign ? c.availableTerrains[0]._id : undefined
      }));

      await fetchWithAuth("/terrains/blocks/resolve", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          fieldId: terrainId,
          resolutions,
          createdByAdminId: "65f1a2b3c4d5e6f7a8b9c0d1"
        })
      });

      toast.success("Conflits résolus et terrain bloqué !");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const exportConflictsToCSV = () => {
    if (!conflictData) return;
    const headers = ["Client", "Telephone", "Date", "Creneau", "Status"];
    const rows = conflictData.conflicts.map(c => [
      c.clientId?.fullName || "Inconnu",
      c.clientId?.phone || "N/A",
      c.date,
      c.time,
      c.status
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `conflits_blocage_${terrainName}_${formData.startDatetime.slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const postponeToNextAvailable = async () => {
    if (!conflictData?.nextAvailable) return;
    
    try {
      setLoading(true);
      const newStart = new Date(conflictData.nextAvailable);
      const originalEnd = new Date(formData.endDatetime);
      
      // If the original end is still after the new start, we keep it. 
      // Otherwise, we shift it to maintain the original duration.
      let newEnd = originalEnd;
      if (originalEnd <= newStart) {
        const duration = new Date(formData.endDatetime).getTime() - new Date(formData.startDatetime).getTime();
        newEnd = new Date(newStart.getTime() + duration);
      }

      await fetchWithAuth("/terrains/blocks", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          startDatetime: toLocalISOString(newStart),
          endDatetime: toLocalISOString(newEnd),
          fieldId: terrainId,
          createdByAdminId: "65f1a2b3c4d5e6f7a8b9c0d1"
        })
      });

      toast.success(`Terrain bloqué : de ${newStart.getHours()}h${newStart.getMinutes().toString().padStart(2, '0')} à ${newEnd.getHours()}h${newEnd.getMinutes().toString().padStart(2, '0')}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        setShowConflicts(false);
        setConflictData(null);
      }
      onClose();
    }}>
      <DialogContent className={cn("bg-[#0a0a0a] border-border/40 text-foreground transition-all duration-300", showConflicts ? "sm:max-w-[700px]" : "sm:max-w-[425px]")}>
        <DialogHeader>
          <DialogTitle>
            {showConflicts ? "⚠️ Conflits détectés" : (blockToEdit ? "Modifier le blocage" : "Bloquer le terrain")}
          </DialogTitle>
          <DialogDescription>
            {showConflicts 
              ? `Il y a ${conflictData?.conflicts.length} réservation(s) sur cette période.` 
              : `Terrain : ${terrainName}`}
          </DialogDescription>
        </DialogHeader>

        {showConflicts ? (
          <div className="space-y-6 py-4">
            <div className="space-y-4">
              {/* Group A: Moveable */}
              {conflictData?.conflicts.some(c => c.canReassign) && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-green-500 text-xs font-bold uppercase">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    Réaffectations possibles ({conflictData.conflicts.filter(c => c.canReassign).length})
                  </div>
                  <div className="max-h-[150px] overflow-y-auto border border-green-500/20 rounded-lg bg-green-500/5">
                    <table className="w-full text-[11px]">
                      <tbody>
                        {conflictData.conflicts.filter(c => c.canReassign).map((c: any) => (
                          <tr key={c._id} className="border-b border-green-500/10 last:border-0">
                            <td className="p-2 font-medium">{c.clientId?.fullName}</td>
                            <td className="p-2 text-muted-foreground">{c.time}</td>
                            <td className="p-2 text-right font-bold text-green-500">Vers {c.availableTerrains[0].name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Group B: Must Cancel */}
              {conflictData?.conflicts.some(c => !c.canReassign) && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-destructive text-xs font-bold uppercase">
                    <div className="w-2 h-2 rounded-full bg-destructive" />
                    Annulations requises ({conflictData.conflicts.filter(c => !c.canReassign).length})
                  </div>
                  <div className="max-h-[150px] overflow-y-auto border border-destructive/20 rounded-lg bg-destructive/5">
                    <table className="w-full text-[11px]">
                      <tbody>
                        {conflictData.conflicts.filter(c => !c.canReassign).map((c: any) => (
                          <tr key={c._id} className="border-b border-destructive/10 last:border-0">
                            <td className="p-2 font-medium">{c.clientId?.fullName}</td>
                            <td className="p-2 text-muted-foreground">{c.time}</td>
                            <td className="p-2 text-right text-destructive italic font-medium">Pas de solution</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 bg-muted/5 p-4 rounded-lg border border-border/40">
              <div className="text-center space-y-1 mb-2">
                <div className="text-sm font-bold">Appliquer la résolution ?</div>
                <div className="text-[11px] text-muted-foreground">
                  {conflictData?.conflicts.filter(c => c.canReassign).length} client(s) seront déplacés et {conflictData?.conflicts.filter(c => !c.canReassign).length} seront annulés.
                </div>
              </div>
              
              <Button 
                onClick={() => handleResolve('REASSIGN')} 
                className="bg-green-600 hover:bg-green-700 text-white w-full h-11"
                disabled={loading}
              >
                {loading ? "Traitement..." : "Confirmer la résolution & Bloquer"}
              </Button>
              
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={exportConflictsToCSV} className="text-xs h-9">
                   Exporter (CSV)
                </Button>
                {conflictData?.nextAvailable && (
                  <Button 
                    variant="outline" 
                    onClick={postponeToNextAvailable} 
                    disabled={loading}
                    className="text-xs h-9 text-amber-500 border-amber-500/20 hover:bg-amber-500/10"
                  >
                    Décaler au {new Date(conflictData.nextAvailable).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à {new Date(conflictData.nextAvailable).getHours()}h{new Date(conflictData.nextAvailable).getMinutes().toString().padStart(2, '0')}
                  </Button>
                )}
              </div>
            </div>

            <Button variant="ghost" onClick={() => setShowConflicts(false)} className="w-full text-muted-foreground text-xs h-8">
              Retour au formulaire
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="blockType">Type de blocage</Label>
              <Select 
                value={formData.blockType} 
                onValueChange={(val) => setFormData({ ...formData, blockType: val })}
              >
                <SelectTrigger className="bg-muted/10 border-border/40">
                  <SelectValue placeholder="Choisir un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="EVENT">Événement</SelectItem>
                  <SelectItem value="PRIVATE_USE">Usage privé</SelectItem>
                  <SelectItem value="TEMPORARY">Temporaire</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDatetime">Début</Label>
                <Input
                  id="startDatetime"
                  type="datetime-local"
                  value={formData.startDatetime}
                  onChange={(e) => setFormData({ ...formData, startDatetime: e.target.value })}
                  className="bg-muted/10 border-border/40"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDatetime">Fin</Label>
                <Input
                  id="endDatetime"
                  type="datetime-local"
                  value={formData.endDatetime}
                  onChange={(e) => setFormData({ ...formData, endDatetime: e.target.value })}
                  className="bg-muted/10 border-border/40"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Raison / Commentaire (Optionnel)</Label>
              <Input
                id="reason"
                placeholder="Ex: Réparation projecteur, Tournoi Coca-Cola..."
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="bg-muted/10 border-border/40"
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Annuler
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700 text-white" disabled={loading}>
                {loading ? "Vérification..." : blockToEdit ? "Mettre à jour" : "Confirmer le blocage"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
