import mongoose from 'mongoose';

const terrainStatusHistorySchema = new mongoose.Schema({
  terrainId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Terrain', 
    required: true 
  },
  actionType: { 
    type: String, 
    enum: ['ACTIVE', 'INACTIVE', 'BLOCKED', 'MAINTENANCE', 'CREATED', 'BLOCK_CREATED', 'BLOCK_UPDATED', 'BLOCK_DELETED', 'BLOCK_CREATED_RESOLVED'], 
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

const TerrainStatusHistory = mongoose.model('TerrainStatusHistory', terrainStatusHistorySchema);
export default TerrainStatusHistory;
