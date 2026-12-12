import { useEffect } from 'react';
import useBreadcrumbStore from '@/store/BreadcrumbStore.js';
import RequirePermission from '@/component/componentAdmin/RequirePermission.jsx';
import CertificatesAdmin from '@/component/componentAdmin/CertificatesAdmin.jsx';

const CertificatesAdminPage = () => {
  const setBreadcrumb = useBreadcrumbStore((s) => s.setBreadcrumb);
  useEffect(() => {
    setBreadcrumb('CERTIFICATES', 'Manage Certificates');
  }, [setBreadcrumb]);

  return (
    <RequirePermission permission="certificates">
      <div className="flex min-h-0 flex-1 flex-col">
        <CertificatesAdmin />
      </div>
    </RequirePermission>
  );
};

export default CertificatesAdminPage;
