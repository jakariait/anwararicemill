const teamMemberService = require('../services/teamMemberService');
const fs = require('fs');
const path = require('path');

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

const notFound = (res) =>
  res.status(404).json({ success: false, message: 'Team member not found' });

const handleError = (res, error) => {
  if (error.name === 'CastError') {
    return res.status(404).json({ success: false, message: 'Team member not found' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: error.message });
  }
  return res.status(500).json({ success: false, message: error.message });
};

const createTeamMember = async (req, res) => {
  try {
    const { name, role, bio, isActive, order } = req.body;

    if (!name || !name.trim()) {
      unlinkImage(req.file?.filename);
      return res.status(400).json({ success: false, message: 'Team member name is required' });
    }
    if (!role || !role.trim()) {
      unlinkImage(req.file?.filename);
      return res.status(400).json({ success: false, message: 'Role is required' });
    }

    const teamMember = await teamMemberService.createTeamMember({
      name: name.trim(),
      role: role.trim(),
      bio: bio ? bio.trim() : '',
      image: req.file ? req.file.filename : '',
      isActive: isActive === 'true' || isActive === true,
      order: order ? Number(order) : 0,
    });

    return res.status(201).json({
      success: true,
      message: 'Team member added successfully',
      data: teamMember,
    });
  } catch (error) {
    unlinkImage(req.file?.filename);
    handleError(res, error);
  }
};

const getTeamMembers = async (req, res) => {
  try {
    const teamMembers = await teamMemberService.getTeamMembers();
    return res.status(200).json({ success: true, data: teamMembers });
  } catch (error) {
    handleError(res, error);
  }
};

const getActiveTeamMembers = async (req, res) => {
  try {
    const teamMembers = await teamMemberService.getActiveTeamMembers();
    return res.status(200).json({ success: true, data: teamMembers });
  } catch (error) {
    handleError(res, error);
  }
};

const getTeamMemberById = async (req, res) => {
  try {
    const teamMember = await teamMemberService.getTeamMemberById(req.params.id);
    if (!teamMember) {
      return notFound(res);
    }
    return res.status(200).json({ success: true, data: teamMember });
  } catch (error) {
    handleError(res, error);
  }
};

const updateTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, bio, isActive, order } = req.body;

    const existingTeamMember = await teamMemberService.getTeamMemberById(id);
    if (!existingTeamMember) {
      unlinkImage(req.file?.filename);
      return notFound(res);
    }

    const teamMemberData = {};

    if (name !== undefined) {
      if (!name.trim()) {
        unlinkImage(req.file?.filename);
        return res.status(400).json({ success: false, message: 'Team member name is required' });
      }
      teamMemberData.name = name.trim();
    }

    if (role !== undefined) {
      if (!role.trim()) {
        unlinkImage(req.file?.filename);
        return res.status(400).json({ success: false, message: 'Role is required' });
      }
      teamMemberData.role = role.trim();
    }

    if (bio !== undefined) {
      teamMemberData.bio = bio.trim();
    }

    if (isActive !== undefined) {
      teamMemberData.isActive = isActive === 'true' || isActive === true;
    }

    if (order !== undefined) {
      teamMemberData.order = Number(order) || 0;
    }

    const newImage = req.file ? req.file.filename : null;
    if (newImage) {
      teamMemberData.image = newImage;
    }

    const teamMember = await teamMemberService.updateTeamMember(id, teamMemberData);

    if (newImage && existingTeamMember.image !== newImage) {
      unlinkImage(existingTeamMember.image);
    }

    return res.status(200).json({
      success: true,
      message: 'Team member updated successfully',
      data: teamMember,
    });
  } catch (error) {
    unlinkImage(req.file?.filename);
    handleError(res, error);
  }
};

const deleteTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    const teamMember = await teamMemberService.deleteTeamMember(id);
    if (!teamMember) {
      return notFound(res);
    }

    unlinkImage(teamMember.image);
    return res.status(200).json({ success: true, message: 'Team member deleted successfully' });
  } catch (error) {
    handleError(res, error);
  }
};

module.exports = {
  createTeamMember,
  getTeamMembers,
  getActiveTeamMembers,
  getTeamMemberById,
  updateTeamMember,
  deleteTeamMember,
};
