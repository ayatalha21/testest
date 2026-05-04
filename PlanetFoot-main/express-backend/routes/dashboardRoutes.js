import express from 'express';
import Reservation from '../models/Reservation.js';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import SubscriptionAlert from '../models/SubscriptionAlert.js';
import Terrain from '../models/Terrain.js';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { fr } from 'date-fns/locale';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const firstDayOfMonthStr = startOfMonth(new Date()).toISOString().split('T')[0];
    const lastDayOfMonthStr = endOfMonth(new Date()).toISOString().split('T')[0];

    // 1. Reservations Today
    const todayReservationsAll = await Reservation.find({ date: todayStr }).populate('clientId', 'fullName');
    const resTodayTotal = todayReservationsAll.length;
    const resTodayConfirmed = todayReservationsAll.filter(r => r.status === 'Confirmée' || r.status === 'Consommée').length;
    const resTodayPending = todayReservationsAll.filter(r => r.status === 'En attente').length;

    // 2. Clients
    const allClients = await User.find({ role: 'client' });
    const clientsTotal = allClients.length;
    const newClientsThisMonth = allClients.filter(c => {
      const createdStr = new Date(c.createdAt).toISOString().split('T')[0];
      return createdStr >= firstDayOfMonthStr && createdStr <= lastDayOfMonthStr;
    }).length;

    // 3. Subscriptions
    const allSubs = await Subscription.find();
    const subsActive = allSubs.filter(s => s.status === 'ACTIVE').length;
    const subsClosed = allSubs.filter(s => s.status === 'CLOSED').length;
    const subsExpired = allSubs.filter(s => s.status === 'EXPIRED').length;

    // 4. Revenue (This Month)
    const monthReservations = await Reservation.find({
      date: { $gte: firstDayOfMonthStr, $lte: lastDayOfMonthStr },
      status: { $in: ['Confirmée', 'Consommée'] }
    });
    const revenueThisMonth = monthReservations.reduce((sum, r) => sum + (r.price || 0), 0);
    const paidReservationsCount = monthReservations.length;

    // 5. Chart Data (Last 7 Days)
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const dStr = format(d, 'yyyy-MM-dd');
      
      const dayRes = await Reservation.countDocuments({ date: dStr });
      const startOfDay = new Date(d);
      startOfDay.setUTCHours(0,0,0,0);
      const endOfDay = new Date(d);
      endOfDay.setUTCHours(23,59,59,999);
      const dayClients = await User.countDocuments({
        role: 'client',
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      });

      chartData.push({
        name: format(d, 'EEE dd', { locale: fr }),
        Reservations: dayRes,
        Clients: dayClients
      });
    }

    // 6. Terrains
    const allTerrains = await Terrain.find();
    const terrainsActive = allTerrains.filter(t => t.status === 'ACTIVE').length;
    const terrainsInactive = allTerrains.filter(t => t.status === 'INACTIVE').length;
    const terrainsBlocked = allTerrains.filter(t => t.status === 'BLOCKED').length;

    // 7. Today's Payments
    const todayPaid = todayReservationsAll.filter(r => r.status === 'Confirmée' || r.status === 'Consommée').length;
    const todayUnpaid = todayReservationsAll.filter(r => r.status === 'En attente' || r.status === 'Annulée' || r.status === 'Absence').length;
    const todayRevenue = todayReservationsAll
      .filter(r => r.status === 'Confirmée' || r.status === 'Consommée')
      .reduce((sum, r) => sum + (r.price || 0), 0);

    // 8. Alerts
    const alerts = await SubscriptionAlert.find({ isRead: false })
      .populate({ path: 'subscriptionId', populate: { path: 'clientId' } })
      .sort({ triggeredAt: -1 })
      .limit(5);

    res.json({
      kpis: {
        reservations: {
          total: resTodayTotal,
          confirmed: resTodayConfirmed,
          pending: resTodayPending
        },
        clients: {
          total: clientsTotal,
          newThisMonth: newClientsThisMonth
        },
        subscriptions: {
          active: subsActive,
          closed: subsClosed
        },
        revenue: {
          totalMAD: revenueThisMonth,
          paidCount: paidReservationsCount
        }
      },
      chartData,
      lists: {
        todayReservations: todayReservationsAll.slice(0, 5),
        alerts
      },
      bottomStats: {
        terrains: { active: terrainsActive, inactive: terrainsInactive, blocked: terrainsBlocked },
        payments: { paid: todayPaid, unpaid: todayUnpaid, totalMAD: todayRevenue },
        subscriptionsDetailed: { active: subsActive, suspended: subsExpired, closed: subsClosed }
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
