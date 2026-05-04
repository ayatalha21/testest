import mongoose from 'mongoose';

const reservationStatusHistorySchema = new mongoose.Schema({
  reservationId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Reservation', 
    required: true 
  },
  oldStatus: { 
    type: String, 
    required: true 
  },
  newStatus: { 
    type: String, 
    required: true 
  },
  changedByType: { 
    type: String, 
    enum: ['CLIENT', 'ADMIN', 'SYSTEM'], 
    required: true 
  },
  changedByAdminId: { 
    type: String 
  },
  changedByClientId: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reason: { 
    type: String 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

const ReservationStatusHistory = mongoose.model('ReservationStatusHistory', reservationStatusHistorySchema);
export default ReservationStatusHistory;
