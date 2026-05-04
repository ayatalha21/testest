import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  clientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  fieldId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Terrain', 
    required: true 
  },
  subscriptionType: { 
    type: String, 
    enum: ['WEEKLY', 'MONTHLY', 'CUSTOM'], 
    required: true 
  },
  weekday: { 
    type: Number, 
    required: true,
    min: 1,
    max: 7
  },
  startTime: { 
    type: String, 
    required: true 
  }, // "HH:mm"
  endTime: { 
    type: String, 
    required: true 
  }, // "HH:mm"
  startDate: { 
    type: String, 
    required: true 
  }, // "YYYY-MM-DD"
  endDate: { 
    type: String, 
    required: true 
  }, // "YYYY-MM-DD"
  sessionLimit: { 
    type: Number, 
    default: null 
  },
  sessionsUsed: { 
    type: Number, 
    default: 0 
  },
  priceTotal: { 
    type: Number, 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['ACTIVE', 'CLOSED', 'EXPIRED'], 
    default: 'ACTIVE' 
  },
  createdByAdminId: { 
    type: String 
  }
}, { timestamps: true });

const Subscription = mongoose.model('Subscription', subscriptionSchema);
export default Subscription;
