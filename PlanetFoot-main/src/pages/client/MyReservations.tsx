import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Nav } from "@/components/landing/Nav";
import { CtaFooter } from "@/components/landing/CtaFooter";
import { Calendar, Clock, MapPin, XCircle, FileText, Edit2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ModifyReservationModal } from "@/components/client/ModifyReservationModal";

interface Reservation {
  _id: string;
  reservationCode: string;
  terrain: string;
  date: string;
  time: string;
  status: string;
  price: number;
  category: string;
  createdAt?: string;
  canal?: string;
}

export default function MyReservations() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Toutes");
  const [categoryFilter, setCategoryFilter] = useState("Toutes");
  const [clientId, setClientId] = useState<string>("");
  const [isBlacklisted, setIsBlacklisted] = useState(false);
  
  // Modification Modal state
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [reservationToModify, setReservationToModify] = useState<Reservation | null>(null);

  useEffect(() => {
    const userData = localStorage.getItem("userData");
    const token = localStorage.getItem("userToken");
    
    if (!userData || !token) {
      navigate("/login");
      return;
    }

    const parsed = JSON.parse(userData);
    setClientId(parsed._id);

    // Fetch user details to check blacklist
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/clients/${parsed._id}`)
      .then(r => r.json())
      .then(d => {
        if(d.isBlacklisted) setIsBlacklisted(true);
      })
      .catch(console.error);

    fetchReservations(parsed._id, token);
  }, [navigate]);

  const fetchReservations = async (id: string, token: string) => {
    if (!id || id === 'undefined') return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reservations?clientId=${id}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Erreur de chargement");
      const data = await res.json();
      setReservations(data);
    } catch (error) {
      console.error(error);
      toast.error("Impossible de charger vos réservations");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id: string) => {
    console.log("HandleCancel triggered for ID:", id);
    toast.info("Action détectée, traitement en cours...", { duration: 2000 });
    
    const toastId = toast.loading("Annulation en cours sur le serveur...");
    try {
      const token = localStorage.getItem("userToken");
      const userData = JSON.parse(localStorage.getItem("userData") || "{}");
      const currentClientId = clientId || userData._id;
      
      if (!id) {
        toast.error("ID de réservation manquant", { id: toastId });
        return;
      }

      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reservations/client/${id}/cancel`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ clientId: currentClientId })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || "Erreur lors de l'annulation");
      }
      
      toast.success("Réservation annulée avec succès", { id: toastId });
      fetchReservations(currentClientId, token || "");
    } catch (error: any) {
      console.error("Cancel error:", error);
      toast.error(error.message || "Impossible d'annuler la réservation", { id: toastId });
    }
  };

  const handleDownloadReceipt = (res: Reservation) => {
    const receiptContent = `
      <html>
        <head>
          <title>Reçu de Réservation ${res.reservationCode || res._id.slice(-6).toUpperCase()}</title>
          <style>
            body { font-family: monospace; padding: 40px; color: #fff; background: #000; }
            .receipt { border: 1px solid #333; padding: 20px; max-width: 600px; margin: 0 auto; }
            h1 { text-align: center; color: #caff00; text-transform: uppercase; }
            .row { display: flex; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px dashed #333; padding-bottom: 5px; }
            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #888; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <h1>PLANÈTE.FOOT</h1>
            <p style="text-align: center; margin-bottom: 30px;">Reçu de réservation</p>
            <div class="row"><span>Code:</span> <strong>#${res.reservationCode || res._id.slice(-6).toUpperCase()}</strong></div>
            <div class="row"><span>Date:</span> <strong>${format(new Date(res.date), "dd/MM/yyyy")}</strong></div>
            <div class="row"><span>Heure:</span> <strong>${res.time}</strong></div>
            <div class="row"><span>Catégorie:</span> <strong>${res.category}</strong></div>
            <div class="row"><span>Terrain:</span> <strong>${res.terrain}</strong></div>
            <div class="row"><span>Statut:</span> <strong>${res.status}</strong></div>
            <div class="row"><span>Prix:</span> <strong>${res.price} MAD</strong></div>
            <div class="row"><span>Canal:</span> <strong>${res.canal || 'Web'}</strong></div>
            <div class="footer">Édité le ${format(new Date(), "dd/MM/yyyy HH:mm")}</div>
          </div>
          <script>window.print(); setTimeout(() => window.close(), 500);</script>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(receiptContent);
      win.document.close();
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Confirmée": return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">{status}</Badge>;
      case "Consommée": return <Badge className="bg-emerald-900/50 text-emerald-400 border-emerald-500/20">{status}</Badge>;
      case "Annulée": return <Badge className="bg-gray-500/10 text-gray-400 border-gray-500/20">{status}</Badge>;
      case "Absence": return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">{status}</Badge>;
      default: return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">{status}</Badge>;
    }
  };

  const filteredAndSortedReservations = useMemo(() => {
    let filtered = reservations.filter(r => {
      if (statusFilter !== "Toutes") {
        if (statusFilter === "À venir") {
          const isPast = new Date(`${r.date}T${r.time.substring(0, 5)}:00`) < new Date();
          if (isPast || !["Confirmée", "En attente"].includes(r.status)) return false;
        } else if (statusFilter === "Passées") {
          const isPast = new Date(`${r.date}T${r.time.substring(0, 5)}:00`) < new Date();
          if (!isPast && !["Consommée", "Absence"].includes(r.status)) return false;
        } else if (statusFilter === "Annulées" && r.status !== "Annulée") return false;
      }
      if (categoryFilter !== "Toutes" && r.category !== categoryFilter) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time.substring(0, 5)}:00`);
      const dateB = new Date(`${b.date}T${b.time.substring(0, 5)}:00`);
      const isPastA = dateA < new Date();
      const isPastB = dateB < new Date();
      
      // Future first
      if (!isPastA && isPastB) return -1;
      if (isPastA && !isPastB) return 1;
      
      // If both future, sort ascending
      if (!isPastA && !isPastB) return dateA.getTime() - dateB.getTime();
      
      // If both past, sort descending
      return dateB.getTime() - dateA.getTime();
    });
  }, [reservations, statusFilter, categoryFilter]);

  const activeReservationsCount = reservations.filter(r => {
    const isPast = new Date(`${r.date}T${r.time.substring(0, 5)}:00`) < new Date();
    return !isPast && ["Confirmée", "En attente"].includes(r.status);
  }).length;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Nav />
      <main className="flex-1 container py-12 md:py-20">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl uppercase mb-2">Mes <span className="text-primary">réservations</span></h1>
              <p className="text-muted-foreground font-mono-pf">
                Vous avez {activeReservationsCount} réservation{activeReservationsCount > 1 ? 's' : ''} active{activeReservationsCount > 1 ? 's' : ''} à venir.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select 
                className="bg-card border border-border rounded-md px-3 py-2 text-sm font-mono-pf text-foreground focus:border-primary outline-none"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option>Toutes</option>
                <option>À venir</option>
                <option>Passées</option>
                <option>Annulées</option>
              </select>
              <select 
                className="bg-card border border-border rounded-md px-3 py-2 text-sm font-mono-pf text-foreground focus:border-primary outline-none"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option>Toutes</option>
                <option>6v6</option>
                <option>7v7</option>
                <option>Padel</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center p-12 text-primary animate-pulse">Chargement...</div>
          ) : filteredAndSortedReservations.length === 0 ? (
            <div className="text-center p-16 bg-card/30 rounded-2xl border border-border/50 flex flex-col items-center">
              <AlertCircle className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
              <p className="text-xl font-display uppercase mb-6">Aucune réservation trouvée</p>
              {statusFilter !== "Toutes" || categoryFilter !== "Toutes" ? (
                <Button variant="outline" onClick={() => { setStatusFilter("Toutes"); setCategoryFilter("Toutes"); }}>
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Link to="/booking">
                  <Button className="bg-primary text-black font-bold uppercase tracking-wider">
                    Réserver un terrain
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-12">
              {(() => {
                const upcoming = filteredAndSortedReservations.filter(res => {
                  const resDate = new Date(`${res.date}T${res.time.substring(0, 5)}:00`);
                  return resDate >= new Date() && ["Confirmée", "En attente"].includes(res.status);
                });
                
                const past = filteredAndSortedReservations.filter(res => {
                  const resDate = new Date(`${res.date}T${res.time.substring(0, 5)}:00`);
                  return resDate < new Date() || !["Confirmée", "En attente"].includes(res.status);
                });

                const renderCard = (res: Reservation) => {
                  const resDate = new Date(`${res.date}T${res.time.substring(0, 5)}:00`);
                  const isPast = resDate < new Date();
                  const canAction = ["Confirmée", "En attente"].includes(res.status) && !isPast;
                  const isConfirmedPast = res.status === "Confirmée" && isPast;
                  const isInactive = ["Annulée", "Absence"].includes(res.status);

                  return (
                    <div 
                      key={res._id} 
                      className={`relative p-5 rounded-xl border flex flex-col gap-4 transition-all duration-300
                        ${isInactive ? 'bg-background border-border/40 opacity-70 grayscale' : 'bg-card/60 backdrop-blur-sm border-border hover:border-primary/50'}
                      `}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-xs font-mono-pf text-primary mb-1 block">
                            #{res.reservationCode || res._id.slice(-6).toUpperCase()}
                          </span>
                          <h3 className="font-display text-xl uppercase">{res.category}</h3>
                        </div>
                        {getStatusBadge(res.status)}
                      </div>

                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-3 text-sm">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="font-mono-pf">{format(new Date(res.date), "EEEE dd MMM yyyy", { locale: fr })}</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="font-bold">{res.time}</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span>{res.terrain}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-border/50">
                        <span className="font-display text-2xl text-primary">{res.price}<span className="text-sm text-foreground"> MAD</span></span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {canAction && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full text-xs"
                              onClick={() => {
                                if (isBlacklisted) {
                                  toast.error("Votre compte nécessite une régularisation. Contactez-nous.");
                                  return;
                                }
                                setReservationToModify(res);
                                setIsModifyModalOpen(true);
                              }}
                            >
                              <Edit2 className="w-3 h-3 mr-2" /> Modifier
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full text-xs text-destructive border-destructive/20 hover:bg-destructive/10"
                              onClick={() => handleCancel(res._id)}
                            >
                              <XCircle className="w-3 h-3 mr-2" /> Annuler
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="col-span-2 text-xs opacity-70 hover:opacity-100"
                              onClick={() => handleDownloadReceipt(res)}
                            >
                              <FileText className="w-3 h-3 mr-2" /> Reçu
                            </Button>
                          </>
                        )}

                        {(isConfirmedPast || res.status === "Consommée") && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="col-span-2 text-xs"
                            onClick={() => handleDownloadReceipt(res)}
                          >
                            <FileText className="w-3 h-3 mr-2" /> Télécharger le reçu
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                };

                return (
                  <>
                    {upcoming.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="font-display text-2xl uppercase tracking-wide border-b border-border/50 pb-2">À venir</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {upcoming.map(renderCard)}
                        </div>
                      </div>
                    )}
                    
                    {past.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="font-display text-2xl uppercase tracking-wide border-b border-border/50 pb-2">Historique</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-90">
                          {past.map(renderCard)}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </main>
      <CtaFooter />

      {isModifyModalOpen && reservationToModify && (
        <ModifyReservationModal
          isOpen={isModifyModalOpen}
          onClose={() => setIsModifyModalOpen(false)}
          reservation={reservationToModify}
          clientId={clientId}
          onSuccess={() => {
            setIsModifyModalOpen(false);
            fetchReservations(clientId, localStorage.getItem("userToken") || "");
          }}
        />
      )}
    </div>
  );
}
