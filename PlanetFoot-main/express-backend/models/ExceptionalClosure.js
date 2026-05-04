import mongoose from 'mongoose';

const exceptionalClosureSchema = new mongoose.Schema({
  date: { type: String, required: true },          // YYYY-MM-DD
  closureType: {
    type: String,
    enum: ['FULL_DAY', 'PARTIAL'],
    required: true,
  },
  startTime: { type: String, default: null },       // HH:mm (si PARTIAL)
  endTime:   { type: String, default: null },       // HH:mm (si PARTIAL)
  reason:    { type: String, maxlength: 200 },
  createdByAdminId: { type: String },
}, { timestamps: true });

const ExceptionalClosure = mongoose.model('ExceptionalClosure', exceptionalClosureSchema);
export default ExceptionalClosure;
