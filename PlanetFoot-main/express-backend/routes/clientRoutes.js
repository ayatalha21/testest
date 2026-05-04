import express from 'express';
import User from '../models/User.js';
import StatusHistory from '../models/StatusHistory.js';

const router = express.Router();

// @route   GET /api/clients
router.get('/', async (req, res) => {
  try {
    const clients = await User.find({ role: 'client' }).select('-password');
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/clients/:id/status-history
router.get('/:id/status-history', async (req, res) => {
  try {
    const history = await StatusHistory.find({ clientId: req.params.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/clients/:id
router.get('/:id', async (req, res) => {
  try {
    const client = await User.findById(req.params.id).select('-password');
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/clients
router.post('/', async (req, res) => {
  try {
    const { fullName, email, phone, password, dob, gender } = req.body;
    const userExists = await User.findOne({ $or: [{ email }, { phone }] });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email or phone already exists' });
    }
    const client = await User.create({
      fullName, email, phone, password, dob, gender, role: 'client'
    });
    res.status(201).json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/clients/:id
router.put('/:id', async (req, res) => {
  try {
    const { fullName, email, phone, password, dob, gender } = req.body;
    const client = await User.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    
    if (email && email !== client.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) return res.status(400).json({ message: 'Email already in use' });
    }
    if (phone && phone !== client.phone) {
      const phoneExists = await User.findOne({ phone });
      if (phoneExists) return res.status(400).json({ message: 'Phone already in use' });
    }

    client.fullName = fullName || client.fullName;
    client.email = email || client.email;
    client.phone = phone || client.phone;
    client.dob = dob || client.dob;
    client.gender = gender || client.gender;
    if (password) client.password = password;

    const updated = await client.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/clients/:id/toggle-active
router.patch('/:id/toggle-active', async (req, res) => {
  try {
    const { comment } = req.body;

    const client = await User.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    
    if (client.isActive && !comment) {
      return res.status(400).json({ message: 'Un commentaire est obligatoire pour la désactivation.' });
    }
    
    const actionType = client.isActive ? 'DEACTIVATE' : 'ACTIVATE';
    client.isActive = !client.isActive;
    await client.save();

    await StatusHistory.create({
      clientId: client._id,
      actionType,
      comment: comment || 'Réactivation du compte',
      performedBy: 'Administrateur'
    });

    res.json({ message: `Client ${client.isActive ? 'réactivé' : 'désactivé'}`, isActive: client.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/clients/:id/toggle-blacklist
router.patch('/:id/toggle-blacklist', async (req, res) => {
  try {
    const { reason } = req.body;
    const client = await User.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    
    const actionType = client.isBlacklisted ? 'UNBLACKLIST' : 'BLACKLIST';
    client.isBlacklisted = !client.isBlacklisted;
    
    let historyComment = "";
    if (client.isBlacklisted) {
      client.blacklistReason = reason || "Mise en liste noire par l'administrateur";
      historyComment = client.blacklistReason;
    } else {
      client.blacklistReason = "";
      historyComment = "Retrait de la liste noire par l'administrateur";
    }
    await client.save();

    await StatusHistory.create({
      clientId: client._id,
      actionType,
      comment: historyComment,
      performedBy: 'Administrateur'
    });

    res.json({ 
      message: `Client ${client.isBlacklisted ? 'mis en liste noire' : 'retiré de la liste noire'}`, 
      isBlacklisted: client.isBlacklisted,
      blacklistReason: client.blacklistReason
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
