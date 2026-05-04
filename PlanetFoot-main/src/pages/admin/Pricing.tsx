import { useEffect, useState, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Edit2,
  Loader2,
  Info,
  History,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PricingData {
  category: {
    _id: string;
    code: string;
    label: string;
    description: string;
  };
  activeRule: {
    _id: string;
    priceAmount: number;
    currency: string;
    updatedAt: string;
  } | null;
}

interface HistoryEntry {
  date: string | null;
  categoryCode: string;
  categoryLabel: string;
  oldPrice: number;
  newPrice: number | null;
  adminName: string;
}

interface HistoryResponse {
  total: number;
  history: HistoryEntry[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const fmt = (dateStr: string | null) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

// ─── Sub-component: History Table (reused in both preview & modal) ─────────────

function HistoryTable({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic text-center py-6">
        Aucune modification enregistrée.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-xs font-medium">Date</TableHead>
          <TableHead className="text-xs font-medium">Catégorie</TableHead>
          <TableHead className="text-xs font-medium">Modification</TableHead>
          <TableHead className="text-xs font-medium">Par</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry, i) => (
          <TableRow key={i} className="text-sm">
            <TableCell className="text-muted-foreground whitespace-nowrap">
              {fmt(entry.date)}
            </TableCell>
            <TableCell>
              <span className="font-medium">{entry.categoryLabel}</span>
              <span className="ml-2 text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {entry.categoryCode}
              </span>
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-1.5 font-mono text-sm">
                <span className="text-red-500 font-semibold">
                  {entry.oldPrice} MAD
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                {entry.newPrice !== null ? (
                  <span className="text-green-600 font-semibold">
                    {entry.newPrice} MAD
                  </span>
                ) : (
                  <span className="text-muted-foreground italic text-xs">
                    inconnu
                  </span>
                )}
              </span>
            </TableCell>
            <TableCell className="text-muted-foreground text-xs">
              {entry.adminName}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function AdminPricing() {
  // ── Pricing state ──────────────────────────────────────────────────────────
  const [data, setData] = useState<PricingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCategory, setEditingCategory] = useState<PricingData | null>(null);
  const [newPrice, setNewPrice] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // ── History preview (last 5) ───────────────────────────────────────────────
  const [historyPreview, setHistoryPreview] = useState<HistoryEntry[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);

  // ── Full history modal ─────────────────────────────────────────────────────
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [modalPage, setModalPage] = useState(0);          // 0-based
  const PAGE_SIZE = 5;
  const [modalEntries, setModalEntries] = useState<HistoryEntry[]>([]);
  const [modalTotal, setModalTotal] = useState(0);
  const [modalLoading, setModalLoading] = useState(false);

  // ── Fetch current tariffs ──────────────────────────────────────────────────
  const fetchData = async () => {
    try {
      const res = await fetch(`${API}/api/pricing/admin`);
      const json = await res.json();
      setData(json);
    } catch {
      toast.error("Erreur lors du chargement des tarifs");
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch history preview (last 5) ────────────────────────────────────────
  const fetchHistoryPreview = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch(`${API}/api/pricing/history?limit=5&offset=0`);
      const json: HistoryResponse = await res.json();
      setHistoryPreview(json.history ?? []);
      setHistoryTotal(json.total ?? 0);
    } catch {
      console.error("Erreur chargement historique tarifs");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // ── Fetch modal page ───────────────────────────────────────────────────────
  const fetchModalPage = useCallback(async (page: number) => {
    setModalLoading(true);
    try {
      const offset = page * PAGE_SIZE;
      const res = await fetch(
        `${API}/api/pricing/history?limit=${PAGE_SIZE}&offset=${offset}`
      );
      const json: HistoryResponse = await res.json();
      setModalEntries(json.history ?? []);
      setModalTotal(json.total ?? 0);
    } catch {
      toast.error("Erreur lors du chargement de l'historique complet");
    } finally {
      setModalLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchHistoryPreview();
  }, [fetchHistoryPreview]);

  // When modal opens, load page 0
  useEffect(() => {
    if (showHistoryModal) {
      setModalPage(0);
      fetchModalPage(0);
    }
  }, [showHistoryModal, fetchModalPage]);

  // When modal page changes
  useEffect(() => {
    if (showHistoryModal) fetchModalPage(modalPage);
  }, [modalPage, showHistoryModal, fetchModalPage]);

  // ── Edit handlers ──────────────────────────────────────────────────────────
  const handleEdit = (categoryData: PricingData) => {
    setEditingCategory(categoryData);
    setNewPrice(categoryData.activeRule?.priceAmount.toString() || "");
    setShowConfirm(false);
  };

  const validateAndConfirm = () => {
    const price = parseFloat(newPrice);
    if (isNaN(price) || price <= 0) {
      toast.error("Veuillez saisir un prix valide supérieur à 0");
      return;
    }
    setShowConfirm(true);
  };

  const handleSubmit = async () => {
    if (!editingCategory) return;
    setIsSubmitting(true);
    try {
      let adminId = "Admin";
      const adminDataStr = localStorage.getItem("adminData");
      if (adminDataStr) {
        try {
          const parsed = JSON.parse(adminDataStr);
          adminId = parsed._id || parsed.fullName || "Admin";
        } catch (e) {}
      }

      const res = await fetch(
        `${API}/api/pricing/${editingCategory.category._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priceAmount: parseFloat(newPrice), adminId }),
        }
      );

      if (res.ok) {
        toast.success("Tarif mis à jour avec succès");
        setEditingCategory(null);
        fetchData();
        fetchHistoryPreview(); // refresh history preview after update
      } else {
        const errData = await res.json();
        toast.error(errData.message || "Erreur lors de la mise à jour");
      }
    } catch {
      toast.error("Erreur de connexion au serveur");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const totalPages = Math.ceil(modalTotal / PAGE_SIZE);

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gestion des Tarifs</h1>
        <p className="text-muted-foreground">
          Configurez les tarifs horaires pour chaque catégorie sportive.
        </p>
      </div>

      {/* ── Current pricing table ── */}
      <div className="bg-background rounded-lg border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Catégorie</TableHead>
              <TableHead>Tarif Actuel (MAD/h)</TableHead>
              <TableHead>Dernière Mise à Jour</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={item.category._id}>
                <TableCell className="font-medium">
                  {item.category.label}
                  <span className="ml-2 text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {item.category.code}
                  </span>
                </TableCell>
                <TableCell>
                  {item.activeRule ? (
                    <span className="text-lg font-semibold">
                      {item.activeRule.priceAmount} MAD
                    </span>
                  ) : (
                    <span className="text-muted-foreground italic">Non défini</span>
                  )}
                </TableCell>
                <TableCell>
                  {item.activeRule
                    ? new Date(item.activeRule.updatedAt).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Dialog
                    open={editingCategory?.category._id === item.category._id}
                    onOpenChange={(open) => !open && setEditingCategory(null)}
                  >
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(item)}
                      >
                        <Edit2 className="h-4 w-4 mr-2" />
                        Modifier
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>
                          Modifier le tarif : {item.category.label}
                        </DialogTitle>
                        <DialogDescription>
                          Saisissez le nouveau tarif horaire. Cette modification
                          s'appliquera uniquement aux nouvelles réservations.
                        </DialogDescription>
                      </DialogHeader>

                      {!showConfirm ? (
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="price" className="text-right">
                              Prix (MAD)
                            </Label>
                            <Input
                              id="price"
                              type="number"
                              step="0.01"
                              value={newPrice}
                              onChange={(e) => setNewPrice(e.target.value)}
                              className="col-span-3"
                              autoFocus
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="py-6 space-y-4">
                          <div className="flex items-start gap-3 p-4 bg-blue-50 text-blue-800 rounded-lg border border-blue-200">
                            <Info className="h-5 w-5 mt-0.5 flex-shrink-0" />
                            <div className="text-sm">
                              <p className="font-semibold mb-1">
                                Confirmation requise
                              </p>
                              <p>
                                Vous êtes sur le point de passer le tarif de{" "}
                                <strong>{item.category.label}</strong> à{" "}
                                <strong>{newPrice} MAD/h</strong>.
                              </p>
                              <p className="mt-2 text-xs opacity-80 italic">
                                Note : Les réservations existantes conservent
                                leur tarif initial.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      <DialogFooter>
                        {!showConfirm ? (
                          <>
                            <Button
                              variant="ghost"
                              onClick={() => setEditingCategory(null)}
                            >
                              Annuler
                            </Button>
                            <Button onClick={validateAndConfirm}>
                              Continuer
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              onClick={() => setShowConfirm(false)}
                              disabled={isSubmitting}
                            >
                              Retour
                            </Button>
                            <Button
                              onClick={handleSubmit}
                              disabled={isSubmitting}
                            >
                              {isSubmitting && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Confirmer la modification
                            </Button>
                          </>
                        )}
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ════════════════════════════════════════════════════════════
          ── Bloc Historique des modifications ──
          ════════════════════════════════════════════════════════════ */}
      <div className="bg-background rounded-lg border shadow-sm overflow-hidden">
        {/* Header du bloc */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-base font-semibold">
              Historique des modifications
            </h2>
            {historyTotal > 0 && (
              <span className="ml-1 text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                {historyTotal} au total
              </span>
            )}
          </div>

          {/* Bouton "Voir tout" — visible seulement si > 5 entrées */}
          {historyTotal > 5 && (
            <Dialog open={showHistoryModal} onOpenChange={setShowHistoryModal}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  Voir tout l'historique
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Historique complet des modifications tarifaires
                  </DialogTitle>
                  <DialogDescription>
                    {modalTotal} modification{modalTotal > 1 ? "s" : ""} au
                    total — page {modalPage + 1} / {totalPages || 1}
                  </DialogDescription>
                </DialogHeader>

                {/* Corps de la modale */}
                <div className="flex-1 overflow-y-auto">
                  {modalLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                  ) : (
                    <HistoryTable entries={modalEntries} />
                  )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="border-t pt-4 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Affichage {modalPage * PAGE_SIZE + 1}–
                      {Math.min((modalPage + 1) * PAGE_SIZE, modalTotal)} sur{" "}
                      {modalTotal}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={modalPage === 0 || modalLoading}
                        onClick={() => setModalPage((p) => p - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Précédent
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={modalPage >= totalPages - 1 || modalLoading}
                        onClick={() => setModalPage((p) => p + 1)}
                      >
                        Suivant
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Contenu : tableau preview (5 dernières entrées) */}
        <div className="px-2">
          {historyLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : (
            <HistoryTable entries={historyPreview} />
          )}
        </div>
      </div>
    </div>
  );
}
