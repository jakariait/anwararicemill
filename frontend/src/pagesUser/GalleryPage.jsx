import React from 'react';
import Gallery from '@/component/componentGeneral/Gallery.jsx';

const GalleryPage = () => {
  return (
    <div className="bg-[#f5f9ec] min-h-[calc(100vh-200px)]">
      <Gallery
        showFilter={true}
        showTags={true}
        masonry={true}
        showTitle={true}
      />
    </div>
  );
};

export default GalleryPage;
