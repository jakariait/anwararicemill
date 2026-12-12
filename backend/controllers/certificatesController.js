const certificatesService = require('../services/certificatesService');
const fs = require('fs');
const path = require('path');

// Remove an uploaded image from disk; missing files are ignored.
const unlinkImage = (filename) => {
  if (!filename) return;
  try {
    const imagePath = path.join(__dirname, '..', 'uploads', path.basename(filename));
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
  } catch (error) {
    console.error(`Failed to unlink image ${filename}:`, error.message);
  }
};

const parseValidTill = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const notFound = (res) =>
  res.status(404).json({ success: false, message: 'Certificate not found' });

const handleError = (res, error) => {
  if (error.name === 'CastError') {
    return res.status(404).json({ success: false, message: 'Certificate not found' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: error.message });
  }
  return res.status(500).json({ success: false, message: error.message });
};

const createCertificate = async (req, res) => {
  try {
    const { name, validTill } = req.body;

    if (!name || !name.trim()) {
      unlinkImage(req.files?.image?.[0]?.filename);
      return res.status(400).json({ success: false, message: 'Certificate name is required' });
    }

    const validTillDate = validTill ? parseValidTill(validTill) : null;
    if (!validTillDate) {
      unlinkImage(req.files?.image?.[0]?.filename);
      return res.status(400).json({ success: false, message: 'Valid validTill date is required' });
    }

    if (!req.files?.image?.length) {
      return res.status(400).json({ success: false, message: 'Certificate image is required' });
    }

    const certificate = await certificatesService.createCertificate({
      name: name.trim(),
      validTill: validTillDate,
      image: req.files.image[0].filename,
    });

    res.status(201).json({ success: true, message: 'Certificate created successfully', data: certificate });
  } catch (error) {
    // Clean up the uploaded file so a failed create leaves no orphans
    unlinkImage(req.files?.image?.[0]?.filename);
    handleError(res, error);
  }
};

const getCertificates = async (req, res) => {
  try {
    const certificates = await certificatesService.getCertificates();
    res.status(200).json({ success: true, data: certificates });
  } catch (error) {
    handleError(res, error);
  }
};

const getCertificateById = async (req, res) => {
  try {
    const certificate = await certificatesService.getCertificateById(req.params.id);
    if (!certificate) {
      return notFound(res);
    }
    res.status(200).json({ success: true, data: certificate });
  } catch (error) {
    handleError(res, error);
  }
};

const updateCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, validTill } = req.body;
    const certificateData = {};

    const existingCertificate = await certificatesService.getCertificateById(id);
    if (!existingCertificate) {
      unlinkImage(req.files?.image?.[0]?.filename);
      return notFound(res);
    }

    if (name !== undefined) {
      if (!name.trim()) {
        unlinkImage(req.files?.image?.[0]?.filename);
        return res.status(400).json({ success: false, message: 'Certificate name is required' });
      }
      certificateData.name = name.trim();
    }

    if (validTill !== undefined) {
      const validTillDate = parseValidTill(validTill);
      if (!validTillDate) {
        unlinkImage(req.files?.image?.[0]?.filename);
        return res.status(400).json({ success: false, message: 'Valid validTill date is required' });
      }
      certificateData.validTill = validTillDate;
    }

    const newImage = req.files?.image?.[0]?.filename;
    if (newImage) {
      certificateData.image = newImage;
    }

    const certificate = await certificatesService.updateCertificate(id, certificateData);

    // The old image is unlinked only after the new one is saved
    if (newImage && existingCertificate.image !== newImage) {
      unlinkImage(existingCertificate.image);
    }

    res.status(200).json({ success: true, message: 'Certificate updated successfully', data: certificate });
  } catch (error) {
    unlinkImage(req.files?.image?.[0]?.filename);
    handleError(res, error);
  }
};

const deleteCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const certificate = await certificatesService.deleteCertificate(id);
    if (!certificate) {
      return notFound(res);
    }

    unlinkImage(certificate.image);
    res.status(200).json({ success: true, message: 'Certificate deleted successfully' });
  } catch (error) {
    handleError(res, error);
  }
};

module.exports = {
  createCertificate,
  getCertificates,
  getCertificateById,
  updateCertificate,
  deleteCertificate,
};
