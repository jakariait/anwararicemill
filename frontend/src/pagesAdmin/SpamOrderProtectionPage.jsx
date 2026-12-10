import SpamOrderProtection from '../component/componentAdmin/SpamOrderProtection.jsx';
import MobileNumberBlocklist from '../component/componentAdmin/MobileNumberBlocklist.jsx';
import useBreadcrumbStore from '#store/BreadcrumbStore.js';
import React, { useEffect } from 'react';
import RequirePermission from '#component/componentAdmin/RequirePermission.jsx';
import AbandonedCartsContainer from '#component/componentAdmin/AbandonedCartsContainer.jsx';

const SpamOrderProtectionPage = () => {
  const setBreadcrumb = useBreadcrumbStore((s) => s.setBreadcrumb);
  useEffect(() => {
    setBreadcrumb('SPAM ORDER PROTECTION', 'Configure Spam Order Protection');
  }, []);

  return (
    <RequirePermission permission="spam-order-protection">
      <div className={'flex flex-col gap-10'}>
        <SpamOrderProtection />
        <MobileNumberBlocklist />
      </div>
    </RequirePermission>
  );
};

export default SpamOrderProtectionPage;
