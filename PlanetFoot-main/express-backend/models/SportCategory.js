import mongoose from 'mongoose';

const sportCategorySchema = new mongoose.Schema({
  code: { type: String, enum: ['FOOT_6V6', 'FOOT_7V7', 'PADEL'], required: true, unique: true },
  label: { type: String, required: true },
  description: { type: String },
  defaultDurationMinutes: { type: Number, default: 60 },
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number }
}, { timestamps: true });

const SportCategory = mongoose.model('SportCategory', sportCategorySchema);
export default SportCategory;
