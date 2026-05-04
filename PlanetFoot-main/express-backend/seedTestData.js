/**
 * ============================================================
 *  PlanèteFoot — Script de données de test
 *  Couvre : Users, SportCategories, Terrains, PricingRules,
 *           Reservations, FieldBlocks, StatusHistories, Settings
 * ============================================================
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

import User                    from './models/User.js';
import SportCategory           from './models/SportCategory.js';
import Terrain                 from './models/Terrain.js';
import PricingRule             from './models/PricingRule.js';
import Reservation             from './models/Reservation.js';
import FieldBlock              from './models/FieldBlock.js';
import ReservationStatusHistory from './models/ReservationStatusHistory.js';
import TerrainStatusHistory    from './models/TerrainStatusHistory.js';
import Setting                 from './models/Setting.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

// ─── helpers ───────────────────────────────────────────────
const dateStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
};

const timeSlot = (startHour) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(startHour)}:00 - ${pad(startHour + 1)}:00`;
};

// ─── main ──────────────────────────────────────────────────
const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connecté à MongoDB');

    // ── 0. Nettoyage des collections de test (sauf admin existant) ──
    await Promise.all([
      SportCategory.deleteMany({}),
      Terrain.deleteMany({}),
      PricingRule.deleteMany({}),
      Reservation.deleteMany({}),
      FieldBlock.deleteMany({}),
      ReservationStatusHistory.deleteMany({}),
      TerrainStatusHistory.deleteMany({}),
      Setting.deleteMany({}),
    ]);
    // Supprimer les clients de test uniquement
    await User.deleteMany({ role: 'client' });
    console.log('🗑️  Collections nettoyées');

    // ═══════════════════════════════════════════════════════
    // 1. CATÉGORIES SPORTIVES
    // ═══════════════════════════════════════════════════════
    const categories = await SportCategory.insertMany([
      {
        code: 'FOOT_6V6',
        label: 'Football 6 vs 6',
        description: 'Match de football en format 6 contre 6 sur terrain synthétique.',
        defaultDurationMinutes: 60,
        isActive: true,
        displayOrder: 1,
      },
      {
        code: 'FOOT_7V7',
        label: 'Football 7 vs 7',
        description: 'Match de football en format 7 contre 7, terrain plus grand.',
        defaultDurationMinutes: 60,
        isActive: true,
        displayOrder: 2,
      },
      {
        code: 'PADEL',
        label: 'Padel',
        description: 'Court de padel couvert avec vitres panoramiques.',
        defaultDurationMinutes: 90,
        isActive: true,
        displayOrder: 3,
      },
    ]);

    const [cat6v6, cat7v7, catPadel] = categories;
    console.log(`🏟️  ${categories.length} catégories créées`);

    // ═══════════════════════════════════════════════════════
    // 2. TERRAINS
    // ═══════════════════════════════════════════════════════
    const terrainDocs = await Terrain.create([
      {
        categoryId: cat6v6._id,
        internalName: 'T1-6v6-A',
        displayName: 'Terrain 1 (6v6)',
        status: 'ACTIVE',
        isBookable: true,
        locationNote: 'Côté entrée principale, gazon synthétique 3G.',
      },
      {
        categoryId: cat6v6._id,
        internalName: 'T2-6v6-B',
        displayName: 'Terrain 2 (6v6)',
        status: 'ACTIVE',
        isBookable: true,
        locationNote: 'Côté parking, éclairage LED.',
      },
      {
        categoryId: cat7v7._id,
        internalName: 'T3-7v7-A',
        displayName: 'Terrain 3 (7v7)',
        status: 'ACTIVE',
        isBookable: true,
        locationNote: 'Grand terrain, gazon naturel hybride.',
      },
      {
        categoryId: cat7v7._id,
        internalName: 'T4-7v7-B',
        displayName: 'Terrain 4 (7v7)',
        status: 'INACTIVE',
        isBookable: false,
        locationNote: 'En cours de rénovation.',
      },
      {
        categoryId: catPadel._id,
        internalName: 'T5-PADEL-A',
        displayName: 'Court Padel 1',
        status: 'ACTIVE',
        isBookable: true,
        locationNote: 'Court couvert avec murs en verre.',
      },
      {
        categoryId: catPadel._id,
        internalName: 'T6-PADEL-B',
        displayName: 'Court Padel 2',
        status: 'ACTIVE',
        isBookable: true,
        locationNote: 'Court extérieur semi-couvert.',
      },
    ]);

    const [t1, t2, t3, t4, t5, t6] = terrainDocs;
    console.log(`⚽ ${terrainDocs.length} terrains créés`);

    // ═══════════════════════════════════════════════════════
    // 3. RÈGLES DE TARIFICATION
    // ═══════════════════════════════════════════════════════
    const adminUser = await User.findOne({ role: 'admin' });
    const adminIdStr = adminUser ? adminUser._id.toString() : 'system';

    await PricingRule.insertMany([
      {
        categoryId: cat6v6._id,
        priceAmount: 150,
        currency: 'MAD',
        isActive: true,
        validFrom: new Date('2024-01-01'),
        validTo: null,
        createdByAdminId: adminIdStr,
      },
      {
        categoryId: cat7v7._id,
        priceAmount: 200,
        currency: 'MAD',
        isActive: true,
        validFrom: new Date('2024-01-01'),
        validTo: null,
        createdByAdminId: adminIdStr,
      },
      {
        categoryId: catPadel._id,
        priceAmount: 120,
        currency: 'MAD',
        isActive: true,
        validFrom: new Date('2024-01-01'),
        validTo: null,
        createdByAdminId: adminIdStr,
      },
      // Ancien tarif (inactif) pour l'historique
      {
        categoryId: cat6v6._id,
        priceAmount: 120,
        currency: 'MAD',
        isActive: false,
        validFrom: new Date('2023-01-01'),
        validTo: new Date('2023-12-31'),
        createdByAdminId: adminIdStr,
      },
    ]);
    console.log('💰 Règles de tarification créées');

    // ═══════════════════════════════════════════════════════
    // 4. CLIENTS (USERS)
    // ═══════════════════════════════════════════════════════
    const clientsData = [
      {
        fullName: 'Youssef Benali',
        phone: '0661234567',
        email: 'youssef.benali@gmail.com',
        dob: new Date('1995-03-15'),
        gender: 'M',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 0,
        isBlacklisted: false,
        isActive: true,
      },
      {
        fullName: 'Kenza Alaoui',
        phone: '0662345678',
        email: 'kenza.alaoui@gmail.com',
        dob: new Date('1998-07-22'),
        gender: 'F',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 0,
        isBlacklisted: false,
        isActive: true,
      },
      {
        fullName: 'Mehdi Tazi',
        phone: '0663456789',
        email: 'mehdi.tazi@hotmail.com',
        dob: new Date('1992-11-08'),
        gender: 'M',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 1,
        isBlacklisted: false,
        isActive: true,
      },
      {
        fullName: 'Salma Oukili',
        phone: '0664567890',
        email: 'salma.oukili@yahoo.fr',
        dob: new Date('2000-02-14'),
        gender: 'F',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 0,
        isBlacklisted: false,
        isActive: true,
      },
      {
        fullName: 'Amine Chraibi',
        phone: '0665678901',
        email: 'amine.chraibi@gmail.com',
        dob: new Date('1990-06-30'),
        gender: 'M',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 3,
        isBlacklisted: true,
        blacklistReason: 'Trois absences non justifiées consécutives.',
        isActive: true,
      },
      {
        fullName: 'Fatima Zahra El Idrissi',
        phone: '0666789012',
        email: 'fz.elidrissi@gmail.com',
        dob: new Date('1997-09-05'),
        gender: 'F',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 0,
        isBlacklisted: false,
        isActive: true,
      },
      {
        fullName: 'Omar Benhaddou',
        phone: '0667890123',
        email: 'omar.benhaddou@gmail.com',
        dob: new Date('1988-12-20'),
        gender: 'M',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 1,
        isBlacklisted: false,
        isActive: false, // compte désactivé
      },
      {
        fullName: 'Nadia Berrada',
        phone: '0668901234',
        email: 'nadia.berrada@gmail.com',
        dob: new Date('2001-04-18'),
        gender: 'F',
        password: 'Client@1234',
        role: 'client',
        absenceCount: 0,
        isBlacklisted: false,
        isActive: true,
      },
    ];

    const clients = [];
    for (const c of clientsData) {
      const user = new User(c);
      await user.save(); // déclenche le hachage du mot de passe
      clients.push(user);
    }
    const [c1, c2, c3, c4, c5, c6, c7, c8] = clients;
    console.log(`👤 ${clients.length} clients créés`);

    // ═══════════════════════════════════════════════════════
    // 5. RÉSERVATIONS
    // ═══════════════════════════════════════════════════════
    const reservationsData = [
      // ── Passées (consommées) ──
      {
        clientId: c1._id,
        terrain: 'Terrain 1 (6v6)',
        date: dateStr(-10),
        time: timeSlot(10),
        status: 'Consommée',
        price: 150,
        paymentStatus: 'Payée',
        paymentMethod: 'Espèces',
        paymentDate: new Date(),
        recordedBy: 'Admin',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: '6v6',
      },
      {
        clientId: c2._id,
        terrain: 'Court Padel 1',
        date: dateStr(-8),
        time: timeSlot(14),
        status: 'Consommée',
        price: 120,
        paymentStatus: 'Payée',
        paymentMethod: 'En ligne',
        paymentDate: new Date(),
        recordedBy: 'Admin',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: 'Padel',
      },
      {
        clientId: c3._id,
        terrain: 'Terrain 3 (7v7)',
        date: dateStr(-5),
        time: timeSlot(17),
        status: 'Absence',
        price: 200,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        recordedBy: 'Admin',
        canal: 'téléphone',
        isFree: false,
        type: 'Normale',
        category: '7v7',
      },
      {
        clientId: c4._id,
        terrain: 'Terrain 2 (6v6)',
        date: dateStr(-3),
        time: timeSlot(9),
        status: 'Annulée',
        price: 150,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        recordedBy: 'Admin',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: '6v6',
      },
      {
        clientId: c1._id,
        terrain: 'Terrain 1 (6v6)',
        date: dateStr(-1),
        time: timeSlot(20),
        status: 'Consommée',
        price: 150,
        paymentStatus: 'Payée',
        paymentMethod: 'Espèces',
        paymentDate: new Date(),
        recordedBy: 'Admin',
        canal: 'sur place',
        isFree: false,
        type: 'Abonnement',
        category: '6v6',
      },
      // ── En cours / futures (confirmées ou en attente) ──
      {
        clientId: c6._id,
        terrain: 'Court Padel 2',
        date: dateStr(0),   // aujourd'hui
        time: timeSlot(18),
        status: 'Confirmée',
        price: 120,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        recordedBy: 'Admin',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: 'Padel',
      },
      {
        clientId: c8._id,
        terrain: 'Terrain 1 (6v6)',
        date: dateStr(1),
        time: timeSlot(16),
        status: 'En attente',
        price: 150,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        recordedBy: null,
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: '6v6',
      },
      {
        clientId: c2._id,
        terrain: 'Terrain 3 (7v7)',
        date: dateStr(2),
        time: timeSlot(11),
        status: 'Confirmée',
        price: 200,
        paymentStatus: 'Payée',
        paymentMethod: 'En ligne',
        paymentDate: new Date(),
        recordedBy: 'Admin',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: '7v7',
      },
      {
        clientId: c4._id,
        terrain: 'Court Padel 1',
        date: dateStr(3),
        time: timeSlot(15),
        status: 'En attente',
        price: 120,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: 'Padel',
      },
      {
        clientId: c6._id,
        terrain: 'Terrain 2 (6v6)',
        date: dateStr(5),
        time: timeSlot(19),
        status: 'Confirmée',
        price: 0,
        paymentStatus: 'Payée',
        paymentMethod: 'Autre',
        paymentDate: new Date(),
        recordedBy: 'Admin',
        canal: 'sur place',
        isFree: true,
        type: 'Abonnement',
        category: '6v6',
      },
      {
        clientId: c8._id,
        terrain: 'Terrain 3 (7v7)',
        date: dateStr(7),
        time: timeSlot(10),
        status: 'En attente',
        price: 200,
        paymentStatus: 'Non payée',
        paymentMethod: 'En ligne',
        canal: 'web',
        isFree: false,
        type: 'Normale',
        category: '7v7',
      },
      {
        clientId: c1._id,
        terrain: 'Court Padel 2',
        date: dateStr(10),
        time: timeSlot(17),
        status: 'Confirmée',
        price: 120,
        paymentStatus: 'Non payée',
        paymentMethod: 'Espèces',
        recordedBy: 'Admin',
        canal: 'téléphone',
        isFree: false,
        type: 'Normale',
        category: 'Padel',
      },
    ];

    const reservations = [];
    for (const r of reservationsData) {
      const res = new Reservation(r);
      await res.save();
      reservations.push(res);
    }
    console.log(`📅 ${reservations.length} réservations créées`);

    // ═══════════════════════════════════════════════════════
    // 6. HISTORIQUE STATUTS RÉSERVATIONS
    // ═══════════════════════════════════════════════════════
    // Réservation 3 : En attente → Confirmée → Absence
    const res3 = reservations[2];
    await ReservationStatusHistory.insertMany([
      {
        reservationId: res3._id,
        oldStatus: 'En attente',
        newStatus: 'Confirmée',
        changedByType: 'ADMIN',
        changedByAdminId: adminIdStr,
        reason: 'Réservation confirmée par l\'admin.',
      },
      {
        reservationId: res3._id,
        oldStatus: 'Confirmée',
        newStatus: 'Absence',
        changedByType: 'SYSTEM',
        reason: 'Client absent au créneau réservé.',
      },
    ]);

    // Réservation 4 : En attente → Annulée
    const res4 = reservations[3];
    await ReservationStatusHistory.insertMany([
      {
        reservationId: res4._id,
        oldStatus: 'En attente',
        newStatus: 'Annulée',
        changedByType: 'CLIENT',
        changedByClientId: c4._id,
        reason: 'Annulation demandée par le client.',
      },
    ]);

    // Réservation 1 : En attente → Confirmée → Consommée
    const res1 = reservations[0];
    await ReservationStatusHistory.insertMany([
      {
        reservationId: res1._id,
        oldStatus: 'En attente',
        newStatus: 'Confirmée',
        changedByType: 'ADMIN',
        changedByAdminId: adminIdStr,
        reason: 'Paiement reçu.',
      },
      {
        reservationId: res1._id,
        oldStatus: 'Confirmée',
        newStatus: 'Consommée',
        changedByType: 'ADMIN',
        changedByAdminId: adminIdStr,
        reason: 'Créneau utilisé avec succès.',
      },
    ]);
    console.log('📋 Historique des statuts de réservation créé');

    // ═══════════════════════════════════════════════════════
    // 7. BLOCAGES DE TERRAINS (FieldBlocks)
    // ═══════════════════════════════════════════════════════
    const now = new Date();
    await FieldBlock.insertMany([
      {
        fieldId: t4._id, // Terrain 4 inactif — maintenance longue durée
        blockType: 'MAINTENANCE',
        startDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 8, 0),
        endDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14, 18, 0),
        reason: 'Rénovation complète du gazon synthétique.',
        createdByAdminId: adminUser?._id,
      },
      {
        fieldId: t1._id, // Terrain 1 — événement privé demain soir
        blockType: 'EVENT',
        startDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 20, 0),
        endDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 0),
        reason: 'Tournoi inter-entreprises organisé par ACME Corp.',
        createdByAdminId: adminUser?._id,
      },
      {
        fieldId: t5._id, // Padel 1 — usage privé ce week-end
        blockType: 'PRIVATE_USE',
        startDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 9, 0),
        endDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 13, 0),
        reason: 'Réservation privée pour un événement corporate.',
        createdByAdminId: adminUser?._id,
      },
      {
        fieldId: t3._id, // Terrain 3 — blocage temporaire
        blockType: 'TEMPORARY',
        startDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 14, 0),
        endDatetime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 16, 0),
        reason: 'Inspection technique programmée.',
        createdByAdminId: adminUser?._id,
      },
    ]);
    console.log('🚫 Blocages de terrains créés');

    // ═══════════════════════════════════════════════════════
    // 8. HISTORIQUE STATUTS TERRAINS (TerrainStatusHistory)
    // ═══════════════════════════════════════════════════════
    await TerrainStatusHistory.insertMany([
      {
        terrainId: t1._id,
        actionType: 'CREATED',
        comment: 'Terrain créé lors de l\'ouverture du complexe.',
        performedBy: 'Super Admin',
      },
      {
        terrainId: t4._id,
        actionType: 'CREATED',
        comment: 'Terrain créé lors de l\'ouverture du complexe.',
        performedBy: 'Super Admin',
      },
      {
        terrainId: t4._id,
        actionType: 'MAINTENANCE',
        comment: 'Mise en maintenance pour rénovation du gazon.',
        performedBy: 'Super Admin',
      },
      {
        terrainId: t4._id,
        actionType: 'INACTIVE',
        comment: 'Terrain rendu inactif pendant les travaux.',
        performedBy: 'Super Admin',
      },
      {
        terrainId: t1._id,
        actionType: 'BLOCK_CREATED',
        comment: 'Blocage créé pour événement tournoi inter-entreprises.',
        performedBy: 'Super Admin',
      },
    ]);
    console.log('📜 Historique des statuts de terrains créé');

    // ═══════════════════════════════════════════════════════
    // 9. PARAMÈTRES (Settings)
    // ═══════════════════════════════════════════════════════
    await Setting.insertMany([
      {
        key: 'opening_hours',
        value: {
          monday:    { open: '08:00', close: '23:00' },
          tuesday:   { open: '08:00', close: '23:00' },
          wednesday: { open: '08:00', close: '23:00' },
          thursday:  { open: '08:00', close: '23:00' },
          friday:    { open: '08:00', close: '00:00' },
          saturday:  { open: '07:00', close: '00:00' },
          sunday:    { open: '07:00', close: '22:00' },
        },
        description: 'Horaires d\'ouverture du complexe sportif.',
      },
      {
        key: 'max_absence_before_blacklist',
        value: 3,
        description: 'Nombre d\'absences consécutives avant mise sur liste noire.',
      },
      {
        key: 'booking_advance_days',
        value: 14,
        description: 'Nombre maximum de jours à l\'avance pour une réservation.',
      },
      {
        key: 'cancellation_deadline_hours',
        value: 2,
        description: 'Délai minimum (en heures) avant le créneau pour annuler sans pénalité.',
      },
      {
        key: 'complex_info',
        value: {
          name:    'PlanèteFoot Casablanca',
          address: '23 Bd Mohammed V, Casablanca 20000, Maroc',
          phone:   '+212 522 123 456',
          email:   'contact@planetefoot.ma',
          website: 'https://www.planetefoot.ma',
        },
        description: 'Informations générales du complexe.',
      },
      {
        key: 'payment_methods',
        value: ['Espèces', 'En ligne', 'Autre'],
        description: 'Méthodes de paiement acceptées.',
      },
    ]);
    console.log('⚙️  Paramètres créés');

    // ─── Résumé final ───────────────────────────────────────
    console.log('\n══════════════════════════════════════════════');
    console.log('✅  Seed terminé avec succès !');
    console.log('══════════════════════════════════════════════');
    console.log(`  Catégories  : ${categories.length}`);
    console.log(`  Terrains    : ${terrainDocs.length}`);
    console.log(`  Règles prix : 4 (dont 1 expirée)`);
    console.log(`  Clients     : ${clients.length}`);
    console.log(`  Réservations: ${reservations.length}`);
    console.log(`  Blocages    : 4`);
    console.log(`  Paramètres  : 6`);
    console.log('──────────────────────────────────────────────');
    console.log('  👤 Credentials clients (mot de passe uniforme):');
    clients.forEach(c => console.log(`     ${c.email}  /  Client@1234`));
    console.log('══════════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur pendant le seed :', err);
    process.exit(1);
  }
};

seed();
