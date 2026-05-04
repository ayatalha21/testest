import mongoose from 'mongoose';

const businessHourSchema = new mongoose.Schema({
  validFrom: { type: Date, required: true },
  validTo:   { type: Date, default: null }, // null means it's currently active or the latest pending
  schedule:  { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now }
});

const BusinessHour = mongoose.model('BusinessHour', businessHourSchema);
export default BusinessHour;
