const TeamMemberModel = require('../models/TeamMember');

const createTeamMember = async (teamMemberData) => {
  const teamMember = new TeamMemberModel(teamMemberData);
  return await teamMember.save();
};

const getTeamMembers = async () => {
  return await TeamMemberModel.find().sort({ order: 1, createdAt: -1 });
};

const getActiveTeamMembers = async () => {
  return await TeamMemberModel.find({ isActive: true }).sort({
    order: 1,
    createdAt: -1,
  });
};

const getTeamMemberById = async (id) => {
  return await TeamMemberModel.findById(id);
};

const updateTeamMember = async (id, teamMemberData) => {
  return await TeamMemberModel.findByIdAndUpdate(id, teamMemberData, {
    new: true,
    runValidators: true,
  });
};

const deleteTeamMember = async (id) => {
  return await TeamMemberModel.findByIdAndDelete(id);
};

module.exports = {
  createTeamMember,
  getTeamMembers,
  getActiveTeamMembers,
  getTeamMemberById,
  updateTeamMember,
  deleteTeamMember,
};
