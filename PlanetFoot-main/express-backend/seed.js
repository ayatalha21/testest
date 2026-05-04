import mongoose from 'mongoose';
import User from './models/User.js';
import Reservation from './models/Reservation.js';
import StatusHistory from './models/StatusHistory.js';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

const clients = [
  {
    fullName: "Amine El Amrani",
    email: "amine@example.com",
    phone: "0612345678",
    password: "password123",
    dob: "1992-05-15",
    gender: "M",
    absenceCount: 0,
    isBlacklisted: false,
    isActive: true
  },
  {
    fullName: "Youssef Bennani",
    email: "youssef@example.com",
    phone: "0622334455",
    password: "password123",
    dob: "1988-11-20",
    gender: "M",
    absenceCount: 2,
    isBlacklisted: false,
    isActive: true
  },
  {
    fullName: "Sara Mansouri",
    email: "sara@example.com",
    phone: "0677889900",
    password: "password123",
    dob: "1995-03-10",
    gender: "F",
    absenceCount: 0,
    isBlacklisted: true,
    blacklistReason: "Absences répétées sans préavis",
    isActive: true
  },
  {
    fullName: "Hamza Tazi",
    email: "hamza@example.com",
    phone: "0655443322",
    password: "password123",
    dob: "1990-07-25",
    gender: "M",
    absenceCount: 0,
    isBlacklisted: false,
    isActive: false
  },
  {
    fullName: "Mehdi Alami",
    email: "mehdi@example.com",
    phone: "0644112233",
    password: "password123",
    dob: "1993-09-12",
    gender: "M",
    absenceCount: 1,
    isBlacklisted: false,
    isActive: true
  }
];

const terrains = ["Terrain 1", "Terrain 2", "Terrain 3"];
const categories = ["6v6", "7v7", "Padel"];
const statuses = ["Confirmée", "Consommée", "Annulée", "En attente", "Absence"];
const types = ["Normale", "Abonnement"];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB for seeding...");

    // Drop collections to clear indexes and data
    try {
      await mongoose.connection.db.dropCollection('users');
      await mongoose.connection.db.dropCollection('reservations');
      await mongoose.connection.db.dropCollection('statushistories');
      console.log("Collections dropped.");
    } catch (e) {
      console.log("Collections were already empty or didn't exist.");
    }

    // Create Clients
    const createdClients = await User.insertMany(clients);
    console.log(`${createdClients.length} clients created.`);

    // Create Reservations
    let reservationCount = 0;
    const now = new Date();

    for (const client of createdClients) {
      const numRes = Math.floor(Math.random() * 5) + 15;
      
      for (let i = 0; i < numRes; i++) {
        const date = new Date();
        date.setDate(now.getDate() - (Math.floor(Math.random() * 60)));
        
        const resDate = date.toISOString().split('T')[0];
        const resTime = `${17 + Math.floor(Math.random() * 5)}:00 - ${18 + Math.floor(Math.random() * 5)}:00`;
        
        await Reservation.create({
          clientId: client._id,
          reservationCode: `PF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          type: types[Math.floor(Math.random() * types.length)],
          category: categories[Math.floor(Math.random() * categories.length)],
          terrain: terrains[Math.floor(Math.random() * terrains.length)],
          date: resDate,
          time: resTime,
          status: statuses[Math.floor(Math.random() * statuses.length)],
          paymentStatus: Math.random() > 0.3 ? "Payée" : "Non payée",
          isFree: Math.random() > 0.95,
          price: 400
        });
        reservationCount++;
      }

      if (client.isBlacklisted) {
        await StatusHistory.create({
          clientId: client._id,
          actionType: 'BLACKLIST',
          comment: client.blacklistReason,
          performedBy: 'Administrateur'
        });
      }
      if (!client.isActive) {
        await StatusHistory.create({
          clientId: client._id,
          actionType: 'DEACTIVATE',
          comment: "Compte désactivé suite à la demande du client.",
          performedBy: 'Administrateur'
        });
      }
      
      await StatusHistory.create({
        clientId: client._id,
        actionType: 'ACTIVATE',
        comment: "Initialisation du compte lors de l'inscription.",
        performedBy: 'Système'
      });
    }

    console.log(`${reservationCount} reservations created.`);
    console.log("Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Seeding error:", error);
    process.exit(1);
  }
}

seed();
