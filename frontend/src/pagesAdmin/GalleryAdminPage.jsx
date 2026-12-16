import { useEffect } from 'react';
import useBreadcrumbStore from '@/store/BreadcrumbStore.js';
import RequirePermission from '@/component/componentAdmin/RequirePermission.jsx';
import GalleryAdmin from '@/component/componentAdmin/GalleryAdmin.jsx';

const GalleryAdminPage = () => {
  const setBreadcrumb = useBreadcrumbStore((s) => s.setBreadcrumb);
  useEffect(() => {
    setBreadcrumb('GALLERY', 'Manage Gallery Images');
  }, [setBreadcrumb]);

  return (
    <RequirePermission permission="gallery">
      <div className="flex min-h-0 flex-1 flex-col">
        <GalleryAdmin />
      </div>
    </RequirePermission>
  );
};

export default GalleryAdminPage;
