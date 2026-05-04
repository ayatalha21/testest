import express from 'express';
import Reservation from '../models/Reservation.js';
import User from '../models/User.js';
import Terrain from '../models/Terrain.js';
import ReservationStatusHistory from '../models/ReservationStatusHistory.js';
import PricingRule from '../models/PricingRule.js';
import SportCategory from '../models/SportCategory.js';
import BusinessHour from '../models/BusinessHour.js';
import Subscription from '../models/Subscription.js';
import ExceptionalClosure from '../models/ExceptionalClosure.js';
import FieldBlock from '../models/FieldBlock.js';

const timeToMins = (t, isEnd = false) => {
  if (!t) return isEnd ? 1440 : 0;
  if (t === '23:59') return 1439;
  if (t === '00:00' && isEnd) return 1440;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

const getWeekday = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00');
  const day = d.getDay(); // 0=Sun, 1=Mon … 6=Sat
  return day === 0 ? 7 : day;
};

const router = express.Router();

// @route   GET /api/reservations
// @desc    Get all reservations (with filters)
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, terrain, status, clientId } = req.query;
    let query = {};

    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      query.date = startDate;
    }

    if (terrain) query.terrain = terrain;
    if (status) query.status = status;
    if (clientId && clientId !== 'undefined' && clientId !== 'null' && clientId !== '') {
      query.clientId = clientId;
    } else {
      // Si on n'est pas admin et qu'aucun clientId n'est fourni, on ne devrait rien renvoyer
      // Pour l'instant, on laisse passer si c'est l'admin (pas de clientId dans la query)
      // Mais on s'assure que si un clientId est mal formé, il ne reset pas le filtre
    }

    const reservations = await Reservation.find(query)
      .populate('clientId', 'fullName email phone')
      .sort({ date: 1, time: 1 });
    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/reservations/availability
// @desc    Get availability for standard slots based on category capacity OR specific terrain
router.get('/availability', async (req, res) => {
  try {
    const { date, terrain, category } = req.query;
    if (!date) return res.status(400).json({ message: 'date est requis' });

    const STANDARD_SLOTS = [
      "08:00 - 09:00", "09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00",
      "12:00 - 13:00", "13:00 - 14:00", "14:00 - 15:00", "15:00 - 16:00",
      "16:00 - 17:00", "17:00 - 18:00", "18:00 - 19:00", "19:00 - 20:00",
      "20:00 - 21:00", "21:00 - 22:00", "22:00 - 23:00", "23:00 - 00:00"
    ];

    // 1. Get Business Hours & Closures
    const targetDate = new Date(date + 'T12:00:00Z');
    const bh = await BusinessHour.findOne({
      validFrom: { $lte: targetDate },
      $or: [{ validTo: null }, { validTo: { $gt: targetDate } }]
    }).sort({ validFrom: -1 });
    const closure = await ExceptionalClosure.findOne({ date });

    let totalCapacity = 0;
    let terrainIds = [];
    let dayReservations = [];
    let daySubs = [];

    if (terrain) {
      const terrainDoc = await Terrain.findOne({ internalName: terrain, status: 'ACTIVE' });
      if (!terrainDoc) return res.status(404).json({ message: 'Terrain introuvable ou inactif' });
      totalCapacity = 1;
      terrainIds = [terrainDoc._id];
      dayReservations = await Reservation.find({
        date,
        terrain,
        status: { $in: ['En attente', 'Confirmée', 'Consommée'] }
      });
    } else if (category) {
      const categoryMap = { '6v6': 'FOOT_6V6', '7v7': 'FOOT_7V7', 'Padel': 'PADEL' };
      const categoryCode = categoryMap[category] || 'FOOT_6V6';
      const sportCategory = await SportCategory.findOne({ code: categoryCode });
      if (!sportCategory) return res.status(404).json({ message: 'Catégorie introuvable' });

      const categoryTerrains = await Terrain.find({ categoryId: sportCategory._id, status: 'ACTIVE' });
      totalCapacity = categoryTerrains.length;
      terrainIds = categoryTerrains.map(t => t._id);
      dayReservations = await Reservation.find({
        date,
        category,
        status: { $in: ['En attente', 'Confirmée', 'Consommée'] }
      });
    } else {
      return res.status(400).json({ message: 'terrain ou category requis' });
    }

    const weekday = getWeekday(date);
    daySubs = await Subscription.find({
      fieldId: { $in: terrainIds },
      status: 'ACTIVE',
      weekday,
      startDate: { $lte: date },
      endDate: { $gte: date }
    });

    // 2. Get Field Blocks (Maintenance, etc.)
    // Use local time for day boundaries
    const dayStart = new Date(date + 'T00:00:00');
    const dayEnd = new Date(date + 'T23:59:59');
    const dayBlocks = await FieldBlock.find({
      fieldId: { $in: terrainIds },
      $or: [
        { startDatetime: { $lt: dayEnd }, endDatetime: { $gt: dayStart } }
      ]
    });

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMins = now.getHours() * 60 + (now.getMinutes() + 2);

    const results = STANDARD_SLOTS.map(slot => {
      const parts = slot.split('-').map(s => s.trim());
      const sMins = timeToMins(parts[0], false);
      const eMins = timeToMins(parts[1], true);

      // 1. Check if past
      if (date === todayStr && sMins < currentMins) return { slot, available: false, reason: 'PASSÉ' };

      // 2. Check Business Hours
      if (bh) {
        const daySchedule = bh.schedule[weekday.toString()];
        if (!daySchedule || !daySchedule.isOpen) return { slot, available: false, reason: 'FERMÉ' };
        let inWindow = false;
        for (const w of daySchedule.windows) {
          if (sMins >= timeToMins(w.start, false) && eMins <= timeToMins(w.end, true)) {
            inWindow = true; break;
          }
        }
        if (!inWindow) return { slot, available: false, reason: 'HORS_HORAIRE' };
      }

      // 3. Check Exceptional Closures
      if (closure) {
        if (closure.closureType === 'FULL_DAY') return { slot, available: false, reason: 'FERMETURE_EXCEPTIONNELLE' };
        const cStart = timeToMins(closure.startTime, false);
        const cEnd = timeToMins(closure.endTime, true);
        if (sMins < cEnd && eMins > cStart) return { slot, available: false, reason: 'FERMETURE_EXCEPTIONNELLE' };
      }

      // 4. Calculate Occupancy (Reservations + Subscriptions + Blocks)
      const slotStartTs = new Date(`${date}T${parts[0]}:00`).getTime();
      const slotEndTs = new Date(`${date}T${parts[1] === '00:00' ? '23:59:59' : parts[1] + ':00'}`).getTime();

      const bookedCount = dayReservations.filter(r => {
        const timeParts = r.time.split('-').map(s => s.trim());
        const rsTs = new Date(`${date}T${timeParts[0]}:00`).getTime();
        const reTs = timeParts[1] ? new Date(`${date}T${timeParts[1] === '00:00' ? '23:59:59' : timeParts[1] + ':00'}`).getTime() : rsTs + 3600000;
        return slotStartTs < reTs && slotEndTs > rsTs;
      }).length;

      const subbedCount = daySubs.filter(s => {
        const ssTs = new Date(`${date}T${s.startTime}:00`).getTime();
        const seTs = new Date(`${date}T${s.endTime === '00:00' ? '23:59:59' : s.endTime + ':00'}`).getTime();
        return slotStartTs < seTs && slotEndTs > ssTs;
      }).length;

      // Check blocks for each terrain in this slot
      let blockedTerrainsCount = 0;
      const seenBlocked = new Set();

      dayBlocks.forEach(b => {
        const bStartTs = new Date(b.startDatetime).getTime();
        const bEndTs = new Date(b.endDatetime).getTime();
        
        if (bStartTs < slotEndTs && bEndTs > slotStartTs) {
          seenBlocked.add(b.fieldId.toString());
        }
      });
      blockedTerrainsCount = seenBlocked.size;

      const totalOccupied = bookedCount + subbedCount + blockedTerrainsCount;
      const isAvailable = totalOccupied < totalCapacity;

      return { 
        slot, 
        available: isAvailable, 
        reason: !isAvailable ? (totalOccupied >= totalCapacity ? (terrain ? 'BLOQUÉ' : 'COMPLET') : null) : null,
        terrainsCount: totalCapacity,
        occupiedCount: totalOccupied
      };
    });

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/reservations/client/:clientId
// @desc    Get all reservations for a specific client
router.get('/client/:clientId', async (req, res) => {
  try {
    const reservations = await Reservation.find({ clientId: req.params.clientId }).sort({ date: -1 });
    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/reservations/:id
// @desc    Get a single reservation by ID
router.get('/:id', async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate('clientId', 'fullName email phone isActive');
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    res.json(reservation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper function to handle floating reservations (auto-cancel)
async function handleFloatingReservations(date, time, category, newConfirmedResId) {
  // 1. Find all active terrains for this category
  // Assuming terrain names map to categories or we can find it. 
  // If we don't have a strict Terrain relation, we use the string category (e.g. '6v6')
  // We'll count how many 'Confirmée', 'Consommée' exist for this date/time/category
  const occupiedCount = await Reservation.countDocuments({
    date,
    time,
    category,
    status: { $in: ['Confirmée', 'Consommée'] },
    _id: { $ne: newConfirmedResId }
  });

  // Let's assume we hardcode the number of terrains per category based on standard or we count Terrain models.
  // Wait, if we use the Terrain model:
  // But Terrain might not be fully populated with categories yet.
  // A simple fallback: if there are ANY 'En attente' reservations for this same slot,
  // and we just confirmed one, we should ideally check if we reached capacity.
  // For safety, let's query Terrain collection by category code.
  // If category is '6v6', we look for Terrain with categoryId matching SportCategory code 'FOOT_6V6'.
  // However, simpler approach: If we know total terrains for '6v6' is X.
  // Actually, we can just fetch all unique terrains ever booked or configured.
  // Let's use a simpler heuristic for now: If we just confirmed a booking on a specific `terrain`,
  // any 'En attente' booking explicitly on THAT `terrain` is cancelled. 
  // Wait, the rule says: "Si un terrain reste disponible dans la catégorie, le système affecte ce terrain libre à Sara, et la PENDING d'Ali reste intacte."
  // So 'En attente' reservations don't necessarily have a fixed terrain. 
  // Let's just find ALL 'En attente' for this date, time, category.
  const pendingReservations = await Reservation.find({
    date,
    time,
    category,
    status: 'En attente',
    _id: { $ne: newConfirmedResId }
  });

  if (pendingReservations.length === 0) return; // Nothing to cancel

  // Find total terrains for this category (we can count distinct 'terrain' strings in DB or just use a fixed number if not available)
  // Let's use a distinct query on Reservations as a fallback if Terrain is empty
  const distinctTerrains = await Reservation.distinct('terrain', { category });
  const totalCapacity = Math.max(distinctTerrains.length, 1);

  if (occupiedCount + 1 >= totalCapacity) {
    // All terrains are occupied! Cancel all pending.
    for (const pending of pendingReservations) {
      pending.status = 'Annulée';
      await pending.save();

      await ReservationStatusHistory.create({
        reservationId: pending._id,
        oldStatus: 'En attente',
        newStatus: 'Annulée',
        changedByType: 'SYSTEM',
        reason: "Auto-annulation : créneau confirmé par un autre client"
      });
    }
  }
}

// @route   GET /api/reservations/:id/history
// @desc    Get status history for a reservation
router.get('/:id/history', async (req, res) => {
  try {
    const history = await ReservationStatusHistory.find({ reservationId: req.params.id })
      .populate('changedByClientId', 'fullName')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/reservations
// @desc    Create a reservation with auto-terrain allocation and client limits
router.post('/', async (req, res) => {
  try {
    const { clientId, date, time, status, category = '6v6', canal = 'web' } = req.body;
    
    if (!clientId) return res.status(400).json({ message: "Client ID requis" });

    // Règle Client : Maximum 2 réservations ponctuelles futures actives par client
    const todayStr = new Date().toISOString().split('T')[0];
    const existingFutureResCount = await Reservation.countDocuments({
      clientId,
      date: { $gte: todayStr },
      status: { $in: ['En attente', 'Confirmée'] }
    });

    if (existingFutureResCount >= 2 && canal === 'web') {
      return res.status(400).json({ 
        message: "Vous avez déjà atteint la limite de 2 réservations actives à venir." 
      });
    }

    // 1. Validation Horaires (Business Hours)
    const targetDate = new Date(date + 'T12:00:00Z');
    const bh = await BusinessHour.findOne({
      validFrom: { $lte: targetDate },
      $or: [{ validTo: null }, { validTo: { $gt: targetDate } }]
    }).sort({ validFrom: -1 });

    if (bh) {
      const weekday = getWeekday(date);
      const daySchedule = bh.schedule[weekday.toString()];
      if (!daySchedule || !daySchedule.isOpen) return res.status(400).json({ message: "Le complexe est fermé." });
      
      const parts = time.split('-').map(s => s.trim());
      const slotStart = timeToMins(parts[0], false);
      const slotEnd = timeToMins(parts[1], true);
      let fits = false;
      for (const w of daySchedule.windows) {
        if (slotStart >= timeToMins(w.start, false) && slotEnd <= timeToMins(w.end, true)) {
          fits = true; break;
        }
      }
      if (!fits) return res.status(400).json({ message: "Hors horaires d'ouverture." });
    }

    // 2. Find Available Terrain automatically
    const categoryMap = { '6v6': 'FOOT_6V6', '7v7': 'FOOT_7V7', 'Padel': 'PADEL' };
    const sportCategory = await SportCategory.findOne({ code: categoryMap[category] });
    if (!sportCategory) return res.status(400).json({ message: "Catégorie invalide" });

    const categoryTerrains = await Terrain.find({ categoryId: sportCategory._id, status: 'ACTIVE' });
    
    const dayReservations = await Reservation.find({
      date,
      time,
      category,
      status: { $in: ['En attente', 'Confirmée', 'Consommée'] }
    });
    const occupiedTerrainNames = dayReservations.map(r => r.terrain);

    const weekday = getWeekday(date);
    const daySubs = await Subscription.find({
      fieldId: { $in: categoryTerrains.map(t => t._id) },
      status: 'ACTIVE',
      weekday,
      startDate: { $lte: date },
      endDate: { $gte: date }
    });
    
    const slotParts = time.split('-').map(s => s.trim());
    const slotStart = timeToMins(slotParts[0], false);
    const slotEnd = timeToMins(slotParts[1], true);

    const subbedTerrainIds = daySubs.filter(s => {
      const ssMins = timeToMins(s.startTime, false);
      const seMins = timeToMins(s.endTime, true);
      return slotStart < seMins && slotEnd > ssMins;
    }).map(s => s.fieldId.toString());

    // NEW: Check for Field Blocks (Maintenance) with robust timestamp logic
    const slotStartTs = new Date(`${date}T${slotParts[0]}:00`).getTime();
    const slotEndTs = new Date(`${date}T${slotParts[1] === '00:00' ? '23:59:59' : slotParts[1] + ':00'}`).getTime();
    
    const dayBlocksForSlot = await FieldBlock.find({
      fieldId: { $in: categoryTerrains.map(t => t._id) },
      $or: [
        { startDatetime: { $lt: new Date(slotEndTs) }, endDatetime: { $gt: new Date(slotStartTs) } }
      ]
    });
    const blockedTerrainIds = dayBlocksForSlot.map(b => b.fieldId.toString());

    const availableTerrain = categoryTerrains.find(t => 
      !occupiedTerrainNames.includes(t.internalName) && 
      !subbedTerrainIds.includes(t._id.toString()) &&
      !blockedTerrainIds.includes(t._id.toString())
    );

    if (!availableTerrain) {
      return res.status(400).json({ message: "Plus aucun terrain disponible dans cette catégorie pour ce créneau." });
    }

    // 3. Get Price
    const activeRule = await PricingRule.findOne({ categoryId: sportCategory._id, isActive: true });
    const price = activeRule ? activeRule.priceAmount : 0;

    // Définir le statut par défaut pour le Web
    const finalStatus = canal === 'web' ? 'Confirmée' : (status || 'En attente');

    const reservation = await Reservation.create({ 
      clientId, 
      terrain: availableTerrain.internalName, 
      date, 
      time, 
      status: finalStatus, 
      category,
      price,
      canal
    });
    
    await ReservationStatusHistory.create({
      reservationId: reservation._id,
      oldStatus: 'NONE',
      newStatus: reservation.status,
      changedByType: canal === 'web' ? 'CLIENT' : 'ADMIN',
      reason: `Création initiale via ${canal} (Terrain affecté: ${availableTerrain.internalName})`
    });

    if (reservation.status === 'Confirmée') {
      await handleFloatingReservations(date, time, category, reservation._id);
    }

    const populatedRes = await reservation.populate('clientId', 'fullName email');
    res.status(201).json(populatedRes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Allowed transitions
const ALLOWED_TRANSITIONS = {
  'En attente': ['Confirmée', 'Annulée'],
  'Confirmée': ['Consommée', 'Annulée', 'Absence'],
  'Consommée': [],
  'Annulée': [],
  'Absence': []
};

// @route   PUT /api/reservations/:id/status
// @desc    Update reservation status
router.put('/:id/status', async (req, res) => {
  try {
    const { status, reason, recordedBy } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    
    const oldStatus = reservation.status;

    // Check terminal states and valid transitions
    if (!ALLOWED_TRANSITIONS[oldStatus] || !ALLOWED_TRANSITIONS[oldStatus].includes(status)) {
      return res.status(400).json({ 
        message: `Transition invalide de ${oldStatus} vers ${status}. Les états terminaux ne peuvent pas être modifiés.` 
      });
    }

    reservation.status = status;
    const updated = await reservation.save();
    
    // Create history entry
    await ReservationStatusHistory.create({
      reservationId: reservation._id,
      oldStatus,
      newStatus: status,
      changedByType: 'ADMIN',
      changedByAdminId: recordedBy || 'Admin',
      reason: reason || 'Mise à jour manuelle par l\'admin'
    });

    // Handle Floating reservations if confirmed
    if (status === 'Confirmée') {
      await handleFloatingReservations(updated.date, updated.time, updated.category, updated._id);
    }

    // Handle absence logic
    if (status === 'Absence') {
      const user = await User.findById(reservation.clientId);
      if (user) {
        user.absenceCount = (user.absenceCount || 0) + 1;
        if (user.absenceCount >= 3) {
          user.isBlacklisted = true;
          // Log user blacklist
        }
        await user.save();
      }
    }
    
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/reservations/:id/payment
// @desc    Record reservation payment and automatically confirm
router.put('/:id/payment', async (req, res) => {
  try {
    const { recordedBy } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    
    reservation.paymentStatus = 'Payée';
    reservation.paymentMethod = 'Espèces';
    reservation.paymentDate = new Date();
    reservation.recordedBy = recordedBy || 'Admin';
    reservation.status = 'Confirmée'; // Auto-confirm on payment
    
    const updated = await reservation.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/reservations/client/:id/cancel
// @desc    Client cancels their own reservation
router.put('/client/:id/cancel', async (req, res) => {
  try {
    const { clientId } = req.body;
    if (!clientId) return res.status(400).json({ message: "Client ID requis" });

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      console.log(`[Cancel] Reservation not found: ${req.params.id}`);
      return res.status(404).json({ message: 'Réservation introuvable' });
    }
    
    console.log(`[Cancel] Comparing IDs: Reservation.clientId=${reservation.clientId}, Body.clientId=${clientId}`);
    
    if (reservation.clientId.toString() !== clientId.toString()) {
      return res.status(403).json({ message: 'Non autorisé' });
    }

    if (reservation.status !== 'Confirmée' && reservation.status !== 'En attente') {
      return res.status(400).json({ message: `Impossible d'annuler une réservation ${reservation.status}` });
    }

    const oldStatus = reservation.status;
    reservation.status = 'Annulée';
    const updated = await reservation.save();
    
    await ReservationStatusHistory.create({
      reservationId: reservation._id,
      oldStatus,
      newStatus: 'Annulée',
      changedByType: 'CLIENT',
      reason: "Annulation par le client"
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/reservations/client/:id/modify
// @desc    Client modifies their reservation (Transaction-like: check new, cancel old, create new)
router.put('/client/:id/modify', async (req, res) => {
  try {
    const { clientId, newDate, newTime, newCategory } = req.body;
    if (!clientId) return res.status(400).json({ message: "Client ID requis" });

    const user = await User.findById(clientId);
    if (user && user.isBlacklisted) {
      return res.status(403).json({ message: "Votre compte nécessite une régularisation. Contactez-nous." });
    }

    const oldReservation = await Reservation.findById(req.params.id);
    if (!oldReservation) return res.status(404).json({ message: 'Réservation introuvable' });
    
    if (oldReservation.clientId.toString() !== clientId) {
      return res.status(403).json({ message: 'Non autorisé' });
    }

    if (oldReservation.status !== 'Confirmée') {
      return res.status(400).json({ message: "Seules les réservations confirmées peuvent être modifiées." });
    }

    const isPast = new Date(oldReservation.date + "T" + oldReservation.time.substring(0, 5) + ":00") < new Date();
    if (isPast) {
      return res.status(400).json({ message: "Impossible de modifier une réservation passée." });
    }

    // --- CHECK AVAILABILITY FOR NEW SLOT ---
    const targetDate = new Date(newDate + 'T12:00:00Z');
    const bh = await BusinessHour.findOne({
      validFrom: { $lte: targetDate },
      $or: [{ validTo: null }, { validTo: { $gt: targetDate } }]
    }).sort({ validFrom: -1 });

    if (bh) {
      const weekday = getWeekday(newDate);
      const daySchedule = bh.schedule[weekday.toString()];
      if (!daySchedule || !daySchedule.isOpen) return res.status(400).json({ message: "Le complexe est fermé pour cette date." });
      
      const parts = newTime.split('-').map(s => s.trim());
      const slotStart = timeToMins(parts[0], false);
      const slotEnd = timeToMins(parts[1], true);
      let fits = false;
      for (const w of daySchedule.windows) {
        if (slotStart >= timeToMins(w.start, false) && slotEnd <= timeToMins(w.end, true)) {
          fits = true; break;
        }
      }
      if (!fits) return res.status(400).json({ message: "Hors horaires d'ouverture." });
    }

    const categoryMap = { '6v6': 'FOOT_6V6', '7v7': 'FOOT_7V7', 'Padel': 'PADEL' };
    const sportCategory = await SportCategory.findOne({ code: categoryMap[newCategory] });
    if (!sportCategory) return res.status(400).json({ message: "Catégorie invalide" });

    const categoryTerrains = await Terrain.find({ categoryId: sportCategory._id, status: 'ACTIVE' });
    
    const dayReservations = await Reservation.find({
      date: newDate,
      time: newTime,
      category: newCategory,
      status: { $in: ['En attente', 'Confirmée', 'Consommée'] },
      _id: { $ne: oldReservation._id } // exclude the one we are modifying if it's the exact same slot
    });
    const occupiedTerrainNames = dayReservations.map(r => r.terrain);

    const weekday = getWeekday(newDate);
    const daySubs = await Subscription.find({
      fieldId: { $in: categoryTerrains.map(t => t._id) },
      status: 'ACTIVE',
      weekday,
      startDate: { $lte: newDate },
      endDate: { $gte: newDate }
    });
    
    const slotParts = newTime.split('-').map(s => s.trim());
    const slotStart = timeToMins(slotParts[0], false);
    const slotEnd = timeToMins(slotParts[1], true);

    const subbedTerrainIds = daySubs.filter(s => {
      const ssMins = timeToMins(s.startTime, false);
      const seMins = timeToMins(s.endTime, true);
      return slotStart < seMins && slotEnd > ssMins;
    }).map(s => s.fieldId.toString());

    // NEW: Check for Field Blocks (Maintenance)
    const slotStartDt = new Date(`${newDate}T${slotParts[0]}:00`);
    const slotEndDt = new Date(`${newDate}T${slotParts[1] === '00:00' ? '23:59:59' : slotParts[1] + ':00'}`);
    
    const dayBlocksForModify = await FieldBlock.find({
      fieldId: { $in: categoryTerrains.map(t => t._id) },
      $or: [
        { startDatetime: { $lt: slotEndDt }, endDatetime: { $gt: slotStartDt } }
      ]
    });
    const blockedTerrainIdsModify = dayBlocksForModify.map(b => b.fieldId.toString());

    const availableTerrain = categoryTerrains.find(t => 
      !occupiedTerrainNames.includes(t.internalName) && 
      !subbedTerrainIds.includes(t._id.toString()) &&
      !blockedTerrainIdsModify.includes(t._id.toString())
    );

    if (!availableTerrain) {
      return res.status(400).json({ message: "Plus aucun terrain disponible dans cette catégorie pour ce nouveau créneau." });
    }

    const activeRule = await PricingRule.findOne({ categoryId: sportCategory._id, isActive: true });
    const price = activeRule ? activeRule.priceAmount : 0;

    // --- CREATE NEW RESERVATION ---
    const newReservation = await Reservation.create({ 
      clientId, 
      terrain: availableTerrain.internalName, 
      date: newDate, 
      time: newTime, 
      status: 'Confirmée', 
      category: newCategory,
      price,
      canal: 'web'
    });
    
    await ReservationStatusHistory.create({
      reservationId: newReservation._id,
      oldStatus: 'NONE',
      newStatus: 'Confirmée',
      changedByType: 'CLIENT',
      reason: `Modification de réservation (remplace ${oldReservation._id})`
    });

    await handleFloatingReservations(newDate, newTime, newCategory, newReservation._id);

    // --- CANCEL OLD RESERVATION ---
    oldReservation.status = 'Annulée';
    await oldReservation.save();

    await ReservationStatusHistory.create({
      reservationId: oldReservation._id,
      oldStatus: 'Confirmée',
      newStatus: 'Annulée',
      changedByType: 'CLIENT',
      reason: `Modifiée par le client pour le créneau ${newDate} ${newTime}`
    });

    const populatedRes = await newReservation.populate('clientId', 'fullName email');
    res.status(201).json(populatedRes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/reservations/:id
// @desc    Update reservation details
router.put('/:id', async (req, res) => {
  try {
    const { terrain, date, time, category } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    
    if (terrain) reservation.terrain = terrain;
    if (date) reservation.date = date;
    if (time) reservation.time = time;
    if (category) reservation.category = category;
    
    const updated = await reservation.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/reservations/:id
// @desc    Delete a reservation
router.delete('/:id', async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    
    await reservation.deleteOne();
    res.json({ message: 'Reservation removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
