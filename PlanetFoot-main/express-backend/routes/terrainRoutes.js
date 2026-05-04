import express from 'express';
import Terrain from '../models/Terrain.js';
import TerrainStatusHistory from '../models/TerrainStatusHistory.js';
import FieldBlock from '../models/FieldBlock.js';
import Reservation from '../models/Reservation.js';
import Subscription from '../models/Subscription.js';

const router = express.Router();

// Helper to check for conflicting reservations
const getConflictingReservations = async (terrainId, startDatetime, endDatetime) => {
  const terrain = await Terrain.findById(terrainId);
  if (!terrain) return [];

  // Find reservations for this terrain
  const reservations = await Reservation.find({
    terrain: terrain.internalName,
    status: { $in: ['En attente', 'Confirmée'] }
  }).populate('clientId', 'fullName phone email');

  return reservations.filter(res => {
    const [startStr, endStr] = res.time.split(' - ');
    const resStart = new Date(`${res.date}T${startStr}:00`);
    const resEnd = new Date(`${res.date}T${endStr}:00`);

    // Check for overlap: max(start1, start2) < min(end1, end2)
    const overlapStart = new Date(Math.max(resStart, startDatetime));
    const overlapEnd = new Date(Math.min(resEnd, endDatetime));

    return overlapStart < overlapEnd;
  });
};

// @route   GET /api/terrains/history/all
// @desc    Get global terrain status history
router.get('/history/all', async (req, res) => {
  try {
    const history = await TerrainStatusHistory.find()
      .populate('terrainId')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   GET /api/terrains
// @desc    Get all terrains
router.get('/', async (req, res) => {
  try {
    const terrains = await Terrain.find().populate('categoryId');
    const now = new Date();

    // For each terrain, find active and future blocks
    const terrainsWithBlocks = await Promise.all(terrains.map(async (t) => {
      const activeBlock = await FieldBlock.findOne({
        fieldId: t._id,
        startDatetime: { $lte: now },
        endDatetime: { $gte: now }
      }).sort({ endDatetime: -1 });

      const futureBlocks = await FieldBlock.find({
        fieldId: t._id,
        startDatetime: { $gt: now }
      }).sort({ startDatetime: 1 });

      return {
        ...t.toObject(),
        activeBlock,
        futureBlocks
      };
    }));

    res.json(terrainsWithBlocks);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   GET /api/terrains/available-for-slot
// @desc    Get all available terrains for a specific time slot
router.get('/available-for-slot', async (req, res) => {
  try {
    const { start, end, categoryId } = req.query;
    if (!start || !end) {
      return res.status(400).json({ message: "Les paramètres 'start' et 'end' sont obligatoires." });
    }

    const startDatetime = new Date(start);
    const endDatetime = new Date(end);
    const now = new Date();

    // 1. Get all ACTIVE terrains for this category
    const query = { status: 'ACTIVE' };
    if (categoryId) query.categoryId = categoryId;
    
    const terrains = await Terrain.find(query).populate('categoryId');

    // 2. Filter out terrains with field_blocks on this period
    const availableTerrains = await Promise.all(terrains.map(async (t) => {
      // Check for overlapping block
      const block = await FieldBlock.findOne({
        fieldId: t._id,
        $or: [
          { startDatetime: { $lt: endDatetime }, endDatetime: { $gt: startDatetime } }
        ]
      });

      if (block) return null;

      // 3. Filter out terrains with reservations on this period
      const conflicts = await getConflictingReservations(t._id, startDatetime, endDatetime);
      if (conflicts.length > 0) return null;

      // 4. Filter out terrains with active subscriptions
      const startMins = startDatetime.getHours() * 60 + startDatetime.getMinutes();
      const endMins = endDatetime.getHours() * 60 + endDatetime.getMinutes();
      // getDay() is 0 (Sunday) to 6 (Saturday). We need 1 (Monday) to 7 (Sunday)
      const reqWeekday = startDatetime.getDay() === 0 ? 7 : startDatetime.getDay(); 
      // Need local date string since we compare to "YYYY-MM-DD"
      // Assuming timezone is close enough to UTC, or we do a simple shift
      const tzOffset = startDatetime.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(startDatetime - tzOffset)).toISOString().slice(0, 10);
      const reqDateStr = localISOTime;

      const activeSub = await Subscription.findOne({
        fieldId: t._id,
        status: 'ACTIVE',
        weekday: reqWeekday,
        startDate: { $lte: reqDateStr },
        endDate: { $gte: reqDateStr }
      });

      if (activeSub) {
        const [hS, mS] = activeSub.startTime.split(':').map(Number);
        const subStartMins = hS * 60 + mS;
        const [hE, mE] = activeSub.endTime.split(':').map(Number);
        const subEndMins = hE * 60 + mE;
        
        // Slot overlap logic: slotStart < endTime && slotEnd > startTime
        if (startMins < subEndMins && endMins > subStartMins) {
          return null; // Terrain occupies by subscription
        }
      }

      return t;
    }));

    res.json(availableTerrains.filter(t => t !== null));
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});


// --- Field Blocks Routes ---

// Helper to find next available gap
const findNextAvailableSlot = async (fieldId, durationMs, startingFrom) => {
  let currentStart = new Date(startingFrom);
  // Max search: 30 days
  const maxSearch = new Date(startingFrom.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  while (currentStart < maxSearch) {
    const currentEnd = new Date(currentStart.getTime() + durationMs);
    const conflicts = await getConflictingReservations(fieldId, currentStart, currentEnd);
    
    if (conflicts.length === 0) {
      return currentStart;
    }
    
    // Move to the end of the last conflict + 1 min, or just + 30 mins
    currentStart = new Date(currentStart.getTime() + 30 * 60 * 1000);
  }
  return null;
};

// @route   POST /api/terrains/blocks/check-conflicts
// @desc    Analyze conflicts and suggest resolutions
router.post('/blocks/check-conflicts', async (req, res) => {
  try {
    const { fieldId, startDatetime, endDatetime } = req.body;
    const start = new Date(startDatetime);
    const end = new Date(endDatetime);
    const duration = end.getTime() - start.getTime();

    const terrain = await Terrain.findById(fieldId).populate('categoryId');
    if (!terrain) return res.status(404).json({ message: "Terrain introuvable" });

    // 1. Find direct conflicts
    const conflicts = await getConflictingReservations(fieldId, start, end);
    
    // 2. For each conflict, look for alternatives
    const analyzedConflicts = await Promise.all(conflicts.map(async (c) => {
      const [sStr, eStr] = c.time.split(' - ');
      const resStart = new Date(`${c.date}T${sStr}:00`);
      const resEnd = new Date(`${c.date}T${eStr}:00`);

      // Find other terrains of same category
      const others = await Terrain.find({
        _id: { $ne: fieldId },
        categoryId: terrain.categoryId._id,
        status: 'ACTIVE'
      });

      const alternatives = [];
      for (const other of others) {
        // Check if other terrain has blocks
        const block = await FieldBlock.findOne({
          fieldId: other._id,
          $or: [
            { startDatetime: { $lt: resEnd }, endDatetime: { $gt: resStart } }
          ]
        });
        if (block) continue;

        // Check if other terrain has reservations
        const otherConflicts = await getConflictingReservations(other._id, resStart, resEnd);
        if (otherConflicts.length === 0) {
          alternatives.push({ _id: other._id, name: other.internalName });
        }
      }

      return {
        ...c.toObject(),
        canReassign: alternatives.length > 0,
        availableTerrains: alternatives
      };
    }));

    // 3. Find next available slot for this block
    const nextAvailable = await findNextAvailableSlot(fieldId, duration, start);

    res.json({
      conflicts: analyzedConflicts,
      nextAvailable
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/terrains/blocks/resolve
// @desc    Execute resolutions and create block
router.post('/blocks/resolve', async (req, res) => {
  try {
    const { fieldId, blockType, startDatetime, endDatetime, reason, resolutions, createdByAdminId } = req.body;
    
    const start = new Date(startDatetime);
    const end = new Date(endDatetime);

    // 1. Execute resolutions
    for (const action of resolutions) {
      const reservation = await Reservation.findById(action.reservationId);
      if (!reservation) continue;

      if (action.type === 'REASSIGN' && action.targetTerrainId) {
        const target = await Terrain.findById(action.targetTerrainId);
        if (target) {
          reservation.terrain = target.internalName;
          await reservation.save();
        }
      } else if (action.type === 'CANCEL') {
        reservation.status = 'Annulée';
        await reservation.save();
      }
    }

    // 2. Create the block
    const block = new FieldBlock({ 
      fieldId, 
      blockType, 
      startDatetime: start, 
      endDatetime: end, 
      reason, 
      createdByAdminId 
    });
    await block.save();

    // Log to history
    await TerrainStatusHistory.create({
      terrainId: fieldId,
      actionType: 'BLOCK_CREATED_RESOLVED',
      comment: `Blocage créé après résolution de conflits (${blockType}): ${reason || 'Sans motif'}`,
      performedBy: 'Admin'
    });

    res.status(201).json(block);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/terrains/blocks
// @desc    Create a temporary block (With Smart Merge)
router.post('/blocks', async (req, res) => {
  try {
    const { fieldId, blockType, startDatetime, endDatetime, reason, createdByAdminId } = req.body;
    
    const start = new Date(startDatetime);
    const end = new Date(endDatetime);

    if (start >= end) {
      return res.status(400).json({ message: "La date de début doit être antérieure à la date de fin." });
    }

    // 1. Check for conflicting reservations
    const conflicts = await getConflictingReservations(fieldId, start, end);
    if (conflicts.length > 0) {
      return res.status(400).json({
        message: `Ce terrain a ${conflicts.length} réservation(s) sur cette période.`,
        reservations: conflicts
      });
    }

    // 2. Check for overlapping blocks (Smart Merge Logic)
    const existingOverlaps = await FieldBlock.find({
      fieldId,
      $or: [
        { startDatetime: { $lt: end }, endDatetime: { $gt: start } }
      ]
    });

    if (existingOverlaps.length > 0) {
      // Check if we can merge (same type and same reason)
      const mergeable = existingOverlaps.find(b => b.blockType === blockType && b.reason === reason);
      
      if (mergeable) {
        // Merge: Extend the existing block to cover the new period
        const newStart = new Date(Math.min(mergeable.startDatetime, start));
        const newEnd = new Date(Math.max(mergeable.endDatetime, end));
        
        mergeable.startDatetime = newStart;
        mergeable.endDatetime = newEnd;
        await mergeable.save();

        await TerrainStatusHistory.create({
          terrainId: fieldId,
          actionType: 'BLOCK_UPDATED',
          comment: `Blocage fusionné et étendu (${blockType}): ${reason || 'Sans motif'}`,
          performedBy: 'Admin'
        });

        return res.status(200).json(mergeable);
      } else {
        // Different motif or multiple overlaps, show error
        return res.status(400).json({ 
          message: "Ce terrain est déjà bloqué sur cette période avec un motif différent. Veuillez modifier le blocage existant." 
        });
      }
    }

    const block = new FieldBlock({ 
      fieldId, 
      blockType, 
      startDatetime: start, 
      endDatetime: end, 
      reason, 
      createdByAdminId 
    });
    await block.save();

    // Log to history
    await TerrainStatusHistory.create({
      terrainId: fieldId,
      actionType: 'BLOCK_CREATED',
      comment: `Terrain bloqué (${blockType}): ${reason || 'Sans motif'}`,
      performedBy: 'Admin'
    });

    res.status(201).json(block);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/terrains/blocks/:blockId
// @desc    Update a temporary block
router.put('/blocks/:blockId', async (req, res) => {
  try {
    const block = await FieldBlock.findById(req.params.blockId);
    if (!block) return res.status(404).json({ message: "Blocage introuvable." });

    const { blockType, startDatetime, endDatetime, reason } = req.body;
    const start = startDatetime ? new Date(startDatetime) : block.startDatetime;
    const end = endDatetime ? new Date(endDatetime) : block.endDatetime;

    if (start >= end) {
      return res.status(400).json({ message: "La date de début doit être antérieure à la date de fin." });
    }

    const conflicts = await getConflictingReservations(block.fieldId, start, end);
    if (conflicts.length > 0) {
       return res.status(400).json({
        message: `Ce terrain a ${conflicts.length} réservation(s) sur cette période.`,
        reservations: conflicts
      });
    }

    Object.assign(block, { blockType, startDatetime: start, endDatetime: end, reason });
    await block.save();

    // Log to history
    await TerrainStatusHistory.create({
      terrainId: block.fieldId,
      actionType: 'BLOCK_UPDATED',
      comment: `Blocage mis à jour (${blockType}): ${reason || 'Sans motif'}`,
      performedBy: 'Admin'
    });

    res.json(block);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   DELETE /api/terrains/blocks/:blockId
// @desc    Delete a temporary block
router.delete('/blocks/:blockId', async (req, res) => {
  try {
    const block = await FieldBlock.findById(req.params.blockId);
    if (!block) return res.status(404).json({ message: "Blocage introuvable." });

    const terrainId = block.fieldId;
    const blockType = block.blockType;

    await FieldBlock.findByIdAndDelete(req.params.blockId);

    // Log to history
    await TerrainStatusHistory.create({
      terrainId: terrainId,
      actionType: 'BLOCK_DELETED',
      comment: `Blocage supprimé (${blockType})`,
      performedBy: 'Admin'
    });

    res.json({ message: "Blocage supprimé." });
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   GET /api/terrains/:id/blocks
// @desc    Get all blocks for a terrain
router.get('/:id/blocks', async (req, res) => {
  try {
    const blocks = await FieldBlock.find({ fieldId: req.params.id }).sort({ startDatetime: 1 });
    res.json(blocks);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// --- Terrain-by-ID Routes ---

// @route   GET /api/terrains/:id
// @desc    Get a single terrain by ID
router.get('/:id', async (req, res) => {
  try {
    const terrain = await Terrain.findById(req.params.id).populate('categoryId');
    if (!terrain) return res.status(404).json({ message: 'Terrain not found' });
    
    const now = new Date();
    const activeBlock = await FieldBlock.findOne({
      fieldId: terrain._id,
      startDatetime: { $lte: now },
      endDatetime: { $gte: now }
    }).sort({ endDatetime: -1 });

    res.json({
      ...terrain.toObject(),
      activeBlock
    });
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   GET /api/terrains/:id/status-history
// @desc    Get status history for a specific terrain
router.get('/:id/status-history', async (req, res) => {
  try {
    const history = await TerrainStatusHistory.find({ terrainId: req.params.id })
      .populate('terrainId')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   POST /api/terrains
// @desc    Create a terrain
router.post('/', async (req, res) => {
  try {
    const terrain = new Terrain(req.body);
    await terrain.save();

    await TerrainStatusHistory.create({
      terrainId: terrain._id,
      actionType: 'CREATED',
      comment: 'Terrain créé',
      performedBy: 'Admin'
    });

    res.status(201).json(terrain);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});

// @route   PUT /api/terrains/:id
// @desc    Update a terrain
router.put('/:id', async (req, res) => {
  try {
    const terrain = await Terrain.findById(req.params.id);
    if (!terrain) return res.status(404).json({ message: 'Terrain not found' });

    // Handle status change history and validation
    if (req.body.status && req.body.status !== terrain.status) {
      if (req.body.status === 'INACTIVE') {
        // Check for ANY future reservations
        const futureReservations = await Reservation.find({
          terrain: terrain.internalName,
          status: { $in: ['En attente', 'Confirmée'] }
        }).then(resList => resList.filter(res => {
          const [startStr] = res.time.split(' - ');
          const resStart = new Date(`${res.date}T${startStr}:00`);
          return resStart > new Date();
        }));

        if (futureReservations.length > 0) {
          return res.status(400).json({
            message: `Ce terrain a ${futureReservations.length} réservation(s) future(s). Veuillez les annuler ou les réaffecter avant de désactiver le terrain.`,
            reservations: futureReservations
          });
        }
      }

      await TerrainStatusHistory.create({
        terrainId: terrain._id,
        actionType: req.body.status,
        comment: req.body.comment || `Statut changé à ${req.body.status}`,
        performedBy: 'Admin'
      });
    }

    Object.assign(terrain, req.body);
    await terrain.save();

    res.json(terrain);
  } catch (error) {
    res.status(500).json({ message: error.message, stack: error.stack });
  }
});



export default router;
