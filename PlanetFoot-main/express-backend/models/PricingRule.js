import mongoose from 'mongoose';

const pricingRuleSchema = new mongoose.Schema({
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'SportCategory', required: true },
  priceAmount: { type: Number, required: true },
  currency: { type: String, default: 'MAD' },
  isActive: { type: Boolean, default: true },
  validFrom: { type: Date, default: Date.now },
  validTo: { type: Date, default: null },
  createdByAdminId: { type: String }, // Can be updated to ref 'User' if needed
}, { timestamps: true });

// Ensure only one active rule per category at a time
// This is more of a logic check in the route, but we could add an index if needed.

const PricingRule = mongoose.model('PricingRule', pricingRuleSchema);
export default PricingRule;
