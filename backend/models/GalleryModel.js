const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema(
  {
    image: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: '',
    },
    showOnHomePage: {
      type: Boolean,
      default: true,
      index: true,
    },
    tags: [{
      type: String,
      trim: true,
    }],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

gallerySchema.index({ tags: 1 });
gallerySchema.index({ createdAt: -1 });

const GalleryModel = mongoose.model('Gallery', gallerySchema);

module.exports = GalleryModel;