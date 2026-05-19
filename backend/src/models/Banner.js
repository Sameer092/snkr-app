import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    subtitle: String,
    image: { url: String, publicId: String },
    mobileImage: { url: String, publicId: String },
    link: String,
    type: { type: String, enum: ['hero', 'promotional', 'brand', 'collection'], default: 'hero' },
    position: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    startsAt: Date,
    endsAt: Date,
  },
  { timestamps: true },
);

export const Banner = mongoose.model('Banner', bannerSchema);
