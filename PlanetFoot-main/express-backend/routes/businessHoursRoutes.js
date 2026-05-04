import express from 'express';
import Reservation          from '../models/Reservation.js';
import ReservationStatusHistory from '../models/ReservationStatusHistory.js';
import ExceptionalClosure   from '../models/ExceptionalClosure.js';
import BusinessHour         from '../models/BusinessHour.js';

const router = express.Router();

// ═══════════════════════════════════════════════════════════
//  Helpers
// ═══════════════════════════════════════════════════════════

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

// Règle 3.1 — Détection des créneaux hors horaire
const isSlotOutsideHours = (dateStr, timeStr, schedule) => {
  const weekday = getWeekday(dateStr);
  const daySchedule = schedule[weekday.toString()];

  if (!daySchedule || !daySchedule.isOpen || !daySchedule.windows?.length) {
    return true; // closed day
  }

  const parts = timeStr.split('-').map(s => s.trim());
  if (parts.length < 2) return false;

  const slotStart = timeToMins(parts[0], false);
  const slotEnd   = timeToMins(parts[1], true);

  // A slot is inside if it fits completely within at least one window
  let fitsInAWindow = false;
  for (const w of daySchedule.windows) {
    const winStart = timeToMins(w.start, false);
    const winEnd   = timeToMins(w.end,   true);
    if (slotStart >= winStart && slotEnd <= winEnd) {
      fitsInAWindow = true;
      break;
    }
  }
  return !fitsInAWindow;
};

const fmtReservation = (r) => ({
  _id: r._id,
  reservationCode: r.reservationCode,
  date: r.date,
  time: r.time,
  clientName: r.clientId?.fullName || 'Client inconnu',
  status: r.status,
});

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const getToday = () => new Date().toISOString().split('T')[0];

const cancelReservations = async (reservationIds, reason) => {
  for (const id of reservationIds) {
    const r = await Reservation.findById(id);
    if (!r) continue;
    const oldStatus = r.status;
    r.status = 'Annulée';
    await r.save();
    await ReservationStatusHistory.create({
      reservationId: id,
      oldStatus: oldStatus,
      newStatus: 'Annulée',
      changedByType: 'SYSTEM',
      reason,
    });
  }
};

// ═══════════════════════════════════════════════════════════
//  GET /api/admin/business-hours
// ═══════════════════════════════════════════════════════════
router.get('/business-hours', async (req, res) => {
  try {
    const today = new Date(getToday() + 'T00:00:00Z');
    
    // Config actuelle : validFrom <= aujourd'hui ET (validTo == null OU validTo > aujourd'hui)
    const current = await BusinessHour.findOne({
      validFrom: { $lte: today },
      $or: [{ validTo: null }, { validTo: { $gt: today } }]
    }).sort({ validFrom: -1 });

    // Config en attente : validFrom > aujourd'hui ET validTo == null
    const pending = await BusinessHour.findOne({
      validFrom: { $gt: today },
      validTo: null
    }).sort({ validFrom: -1 });

    res.json({
      current: current ? { validFrom: current.validFrom.toISOString().split('T')[0], schedule: current.schedule } : null,
      pending: pending ? { validFrom: pending.validFrom.toISOString().split('T')[0], schedule: pending.schedule } : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  PUT /api/admin/business-hours
// ═══════════════════════════════════════════════════════════
router.put('/business-hours', async (req, res) => {
  try {
    const { schedule, dryRun, forceValidFrom } = req.body;
    if (!schedule) return res.status(400).json({ message: 'schedule requis' });

    // Règle 7 : VALIDATION CÔTÉ BACKEND (CRITIQUE)
    for (const [day, dayData] of Object.entries(schedule)) {
      if (!dayData.isOpen) continue;
      if (!dayData.windows || dayData.windows.length === 0) {
        return res.status(400).json({ message: `Une plage horaire est requise pour le jour ${day} si ouvert.` });
      }
      
      for (const w of dayData.windows) {
        if (!w.start || !w.end) return res.status(400).json({ message: 'Format d\'heure invalide.' });
        
        const sMins = timeToMins(w.start, false);
        const eMins = timeToMins(w.end, true);
        
        // Règle 1.3 & 9
        if (sMins >= eMins) return res.status(400).json({ message: "L'heure de fin doit être supérieure à l'heure de début" });
        if (eMins > 1439 && w.end !== '23:59' && w.end !== '00:00') {
           return res.status(400).json({ message: "L'heure de fermeture ne peut pas dépasser 23:59" });
        }
      }
      
      // Règle 1.4 & 9 : Chevauchement
      if (dayData.windows.length > 1) {
        const end1 = timeToMins(dayData.windows[0].end, true);
        const start2 = timeToMins(dayData.windows[1].start, false);
        if (end1 >= start2) {
          return res.status(400).json({ message: "Les plages horaires se chevauchent" });
        }
      }
    }

    const todayStr = getToday();

    // ── Find all future reservations that will be impacted ──
    const futureReservations = await Reservation.find({
      date:   { $gte: todayStr },
      status: { $in: ['En attente', 'Confirmée'] },
    }).populate('clientId', 'fullName');

    const impacted  = futureReservations.filter(r => isSlotOutsideHours(r.date, r.time, schedule));
    const confirmed = impacted.filter(r => r.status === 'Confirmée');
    const pending   = impacted.filter(r => r.status === 'En attente');

    // ── Calculate effective date (Règle 3.2) ──
    let effectiveFromStr;
    if (forceValidFrom) {
      effectiveFromStr = forceValidFrom;
    } else if (confirmed.length > 0) {
      const maxDate = confirmed.reduce((mx, r) => r.date > mx ? r.date : mx, confirmed[0].date);
      const d = new Date(maxDate + 'T12:00:00Z');
      d.setDate(d.getDate() + 1);
      effectiveFromStr = d.toISOString().split('T')[0];
    } else {
      // Modification le jour même affecte demain, ou aujourd'hui ? 
      // Le prompt dit : "Si liste vide -> valid_from = demain"
      effectiveFromStr = tomorrow();
    }

    // ── DRY RUN ──
    if (dryRun) {
      if (confirmed.length > 0) {
         // Exact error message for UI modal matching rule 9
         return res.json({
           applied: false,
           validFrom: effectiveFromStr,
           message: `Modification impossible : ${confirmed.length} réservation(s) confirmée(s) impactée(s). Date d'effet automatique : ${effectiveFromStr}`,
           confirmedImpacted: confirmed.map(fmtReservation),
           pendingImpacted:   pending.map(fmtReservation),
         });
      }
      return res.json({
        applied: false,
        validFrom: effectiveFromStr,
        confirmedImpacted: [],
        pendingImpacted:   pending.map(fmtReservation),
      });
    }

    // ── APPLY (Règle 6.1 Versioning & Règle 3.5 Remplacement) ──
    const effectiveFromDate = new Date(effectiveFromStr + 'T00:00:00Z');
    
    // Supprimer l'ancienne configuration en attente (Règle 3.5)
    await BusinessHour.deleteMany(
      { validFrom: { $gt: new Date(todayStr + 'T00:00:00Z') }, validTo: null }
    );

    // Mettre à jour le validTo de l'actuelle s'il y a un décalage
    await BusinessHour.updateMany(
      { validFrom: { $lte: new Date(todayStr + 'T00:00:00Z') }, validTo: null },
      { $set: { validTo: effectiveFromDate } }
    );

    // Créer la nouvelle entrée
    await BusinessHour.create({
      validFrom: effectiveFromDate,
      schedule
    });

    // Annuler les PENDING impactées (Règle 3.3)
    await cancelReservations(
      pending.map(r => r._id),
      'Annulation automatique : horaires du complexe modifiés'
    );

    return res.json({
      applied: true,
      deferred: confirmed.length > 0,
      validFrom: effectiveFromStr,
      cancelledCount: pending.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/admin/exceptional-closures
// ═══════════════════════════════════════════════════════════
router.get('/exceptional-closures', async (req, res) => {
  try {
    const closures = await ExceptionalClosure.find().sort({ date: 1 });
    res.json(closures);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  POST /api/admin/exceptional-closures
// ═══════════════════════════════════════════════════════════
router.post('/exceptional-closures', async (req, res) => {
  try {
    const { date, closureType, startTime, endTime, reason, dryRun, adminId } = req.body;

    if (!date) return res.status(400).json({ message: 'Date requise' });
    
    const today = getToday();
    // Règle 4.2 & 9
    if (date < today) return res.status(400).json({ message: "La date de fermeture doit être dans le futur" });
    
    if (closureType === 'PARTIAL') {
      if (!startTime || !endTime) return res.status(400).json({ message: 'startTime et endTime requis pour PARTIAL' });
      const sMins = timeToMins(startTime, false);
      const eMins = timeToMins(endTime, true);
      // Règle 9
      if (sMins >= eMins) return res.status(400).json({ message: "L'heure de fin doit être supérieure à l'heure de début" });
    }

    // Règle 4.3 & 9 : Une seule fermeture par date
    const existing = await ExceptionalClosure.findOne({ date });
    if (existing) return res.status(409).json({ message: "Une fermeture exceptionnelle existe déjà sur cette date" });

    // ── Règle 4.4 : Impact sur réservations ──
    const reservationsOnDate = await Reservation.find({
      date,
      status: { $in: ['En attente', 'Confirmée'] },
    }).populate('clientId', 'fullName');

    let impacted = reservationsOnDate;
    if (closureType === 'PARTIAL') {
      const closeStart = timeToMins(startTime, false);
      const closeEnd   = timeToMins(endTime, true);
      // A reservation overlaps if slotStart < closeEnd AND slotEnd > closeStart
      impacted = reservationsOnDate.filter(r => {
        const parts = r.time.split('-').map(s => s.trim());
        if (parts.length < 2) return false;
        const slotStart = timeToMins(parts[0], false);
        const slotEnd   = timeToMins(parts[1], true);
        return slotStart < closeEnd && slotEnd > closeStart;
      });
    }

    if (dryRun) {
      return res.json({
        saved: false,
        impacted: impacted.map(fmtReservation),
      });
    }

    // ── APPLY ──
    const closure = await ExceptionalClosure.create({
      date, closureType,
      startTime: closureType === 'PARTIAL' ? startTime : null,
      endTime:   closureType === 'PARTIAL' ? endTime   : null,
      reason:    reason || '',
      createdByAdminId: adminId || 'Admin',
    });

    const cancelReason = `Annulation : fermeture exceptionnelle du complexe le ${date}`;
    await cancelReservations(impacted.map(r => r._id), cancelReason);

    return res.status(201).json({
      saved: true,
      closure,
      cancelledCount: impacted.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  DELETE /api/admin/exceptional-closures/:id
// ═══════════════════════════════════════════════════════════
router.delete('/exceptional-closures/:id', async (req, res) => {
  try {
    const closure = await ExceptionalClosure.findByIdAndDelete(req.params.id);
    if (!closure) return res.status(404).json({ message: 'Fermeture introuvable' });
    res.json({ message: 'Fermeture supprimée', closure });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
