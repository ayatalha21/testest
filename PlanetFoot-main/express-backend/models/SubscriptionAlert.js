import mongoose from 'mongoose';

const subscriptionAlertSchema = new mongoose.Schema({
  subscriptionId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Subscription', 
    required: true 
  },
  alertType: { 
    type: String, 
    enum: ['NEAR_END', 'LIMIT_REACHED', 'EXPIRED'], 
    required: true 
  },
  isRead: { 
    type: Boolean, 
    default: false 
  },
  triggeredAt: {
    type: Date,
    default: Date.now
  }
});

const SubscriptionAlert = mongoose.model('SubscriptionAlert', subscriptionAlertSchema);
export default SubscriptionAlert;
