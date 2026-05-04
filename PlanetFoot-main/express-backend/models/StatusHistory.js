import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema({
  clientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  actionType: { 
    type: String, 
    enum: ['BLACKLIST', 'UNBLACKLIST', 'ACTIVATE', 'DEACTIVATE', 'AUTO_BLACKLIST'], 
    required: true 
  },
  comment: { 
    type: String, 
    required: true 
  },
  performedBy: { 
    type: String, 
    default: 'Admin' 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

const StatusHistory = mongoose.model('StatusHistory', statusHistorySchema);
export default StatusHistory;
