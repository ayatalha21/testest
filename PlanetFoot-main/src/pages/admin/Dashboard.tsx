import { useState, useEffect } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "react-router-dom";
import { fetchWithAuth } from "@/lib/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import { ArrowRight } from "lucide-react";

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth("/admin/dashboard");
      setData(res);
    } catch (err) {
      console.error("Erreur de chargement du dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading && !data) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Chargement du dashboard...</div>;
  }

  const { kpis, chartData, lists, bottomStats } = data;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-foreground pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border/20 gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={loadData} 
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/50 hover:bg-muted text-xs font-bold rounded-md transition-colors disabled:opacity-50"
          >
            {loading ? "Actualisation..." : "Rafraîchir"}
          </button>
          <span className="text-sm text-muted-foreground font-medium">
            {format(new Date(), "dd/MM/yyyy", { locale: fr })}
          </span>
          <span className="px-4 py-1 bg-[#1a4a38] text-[#4ade80] border border-[#22c55e]/30 text-xs font-bold rounded-full shadow-sm">
            Admin
          </span>
        </div>
      </div>

      {/* 4 Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Réservations */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-5 shadow-sm transition-all hover:bg-[#151515]">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Réservations aujourd'hui</span>
            <span className="px-2 py-0.5 bg-[#1a4a38] text-[#4ade80] border border-[#22c55e]/30 text-[10px] font-bold rounded-full">
              {kpis.reservations.confirmed} confirmées
            </span>
          </div>
          <div className="text-4xl font-black mb-1 text-white">{kpis.reservations.total}</div>
          <div className="text-xs text-muted-foreground/60 font-medium">
            {kpis.reservations.pending} en attente
          </div>
        </div>

        {/* Clients */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-5 shadow-sm transition-all hover:bg-[#151515]">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Clients actifs</span>
          </div>
          <div className="text-4xl font-black mb-1 text-white">{kpis.clients.total}</div>
          <div className="text-xs text-muted-foreground/60 font-medium">
            +{kpis.clients.newThisMonth} ce mois
          </div>
        </div>

        {/* Abonnements */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-5 shadow-sm transition-all hover:bg-[#151515]">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Abonnements actifs</span>
          </div>
          <div className="text-4xl font-black mb-1 text-white">{kpis.subscriptions.active}</div>
          <div className="text-xs text-muted-foreground/60 font-medium">
            {kpis.subscriptions.closed} clôturés
          </div>
        </div>

        {/* Chiffre d'affaires */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-5 shadow-sm transition-all hover:bg-[#151515]">
          <div className="flex justify-between items-start mb-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Chiffre d'affaires</span>
            <span className="px-2 py-0.5 bg-[#1a4a38] text-[#4ade80] border border-[#22c55e]/30 text-[10px] font-bold rounded-full">
              ce mois
            </span>
          </div>
          <div className="text-4xl font-black mb-1 text-white">{kpis.revenue.totalMAD.toLocaleString('fr-FR')} MAD</div>
          <div className="text-xs text-muted-foreground/60 font-medium">
            {kpis.revenue.paidCount} payées
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-white mb-6">Fréquentation — 7 derniers jours</h3>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#666', fontSize: 11, fontWeight: 500 }}
                dy={15}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#666', fontSize: 11, fontWeight: 500 }} 
                dx={-10}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.5)' }}
                itemStyle={{ fontWeight: 'bold' }}
                cursor={{ stroke: '#333', strokeWidth: 1 }}
              />
              <Legend 
                verticalAlign="top" 
                height={36} 
                iconType="circle" 
                iconSize={8}
                wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', top: -35, right: 0, textAlign: 'right', color: '#a1a1aa' }}
              />
              <Line 
                type="monotone" 
                dataKey="Reservations" 
                name="Réservations" 
                stroke="#10b981" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }} 
                activeDot={{ r: 6, stroke: '#047857', strokeWidth: 2 }} 
              />
              <Line 
                type="monotone" 
                dataKey="Clients" 
                name="Clients" 
                stroke="#3b82f6" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }} 
                activeDot={{ r: 6, stroke: '#1d4ed8', strokeWidth: 2 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Middle Grid (2 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Réservations du jour */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[180px]">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-bold text-white">Réservations du jour</h3>
            <Link to="/admin/reservations" className="text-[11px] font-bold text-[#10b981] hover:text-[#34d399] transition-colors flex items-center gap-1">
              Voir tout <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="flex-1 flex flex-col justify-center">
            {lists.todayReservations.length === 0 ? (
              <div className="text-center text-[12px] text-muted-foreground/40 font-medium italic">
                Aucune réservation aujourd'hui
              </div>
            ) : (
              <div className="space-y-4">
                {lists.todayReservations.map((res: any) => (
                  <div key={res._id} className="flex justify-between items-center text-xs group">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${res.status === 'Confirmée' || res.status === 'Consommée' ? 'bg-[#10b981]' : res.status === 'En attente' ? 'bg-amber-500' : 'bg-red-500'}`} />
                      <span className="font-bold text-white group-hover:text-[#10b981] transition-colors">{res.clientId?.fullName}</span>
                      <span className="text-muted-foreground/60 text-[10px] uppercase tracking-wider">{res.terrain}</span>
                    </div>
                    <div className="font-bold text-muted-foreground/80 bg-muted/20 px-2 py-1 rounded">{res.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Alertes Opérationnelles */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[180px]">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-white">Alertes opérationnelles</h3>
          </div>
          <div className="flex-1 flex flex-col justify-center">
            {lists.alerts.length === 0 ? (
              <div className="text-center text-[12px] text-muted-foreground/40 font-medium italic">
                Aucune alerte
              </div>
            ) : (
              <div className="space-y-4">
                {lists.alerts.map((alert: any) => (
                  <div key={alert._id} className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      <span className="font-bold text-white">{alert.subscriptionId?.clientId?.fullName}</span>
                      <span className="text-muted-foreground/60 text-[10px] uppercase tracking-wider">Abonnement</span>
                    </div>
                    <span className="text-amber-500 font-bold bg-amber-500/10 px-2 py-1 rounded">
                      {alert.alertType === 'NEAR_END' ? 'Expire à J-7' : 'Limite/Expiration'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid (3 Cols) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Terrains */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-white mb-5">Terrains</h3>
          <div className="space-y-3 text-xs font-medium">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Actifs</span>
              <span className="text-white font-bold">{bottomStats.terrains.active}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Inactifs</span>
              <span className="text-white font-bold">{bottomStats.terrains.inactive}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Bloqués</span>
              <span className="text-white font-bold">{bottomStats.terrains.blocked}</span>
            </div>
          </div>
        </div>

        {/* Paiements du jour */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-white mb-5">Paiements du jour</h3>
          <div className="space-y-3 text-xs font-medium">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Payés</span>
              <span className="text-white font-bold">{bottomStats.payments.paid}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Non payés</span>
              <span className="text-white font-bold">{bottomStats.payments.unpaid}</span>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-border/10">
              <span className="text-muted-foreground">Total</span>
              <span className="text-white font-bold">{bottomStats.payments.totalMAD.toLocaleString('fr-FR')} MAD</span>
            </div>
          </div>
        </div>

        {/* Abonnements */}
        <div className="bg-[#111111] border border-border/20 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-white mb-5">Abonnements</h3>
          <div className="space-y-3 text-xs font-medium">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Actifs</span>
              <span className="text-white font-bold">{bottomStats.subscriptionsDetailed.active}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Suspendus</span>
              <span className="text-white font-bold">{bottomStats.subscriptionsDetailed.suspended}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Clôturés</span>
              <span className="text-white font-bold">{bottomStats.subscriptionsDetailed.closed}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
