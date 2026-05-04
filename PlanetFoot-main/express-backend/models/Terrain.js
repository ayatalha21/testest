import mongoose from 'mongoose';

const terrainSchema = new mongoose.Schema({
  terrainId: { type: String, unique: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'SportCategory', required: true },
  internalName: { type: String, required: true },
  displayName: { type: String },
  status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  isBookable: { type: Boolean, default: true },
  locationNote: { type: String }
}, { timestamps: true });

terrainSchema.pre('save', async function(next) {
  if (!this.terrainId) {
    let uniqueId;
    let isUnique = false;
    while (!isUnique) {
      // Generate a random 4-digit number
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      uniqueId = `TR-${randomNum}`;
      const existing = await this.constructor.findOne({ terrainId: uniqueId });
      if (!existing) {
        isUnique = true;
      }
    }
    this.terrainId = uniqueId;
  }
  next();
});

const Terrain = mongoose.model('Terrain', terrainSchema);
export default Terrain;
