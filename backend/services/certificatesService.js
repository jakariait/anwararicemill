const CertificateModel = require('../models/CertificatesModel');

const createCertificate = async (certificateData) => {
  const certificate = new CertificateModel(certificateData);
  return await certificate.save();
};

const getCertificates = async () => {
  return await CertificateModel.find().sort({ validTill: 1 });
};

const getCertificateById = async (id) => {
  return await CertificateModel.findById(id);
};

const updateCertificate = async (id, certificateData) => {
  return await CertificateModel.findByIdAndUpdate(id, certificateData, {
    new: true,
    runValidators: true,
  });
};

const deleteCertificate = async (id) => {
  return await CertificateModel.findByIdAndDelete(id);
};

module.exports = {
  createCertificate,
  getCertificates,
  getCertificateById,
  updateCertificate,
  deleteCertificate,
};
