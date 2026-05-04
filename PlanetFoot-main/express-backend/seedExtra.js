/**
 * ============================================================
 *  PlanèteFoot — Données supplémentaires de test
 *  Couvre : BusinessHours, Subscriptions, ExceptionalClosures
 * ============================================================
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

import User from './models/User.js';
import Terrain from './models/Terrain.js';
import BusinessHour from './models/BusinessHour.js';
import Subscription from './models/Subscription.js';
import ExceptionalClosure from './models/ExceptionalClosure.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

const dateStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connecté à MongoDB');

    // Nettoyage des collections supplémentaires
    await Promise.all([
      BusinessHour.deleteMany({}),
      Subscription.deleteMany({}),
      ExceptionalClosure.deleteMany({}),
    ]);
    console.log('🗑️  Collections supplémentaires nettoyées');

    // Récupérer les données existantes
    const adminUser = await User.findOne({ role: 'admin' });
    const adminIdStr = adminUser ? adminUser._id.toString() : 'system';
    const clients = await User.find({ role: 'client' });
    const terrains = await Terrain.find({});

    // ═══════════════════════════════════════════════════════
    // 1. HORAIRES D'OUVERTURE (BusinessHours)
    // ═══════════════════════════════════════════════════════
    await BusinessHour.create({
      validFrom: new Date('2024-01-01'),
      validTo: null,
      schedule: {
        '1': { // Lundi
          isOpen: true,
          windows: [{ start: '08:00', end: '23:00' }]
        },
        '2': { // Mardi
          isOpen: true,
          windows: [{ start: '08:00', end: '23:00' }]
        },
        '3': { // Mercredi
          isOpen: true,
          windows: [{ start: '08:00', end: '23:00' }]
        },
        '4': { // Jeudi
          isOpen: true,
          windows: [{ start: '08:00', end: '23:00' }]
        },
        '5': { // Vendredi
          isOpen: true,
          windows: [{ start: '08:00', end: '00:00' }]
        },
        '6': { // Samedi
          isOpen: true,
          windows: [{ start: '07:00', end: '00:00' }]
        },
        '7': { // Dimanche
          isOpen: true,
          windows: [{ start: '07:00', end: '22:00' }]
        }
      }
    });
    console.log('🕐 Horaires d\'ouverture créés');

    // ═══════════════════════════════════════════════════════
    // 2. ABONNEMENTS (Subscriptions)
    // ═══════════════════════════════════════════════════════
    const t1 = terrains.find(t => t.internalName === 'T1-6v6-A');
    const t3 = terrains.find(t => t.internalName === 'T3-7v7-A');
    const t5 = terrains.find(t => t.internalName === 'T5-PADEL-A');
    const c1 = clients.find(c => c.email === 'youssef.benali@gmail.com');
    const c2 = clients.find(c => c.email === 'kenza.alaoui@gmail.com');
    const c3 = clients.find(c => c.email === 'mehdi.tazi@hotmail.com');

    if (t1 && t3 && t5 && c1 && c2 && c3) {
      await Subscription.insertMany([
        {
          clientId: c1._id,
          fieldId: t1._id,
          subscriptionType: 'WEEKLY',
          weekday: 2,  // Mardi
          startTime: '20:00',
          endTime: '21:00',
          startDate: dateStr(-30),
          endDate: dateStr(60),
          sessionLimit: null,
          sessionsUsed: 4,
          priceTotal: 2400,
          status: 'ACTIVE',
          createdByAdminId: adminIdStr,
        },
        {
          clientId: c2._id,
          fieldId: t5._id,
          subscriptionType: 'WEEKLY',
          weekday: 4,  // Jeudi
          startTime: '18:00',
          endTime: '19:00',
          startDate: dateStr(-14),
          endDate: dateStr(75),
          sessionLimit: 12,
          sessionsUsed: 2,
          priceTotal: 1440,
          status: 'ACTIVE',
          createdByAdminId: adminIdStr,
        },
        {
          clientId: c3._id,
          fieldId: t3._id,
          subscriptionType: 'MONTHLY',
          weekday: 6,  // Samedi
          startTime: '10:00',
          endTime: '11:00',
          startDate: dateStr(-60),
          endDate: dateStr(-5),
          sessionLimit: 8,
          sessionsUsed: 8,
          priceTotal: 1600,
          status: 'EXPIRED',
          createdByAdminId: adminIdStr,
        },
      ]);
      console.log('📋 3 abonnements créés (2 actifs, 1 expiré)');
    } else {
      console.log('⚠️  Abonnements non créés (données manquantes)');
    }

    // ═══════════════════════════════════════════════════════
    // 3. FERMETURES EXCEPTIONNELLES
    // ═══════════════════════════════════════════════════════
    await ExceptionalClosure.insertMany([
      {
        date: dateStr(7),
        closureType: 'FULL_DAY',
        reason: 'Jour férié – Fête du Trône',
        createdByAdminId: adminIdStr,
      },
      {
        date: dateStr(14),
        closureType: 'PARTIAL',
        startTime: '08:00',
        endTime: '14:00',
        reason: 'Maintenance générale du complexe (matin)',
        createdByAdminId: adminIdStr,
      },
      {
        date: dateStr(21),
        closureType: 'PARTIAL',
        startTime: '20:00',
        endTime: '23:00',
        reason: 'Événement privé en soirée',
        createdByAdminId: adminIdStr,
      },
    ]);
    console.log('🚫 3 fermetures exceptionnelles créées');

    // ─── Résumé ─────────────────────────────────────────
    console.log('\n══════════════════════════════════════════════');
    console.log('✅  Données supplémentaires ajoutées !');
    console.log('══════════════════════════════════════════════');
    console.log('  Horaires d\'ouverture : 1 planning (7 jours)');
    console.log('  Abonnements          : 3 (2 actifs + 1 expiré)');
    console.log('  Fermetures           : 3 (1 journée + 2 partielles)');
    console.log('══════════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur :', err);
    process.exit(1);
  }
};

seed();
