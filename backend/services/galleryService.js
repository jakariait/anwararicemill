const fs = require('fs');
const path = require('path');
const GalleryModel = require('../models/GalleryModel');

const uploadsDir = path.join(__dirname, '../uploads');

const deleteOldFile = (filename) => {
  if (filename) {
    const filePath = path.join(uploadsDir, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

const createGallery = async (image, showOnHomePage = true, tags = [], title = '') => {
  return await GalleryModel.create({ image, showOnHomePage, tags, title });
};

const getAllGalleries = async (filter = {}) => {
  const query = {};
  if (filter.showOnHomePage !== undefined) {
    query.showOnHomePage = filter.showOnHomePage;
  }
  if (filter.tag) {
    query.tags = filter.tag;
  }
  return await GalleryModel.find(query).sort({ createdAt: -1 });
};

const getGalleryById = async (id) => {
  return await GalleryModel.findById(id);
};

const updateGallery = async (id, updateData) => {
  return await GalleryModel.findByIdAndUpdate(id, updateData, { new: true });
};

const updateGalleryImage = async (id, newImage) => {
  const gallery = await GalleryModel.findById(id);
  if (!gallery) return null;
  deleteOldFile(gallery.image);
  gallery.image = newImage;
  return await gallery.save();
};

const deleteGallery = async (id) => {
  const gallery = await GalleryModel.findById(id);
  if (gallery && gallery.image) {
    deleteOldFile(gallery.image);
  }
  return await GalleryModel.findByIdAndDelete(id);
};

const getActiveGalleriesForHome = async () => {
  return await GalleryModel.find({ showOnHomePage: true }).sort({ createdAt: -1 });
};

const getAllTags = async () => {
  const galleries = await GalleryModel.find({}, { tags: 1, _id: 0 });
  const allTags = galleries.flatMap(g => g.tags || []);
  return [...new Set(allTags)];
};

module.exports = {
  createGallery,
  getAllGalleries,
  getGalleryById,
  updateGallery,
  updateGalleryImage,
  deleteGallery,
  getActiveGalleriesForHome,
  getAllTags,
};