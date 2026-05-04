import express from 'express';
import Subscription from '../models/Subscription.js';
import SubscriptionAlert from '../models/SubscriptionAlert.js';

const router = express.Router();

// Helper
const timeToMins = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// @route   GET /api/admin/subscriptions
router.get('/', async (req, res) => {
  try {
    const { status, clientId, categoryId } = req.query; // categoryId non géré en V1 simple si pas populate fieldId
    let query = {};
    if (status) query.status = status;
    if (clientId) query.clientId = clientId;

    const subscriptions = await Subscription.find(query)
      .populate('clientId', 'fullName email')
      .populate('fieldId', 'internalName categoryId status')
      .sort({ createdAt: -1 });

    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/admin/subscriptions/alerts
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await SubscriptionAlert.find({ isRead: false })
      .populate({
        path: 'subscriptionId',
        populate: { path: 'clientId', select: 'fullName' }
      })
      .sort({ triggeredAt: -1 });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/admin/subscriptions/alerts/:id/read
router.put('/alerts/:id/read', async (req, res) => {
  try {
    await SubscriptionAlert.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/admin/subscriptions/:id
router.get('/:id', async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id)
      .populate('clientId', 'fullName email phone')
      .populate('fieldId');
    if (!sub) return res.status(404).json({ message: 'Abonnement non trouvé' });
    res.json(sub);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/admin/subscriptions
router.post('/', async (req, res) => {
  try {
    const { clientId, fieldId, subscriptionType, weekday, startTime, startDate, endDate, sessionLimit, priceTotal, adminId } = req.body;

    // Calcul auto de endTime (+1h)
    const [h, m] = startTime.split(':').map(Number);
    const endH = h + 1;
    if (endH >= 24) return res.status(400).json({ message: "L'heure de fin ne peut pas dépasser 23:59" });
    const endTime = `${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

    if (startDate >= endDate) return res.status(400).json({ message: "La date de début doit être avant la date de fin" });

    // Validation terrain non occupé (abonnement chevauchant)
    const subStartMins = timeToMins(startTime);
    const subEndMins = timeToMins(endTime);

    // Un autre abonnement ACTIVE sur le même terrain, même jour
    const existingSubs = await Subscription.find({
      fieldId,
      weekday,
      status: 'ACTIVE',
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    });

    for (const ex of existingSubs) {
      const exStart = timeToMins(ex.startTime);
      const exEnd = timeToMins(ex.endTime);
      // Slot overlap logic: slotStart < endTime && slotEnd > startTime
      if (subStartMins < exEnd && subEndMins > exStart) {
        return res.status(400).json({ message: "Le terrain est déjà bloqué par un autre abonnement actif sur ce créneau." });
      }
    }

    const sub = await Subscription.create({
      clientId, fieldId, subscriptionType, weekday,
      startTime, endTime, startDate, endDate,
      sessionLimit: sessionLimit || null,
      priceTotal,
      createdByAdminId: adminId || 'Admin'
    });

    res.status(201).json(sub);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/admin/subscriptions/:id
router.put('/:id', async (req, res) => {
  try {
    const { startDate, endDate, sessionLimit, priceTotal } = req.body;
    
    // Interdiction explicite de certains champs
    const forbidden = ['fieldId', 'clientId', 'weekday', 'startTime', 'endTime', 'subscriptionType', 'status'];
    for (const key of Object.keys(req.body)) {
      if (forbidden.includes(key)) {
        return res.status(400).json({ message: `Le champ ${key} ne peut pas être modifié.` });
      }
    }

    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: 'Abonnement introuvable' });
    if (sub.status !== 'ACTIVE') return res.status(400).json({ message: "Seul un abonnement ACTIVE peut être modifié." });

    if (startDate) sub.startDate = startDate;
    if (endDate) sub.endDate = endDate;
    if (priceTotal !== undefined) sub.priceTotal = priceTotal;
    if (sessionLimit !== undefined) {
      sub.sessionLimit = sessionLimit;
      // Verification immediate
      if (sub.sessionLimit !== null && sub.sessionsUsed >= sub.sessionLimit) {
        sub.status = 'EXPIRED';
        await SubscriptionAlert.create({
          subscriptionId: sub._id,
          alertType: 'LIMIT_REACHED'
        });
      }
    }

    if (sub.startDate >= sub.endDate) return res.status(400).json({ message: "Date invalide" });

    await sub.save();
    res.json(sub);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/admin/subscriptions/:id/close
router.post('/:id/close', async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: 'Abonnement introuvable' });
    if (sub.status !== 'ACTIVE') return res.status(400).json({ message: 'Abonnement déjà clôturé ou expiré' });

    sub.status = 'CLOSED';
    await sub.save();
    res.json({ success: true, message: 'Abonnement clôturé manuellement. Terrain libéré.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/admin/subscriptions/:id/mark-session
router.post('/:id/mark-session', async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: 'Abonnement introuvable' });
    if (sub.status !== 'ACTIVE') return res.status(400).json({ message: 'Abonnement non actif' });

    sub.sessionsUsed += 1;
    
    // Check limit
    if (sub.sessionLimit !== null && sub.sessionsUsed >= sub.sessionLimit) {
      sub.status = 'EXPIRED';
      await SubscriptionAlert.create({
        subscriptionId: sub._id,
        alertType: 'LIMIT_REACHED'
      });
    }

    await sub.save();
    res.json({ success: true, sessionsUsed: sub.sessionsUsed, status: sub.status });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
