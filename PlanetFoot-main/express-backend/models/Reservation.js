import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  terrain: { type: String, required: true }, // e.g., 'Terrain 1 (6v6)'
  date: { type: String, required: true }, // YYYY-MM-DD
  time: { type: String, required: true }, // HH:mm - HH:mm
  status: { type: String, enum: ['En attente', 'Confirmée', 'Annulée', 'Consommée', 'Absence'], default: 'En attente' },
  price: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['Non payée', 'Payée'], default: 'Non payée' },
  paymentMethod: { type: String, enum: ['Espèces', 'En ligne', 'Autre'], default: 'Espèces' },
  paymentDate: { type: Date },
  recordedBy: { type: String },
  canal: { type: String, enum: ['web', 'sur place', 'téléphone', 'autre'], default: 'web' },
  reservationCode: { type: String, unique: true },
  isFree: { type: Boolean, default: false },
  type: { type: String, enum: ['Normale', 'Abonnement'], default: 'Normale' },
  category: { type: String, enum: ['6v6', '7v7', 'Padel'], default: '6v6' }
}, { timestamps: true });

// Generate unique code before saving
reservationSchema.pre('save', function(next) {
  if (!this.reservationCode) {
    this.reservationCode = 'PF-' + Math.random().toString(36).substr(2, 6).toUpperCase();
  }
  next();
});

const Reservation = mongoose.model('Reservation', reservationSchema);
export default Reservation;
