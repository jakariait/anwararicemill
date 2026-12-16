import TeamMembers from '../component/componentAdmin/TeamMembers.jsx';
import useBreadcrumbStore from '#store/BreadcrumbStore.js';
import React, { useEffect } from 'react';
import RequirePermission from '#component/componentAdmin/RequirePermission.jsx';

const TeamMembersPage = () => {
  const setBreadcrumb = useBreadcrumbStore((s) => s.setBreadcrumb);
  useEffect(() => {
    setBreadcrumb('TEAM MEMBERS', 'All Team Members');
  }, []);

  return (
    <RequirePermission permission="team_members">
      <TeamMembers />
    </RequirePermission>
  );
};

export default TeamMembersPage;
