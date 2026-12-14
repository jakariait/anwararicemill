import { useEffect } from 'react';
import CarouselStore from '../store/CarouselStore.js';
import FeatureStore from '../store/FeatureStore.js';
import useProductStore from '../store/useProductStore.js';
import Feature from '../component/componentGeneral/Feature.jsx';
import Hero from '../component/componentGeneral/Hero.jsx';
import Certificate from '#component/componentGeneral/Certificate.jsx';
import Gallery from '#component/componentGeneral/Gallery.jsx';
import WhyAnowara from '#component/componentGeneral/WhyAnowara.jsx';
import Category from '#component/componentGeneral/Category.jsx';
import HomePageProducts from '#component/componentGeneral/HomePageProducts.jsx';
import ProductionProcess from '#component/componentGeneral/ProductionProcess.jsx';

const HomePage = () => {
  const { CarouselStoreListRequest } = CarouselStore();
  const { FeatureStoreListRequest } = FeatureStore();
  const { fetchHomeProducts } = useProductStore();

  useEffect(() => {
    CarouselStoreListRequest();
    FeatureStoreListRequest();
    fetchHomeProducts();
  }, []);

  return (
    <>
      <Hero />
      <WhyAnowara />
      <ProductionProcess />
      <Category />
      <HomePageProducts />
      <Gallery
        showOnHome
        maxItems={6}
        showFilter={true}
        showTags={true}
        viewAllUrl="/gallery"
        viewAllText="View All Gallery"
      />
      <Certificate />
    </>
  );
};

export default HomePage;
