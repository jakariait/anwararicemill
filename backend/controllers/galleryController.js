const GalleryService = require('../services/galleryService');

const createGallery = async (req, res) => {
  try {
    if (!req.files || !req.files.image) {
      return res.status(400).json({ message: 'Image file is required' });
    }

    const fileName = req.files.image[0].filename;
    const showOnHomePage = req.body.showOnHomePage !== undefined ? req.body.showOnHomePage === 'true' : true;
    const tags = req.body.tags ? req.body.tags.split(',').map(t => t.trim()).filter(t => t) : [];
    const title = req.body.title || '';

    const gallery = await GalleryService.createGallery(fileName, showOnHomePage, tags, title);
    res.status(201).json({
      success: true,
      data: gallery,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error });
  }
};

const getAllGalleries = async (req, res) => {
  try {
    const { showOnHomePage, tag } = req.query;
    const filter = {};
    if (showOnHomePage !== undefined) {
      filter.showOnHomePage = showOnHomePage === 'true';
    }
    if (tag) {
      filter.tag = tag;
    }
    const galleries = await GalleryService.getAllGalleries(filter);
    return res.status(200).json({
      success: true,
      data: galleries,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getGalleryById = async (req, res) => {
  try {
    const { id } = req.params;
    const gallery = await GalleryService.getGalleryById(id);
    if (!gallery) {
      return res.status(404).json({ message: 'Gallery not found' });
    }
    return res.status(200).json({
      success: true,
      data: gallery,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateGallery = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = {};

    if (req.body.showOnHomePage !== undefined) {
      updateData.showOnHomePage = req.body.showOnHomePage === 'true';
    }
    if (req.body.tags !== undefined) {
      updateData.tags = req.body.tags.split(',').map(t => t.trim()).filter(t => t);
    }
    if (req.body.title !== undefined) {
      updateData.title = req.body.title;
    }

    const updatedGallery = await GalleryService.updateGallery(id, updateData);
    if (!updatedGallery) {
      return res.status(404).json({ message: 'Gallery not found' });
    }
    return res.status(200).json({
      success: true,
      data: updatedGallery,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateGalleryImage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.files || !req.files.image) {
      return res.status(400).json({ message: 'Image file is required' });
    }
    const fileName = req.files.image[0].filename;
    const updatedGallery = await GalleryService.updateGalleryImage(id, fileName);
    if (!updatedGallery) {
      return res.status(404).json({ message: 'Gallery not found' });
    }
    return res.status(200).json({
      success: true,
      data: updatedGallery,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteGallery = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedGallery = await GalleryService.deleteGallery(id);
    if (!deletedGallery) {
      return res.status(404).json({ message: 'Gallery not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'Gallery deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getActiveGalleriesForHome = async (req, res) => {
  try {
    const galleries = await GalleryService.getActiveGalleriesForHome();
    return res.status(200).json({
      success: true,
      data: galleries,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getAllTags = async (req, res) => {
  try {
    const tags = await GalleryService.getAllTags();
    return res.status(200).json({
      success: true,
      data: tags,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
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