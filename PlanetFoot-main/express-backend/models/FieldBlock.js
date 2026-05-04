import mongoose from 'mongoose';

const fieldBlockSchema = new mongoose.Schema({
  fieldId: { type: mongoose.Schema.Types.ObjectId, ref: 'Terrain', required: true },
  blockType: { type: String, enum: ['MAINTENANCE', 'EVENT', 'PRIVATE_USE', 'TEMPORARY'], required: true },
  startDatetime: { type: Date, required: true },
  endDatetime: { type: Date, required: true },
  reason: { type: String },
  createdByAdminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Assuming admins are in User table
}, { timestamps: true });

const FieldBlock = mongoose.model('FieldBlock', fieldBlockSchema);
export default FieldBlock;
