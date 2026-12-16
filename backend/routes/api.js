const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');

const generalInfoController = require('../controllers/GeneralInfoController');
const newsletterController = require('../controllers/NewsLetterController');
const CarouselController = require('../controllers/CarouselController');
const featureImageController = require('../controllers/FeatureImageController');
const trustController = require('../controllers/TrustController');
const colorController = require('../controllers/ColorController');
const socialMediaLinkController = require('../controllers/SocialMediaLinkController');
const contactController = require('../controllers/ContactController');
const AdminController = require('../controllers/AdminController');
const categoryController = require('../controllers/categoryController');
const subCategoryController = require('../controllers/subCategoryController');
const childCategoryController = require('../controllers/childCategoryController');
const flagController = require('../controllers/flagController');
const productController = require('../controllers/productController');
const productReviewController = require('../controllers/productReviewController');
const userController = require('../controllers/userController');
const cartController = require('../controllers/cartController');
const wishlistController = require('../controllers/wishlistController');
const shippingController = require('../controllers/ShippingController');
const freeDeliveryController = require('../controllers/FreeDeliveryController');
const couponController = require('../controllers/CouponController');
const VatPercentageController = require('../controllers/VatPercentageController');
const orderController = require('../controllers/orderController');
const orderSpamProtectionController = require('../controllers/OrderSpamProtectionController');
const bkashController = require('../controllers/bkashController');
const PageContentController = require('../controllers/PageContentController');
const FaqController = require('../controllers/FaqController');
const MarqueeController = require('../controllers/MarqueeController');
const metaController = require('../controllers/metaController');
const abandonedCartController = require('../controllers/abandonedCartController');
const GoogleTagManagerController = require('../controllers/GoogleTagManagerController');
const bkashConfigController = require('../controllers/bkashConfigController');
const SteadfastConfigController = require('../controllers/SteadfastConfigController');
const blogController = require('../controllers/BlogController');
const PassWordResetController = require('../controllers/PassWordResetController');
const pathaoController = require('../controllers/pathaoController');
const pathaoConfigController = require('../controllers/pathaoConfigController');
const productOptionController = require('../controllers/ProductOptionController');
const customerFeedbackController = require('../controllers/customerFeedbackController');
const brandController = require('../controllers/brandController');
const certificatesController = require('../controllers/certificatesController');
const productQuestionController = require('../controllers/productQuestionController');
const galleryController = require('../controllers/galleryController');
const teamMemberController = require('../controllers/teamMemberController');

const { handleCourierCheck, getDynamicCourierStatus } = require('../controllers/courierController');
const cacheMiddleware = require('../middlewares/redisCacheMiddleware');
const {
  createSteadfastOrder,
  getSteadfastOrderStatusByInvoice,
  bulkCreateSteadfastOrder,
} = require('../controllers/steadfastController');

const { getMetaCatalog } = require('../controllers/metaCatalogController');

// Admin
const { adminProtect } = require('../middlewares/authAdminMiddleware');
const checkPermission = require('../middlewares/checkPermissionMiddleware');

const { authenticateToken } = require('../middlewares/authenticateToken');

// User
const { userProtect } = require('../middlewares/authUserMiddleware');
const { authenticateUserToken } = require('../middlewares/authinticateUserToken');

require('dotenv').config();

const router = express.Router();

// Rate limiters
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    message: 'Too many login attempts, please try again after 15 minutes',
  },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    message: 'Too many admin login attempts, please try again after 15 minutes',
  },
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: {
    message: 'Too many password reset attempts, please try again after 15 minutes',
  },
});

const trackOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    message: 'Too many order tracking attempts, please try again after 15 minutes',
  },
});

// Set Up Multer Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'), // Ensure files are saved in the 'uploads' folder
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.random().toString(36).substring(2, 8);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, JPG, WebP and SVG are allowed.'), false);
  }
};

const multerUpload = multer({ storage, fileFilter });
const upload = multerUpload.fields([
  {
    name: 'PrimaryLogo',
    maxCount: 1,
  },
  {
    name: 'SecondaryLogo',
    maxCount: 1,
  },
  {
    name: 'Favicon',
    maxCount: 1,
  },
  {
    name: 'imgSrc',
    maxCount: 1,
  },
  {
    name: 'categoryIcon',
    maxCount: 1,
  },
  {
    name: 'categoryBanner',
    maxCount: 1,
  },
  {
    name: 'thumbnailImage',
    maxCount: 1,
  },
  {
    name: 'images',
    maxCount: 10,
  },
  {
    name: 'variantImages',
    maxCount: 50,
  },
  {
    name: 'userImage',
    maxCount: 1,
  },
  {
    name: 'customerImage',
    maxCount: 1,
  },
  {
    name: 'logo',
    maxCount: 1,
  },
  {
    name: 'image',
    maxCount: 1,
  },
]);

const uploadSingle = multerUpload.single('image');

//   Routes for General Information
router.get('/getGeneralInfo', generalInfoController.getGeneralInfo);

router.post(
  '/updateGeneralInfo',
  adminProtect,
  checkPermission('general_info'),
  upload,
  generalInfoController.generalInfoUpdate
);

router.delete(
  '/deleteGeneralInfo',
  adminProtect,
  checkPermission('general_info'),

  generalInfoController.deleteGeneralInfo
);

//   Routes for Newsletter Subscription
router.post('/subscribe', newsletterController.subscribe);
router.get(
  '/subscribers',
  adminProtect,
  checkPermission('subscribed_users'),
  newsletterController.getSubscription
);
router.delete(
  '/delete-subscriber',
  adminProtect,
  checkPermission('subscribed_users'),
  newsletterController.deleteSubscriber
);

//  Routes for Carousel
router.post(
  '/createcarousel',
  upload,
  adminProtect,
  checkPermission('sliders-banners'),
  CarouselController.createCarousel
);
router.get('/getallcarousel', CarouselController.getAllCarousel);
router.patch(
  '/updatecarousel/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  CarouselController.updateCarouselLink
);
router.delete(
  '/deletebyidcarousel/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  CarouselController.deleteByIdCarousel
);

// Routes for Feature Images
router.post(
  '/feature-images/create',
  upload,
  adminProtect,
  checkPermission('sliders-banners'),
  featureImageController.createFeatureImage
);
router.get('/feature-images', featureImageController.getAllFeatureImages);
router.get(
  '/feature-images/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  featureImageController.getFeatureImageById
);
router.put(
  '/feature-images/:id',
  upload,
  adminProtect,
  checkPermission('sliders-banners'),
  featureImageController.updateFeatureImage
);
router.delete(
  '/feature-images/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  featureImageController.deleteFeatureImage
);

// Routes for Trust Badges
router.post(
  '/trusts/create',
  adminProtect,
  checkPermission('sliders-banners'),
  trustController.createTrustBadge
);
router.get('/trusts', trustController.getAllTrustBadges);
router.get(
  '/trusts/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  trustController.getTrustBadgeById
);
router.put(
  '/trusts/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  trustController.updateTrustBadge
);
router.delete(
  '/trusts/:id',
  adminProtect,
  checkPermission('sliders-banners'),
  trustController.deleteTrustBadge
);

// Routes for Colors
router.get('/colors', colorController.getColors);
router.put(
  '/colors',
  adminProtect,
  checkPermission('website_theme_color'),
  colorController.updateColor
);

// Routes for Social Media Link
router.get('/socialmedia', socialMediaLinkController.getSocialMedia);
router.put(
  '/socialmedia',
  adminProtect,
  checkPermission('social_media_link'),
  socialMediaLinkController.updateSocialMedia
);

// Routes for Contact Us Form
router.post('/contacts', contactController.createContact);
router.get(
  '/contacts',
  adminProtect,
  checkPermission('contact_request'),
  contactController.getAllContacts
);
router.get(
  '/contacts/:id',
  adminProtect,
  checkPermission('contact_request'),
  contactController.getContactById
);
router.put(
  '/contacts/:id',
  adminProtect,
  checkPermission('contact_request'),
  contactController.updateContact
);
router.delete(
  '/contacts/:id',
  adminProtect,
  checkPermission('contact_request'),
  contactController.deleteContact
);

// Admin Login route
router.post('/admin/login', adminLoginLimiter, AdminController.loginAdmin);
router.get('/admin/me', authenticateToken, AdminController.getLoggedInAdmin);

// CRUD routes for Admin User
router.post(
  '/admin/create',
  adminProtect,
  checkPermission('admin-users'),
  AdminController.createAdmin
);
router.get(
  '/admin/getall',
  adminProtect,
  checkPermission('admin-users'),
  AdminController.getAllAdmins
);
router.get(
  '/admin/:id',
  adminProtect,
  checkPermission('admin-users'),
  AdminController.getAdminById
);
router.put('/admin/:id', adminProtect, checkPermission('admin-users'), AdminController.updateAdmin);
router.delete(
  '/admin/:id',
  adminProtect,
  checkPermission('admin-users'),
  AdminController.deleteAdmin
);

// User Login Route

// 🚀 Public Routes
router.post('/login', loginLimiter, userController.loginUser); // User login (email/phone and password)
router.post('/register', userController.createUser); // Create a new user

// 🚀 Protected Routes (Requires Authentication)
router.get('/profile', userProtect, userController.getLoggedInUser); // Get logged-in user's profile
router.put('/profile', userProtect, upload, userController.updateUser);
router.put('/request-deletion', userProtect, userController.requestAccountDeletion);
router.patch('/change-password', userProtect, userController.changePassword);

// Admin Protected Routes
router.get(
  '/getAllUsers',
  adminProtect,
  checkPermission('view_customers'),
  userController.getAllUsers
);
router.get(
  '/getUserById/:id',
  adminProtect,
  checkPermission('view_customers'),
  userController.getUserById
);
router.delete(
  '/deleteUser/:id',
  adminProtect,
  checkPermission('delete_customers'),
  userController.deleteUser
);

// CRUD routes for Products Category
router.get('/category', categoryController.getCategories);
router.get('/category/:id', categoryController.getCategoryById);
router.post(
  '/category/',
  adminProtect,
  checkPermission('category'),
  upload,
  categoryController.createCategory
);
router.put(
  '/category/:id',
  adminProtect,
  checkPermission('category'),
  upload,
  categoryController.updateCategory
);
router.delete(
  '/category/:id',
  adminProtect,
  checkPermission('category'),
  categoryController.deleteCategory
);

// Define routes for subcategories
router.get('/sub-category', subCategoryController.getAllSubCategories);
router.get('/sub-category/:id', subCategoryController.getSubCategoryById);
router.post(
  '/sub-category',
  adminProtect,
  checkPermission('sub_category'),
  upload,
  subCategoryController.createSubCategory
);
router.put(
  '/sub-category/:id',
  adminProtect,
  checkPermission('sub_category'),
  upload,
  subCategoryController.updateSubCategory
);
router.delete(
  '/sub-category/:id',
  adminProtect,
  checkPermission('sub_category'),
  subCategoryController.deleteSubCategory
);

// Define routes for Child Categories
router.get('/child-category', childCategoryController.getAllChildCategories);
router.get('/child-category/:id', childCategoryController.getChildCategoryById);
router.post(
  '/child-category',
  adminProtect,
  checkPermission('child_category'),
  upload,
  childCategoryController.createChildCategory
);
router.put(
  '/child-category/:id',
  adminProtect,
  checkPermission('child_category'),
  upload,
  childCategoryController.updateChildCategory
);
router.delete(
  '/child-category/:id',
  adminProtect,
  checkPermission('child_category'),
  childCategoryController.deleteChildCategory
);

// Routes for Flags
router.get('/flags', flagController.getAllFlags);
router.get('/flags/:id', flagController.getFlagById);
router.post('/flags', adminProtect, checkPermission('product_flag'), flagController.createFlag);
router.put(
  '/flags/rearrange',
  adminProtect,
  checkPermission('product_flag'),
  flagController.updateFlagPositions
);
router.put('/flags/:id', adminProtect, checkPermission('product_flag'), flagController.updateFlag);

router.delete(
  '/flags/:id',
  adminProtect,
  checkPermission('product_flag'),
  flagController.deleteFlag
);

// Routes for Products
router.get('/products', cacheMiddleware, productController.getProducts); // All Products Without Sorting
router.get('/getAllProducts', productController.getAllProducts); // All Products With Sorting
router.get('/getAllProductsAdmin', productController.getAllProductsAdmin);
router.get('/products/:id', productController.getProductById);
router.get('/products/slug/:slug', productController.getProductBySlug);

router.post(
  '/products',
  adminProtect,
  checkPermission('add_products'),
  upload,
  productController.createProduct
);

router.put(
  '/products/:id',
  adminProtect,
  checkPermission('edit_products'),
  upload,
  productController.updateProduct
);
router.delete(
  '/products/:id',
  adminProtect,
  checkPermission('delete_products'),
  productController.deleteProduct
);

router.post(
  '/products/:id/duplicate',
  adminProtect,
  checkPermission('add_products'),
  productController.duplicateProduct
);

router.get('/similar/:category/:productId', productController.getSimilarProductsController);

router.get('/getProductDetails', productController.getProductDetails); // With Product ID and variants ID

router.get('/homepageproducts', productController.homePageProducts); // Home Page Products (all active)

// Cart Routes
router.get('/getCart', userProtect, cartController.getCart);
router.post('/addToCart', userProtect, cartController.addToCart);
router.patch('/updateCartItem', userProtect, cartController.updateCartItem);
router.delete('/removeCartItem', userProtect, cartController.removeCartItem);
router.delete('/clearCart', userProtect, cartController.clearCart);

// Wishlist Routes
router.get('/wishlist', userProtect, wishlistController.getWishlist);
router.post('/wishlist/add', userProtect, wishlistController.addToWishlist);
router.delete('/wishlist/remove', userProtect, wishlistController.removeFromWishlist);
router.delete('/wishlist/clear', userProtect, wishlistController.clearWishlist);
router.get('/wishlist/check/:productId', userProtect, wishlistController.checkProductInWishlist);

// Shipping Option Routes
router.get('/getAllShipping', shippingController.getAllShipping);
router.post(
  '/createShipping',
  adminProtect,
  checkPermission('delivery_charges'),
  shippingController.createShipping
);
router.get(
  '/getShippingById/:id',
  adminProtect,
  checkPermission('delivery_charges'),
  shippingController.getShippingById
);
router.patch(
  '/updateShipping/:id',
  adminProtect,
  checkPermission('delivery_charges'),
  shippingController.updateShipping
);
router.delete(
  '/deleteShipping/:id',
  adminProtect,
  checkPermission('delivery_charges'),
  shippingController.deleteShipping
);

// Free Delivery Routes
router.get('/getFreeDeliveryAmount', freeDeliveryController.getFreeDeliveryAmount);
router.patch(
  '/updateFreeDeliveryAmount',
  adminProtect,
  checkPermission('setup_config'),
  freeDeliveryController.updateFreeDeliveryAmount
);

// Coupon Routes
router.post('/applyCoupon', userProtect, couponController.applyCoupon);

router.post(
  '/createCoupon',
  adminProtect,
  checkPermission('manage_coupons'),
  couponController.createCoupon
);
router.get(
  '/getAllCoupons',
  adminProtect,
  checkPermission('manage_coupons'),
  couponController.getAllCoupons
);
router.patch(
  '/updateCoupon/:id',
  adminProtect,
  checkPermission('manage_coupons'),
  couponController.updateCoupon
);
router.delete(
  '/deleteCoupon/:id',
  adminProtect,
  checkPermission('manage_coupons'),
  couponController.deleteCoupon
);

// VAT Percentage Routes
router.get('/getVatPercentage', VatPercentageController.getVatPercentage);
router.patch(
  '/updateVatPercentage',
  adminProtect,
  checkPermission('setup_config'),
  VatPercentageController.updateVatPercentage
);

// Order Spam Protection Routes
router.get(
  '/order-spam-protection',
  adminProtect,
  checkPermission('spam-order-protection'),
  orderSpamProtectionController.getSettings
);
router.patch(
  '/order-spam-protection',
  adminProtect,
  checkPermission('spam-order-protection'),
  orderSpamProtectionController.updateSettings
);

// Mobile Number Blocklist Routes (separate feature from spam protection)
const mobileBlocklistController = require('../controllers/MobileBlocklistController');
router.get(
  '/mobile-blocklist',
  adminProtect,
  checkPermission('spam-order-protection'),
  mobileBlocklistController.getConfig
);
router.patch(
  '/mobile-blocklist/toggle',
  adminProtect,
  checkPermission('spam-order-protection'),
  mobileBlocklistController.toggleEnabled
);
router.post(
  '/mobile-blocklist/phones',
  adminProtect,
  checkPermission('spam-order-protection'),
  mobileBlocklistController.addBlockedPhone
);
router.delete(
  '/mobile-blocklist/phones/:phone',
  adminProtect,
  checkPermission('spam-order-protection'),
  mobileBlocklistController.removeBlockedPhone
);

// Order routes
router.post('/orders', orderController.createOrder);

router.post(
  '/orders/admin/create',
  adminProtect,
  checkPermission('edit_orders'),
  orderController.createAdminOrder
);

router.get('/orders', adminProtect, checkPermission('view_orders'), orderController.getAllOrders);

// Bulk update status - must be BEFORE :orderId route
router.put(
  '/orders/bulk-update-status',
  adminProtect,
  checkPermission('edit_orders'),
  orderController.updateMultipleOrderStatuses
);

// Bulk delete orders
router.delete(
  '/orders/bulk-delete',
  adminProtect,
  checkPermission('delete_orders'),
  orderController.bulkDeleteOrders
);

// Customers from orders - must be BEFORE :orderId param routes
router.get(
  '/orders/customers',
  adminProtect,
  checkPermission('view_customers'),
  orderController.getCustomersFromOrders
);

router.get(
  '/orders/customer/:phone',
  adminProtect,
  checkPermission('view_customers'),
  orderController.getOrdersByPhone
);

router.get(
  '/orders/:orderId/adjacent',
  adminProtect,
  checkPermission('view_orders'),
  orderController.getAdjacentOrders
);

router.get(
  '/orders/:orderId',
  adminProtect,
  checkPermission('view_orders'),
  orderController.getOrderById
);

router.put(
  '/orders/:orderId',
  adminProtect,
  checkPermission('edit_orders'),
  orderController.updateOrder
);

router.delete(
  '/orders/:orderId',
  adminProtect,
  checkPermission('delete_orders'),
  orderController.deleteOrder
);
router.get('/order-no/:orderNo', orderController.getOrderByOrderNo);
router.get('/ordersbyUser/:userId', userProtect, orderController.getOrdersForUser);

// // Order Tracking
router.post('/track-order', trackOrderLimiter, orderController.trackOrderByOrderNoAndPhone);

// bKash Payment Gateway Routes
router.post('/bkashcreate', userProtect, bkashController.createPayment);
router.post('/bkashexecute', bkashController.executePayment);
router.post('/queryPaymentStatus', bkashController.queryPaymentStatus);

// Page Content Routes
router.get('/pagecontent/:page', PageContentController.getPageContent);
router.patch(
  '/pagecontent/:page',
  adminProtect,
  checkPermission('about_terms-policies'),
  PageContentController.updatePageContent
);

// FAQ's Routes
router.get('/faq', FaqController.getAllFAQs);
router.get('/faq/:id', FaqController.getSingleFAQ);
router.patch('/faq/:id', adminProtect, checkPermission('faqs'), FaqController.updateFAQ);
router.delete('/faq/:id', adminProtect, checkPermission('faqs'), FaqController.deleteFAQ);
router.post('/faq', adminProtect, checkPermission('faqs'), FaqController.createFAQ);

// Marquee Routes
router.get('/marquee', MarqueeController.getMessages);
router.patch(
  '/marquee',
  adminProtect,
  checkPermission('scroll_text'),
  MarqueeController.updateMessageSet
);

// Meta Routes
router.get('/meta', metaController.getMeta);
router.patch('/meta', adminProtect, checkPermission('home_page_seo'), metaController.updateMeta);

// Courier Check Routs
router.post('/courier-check', handleCourierCheck);
router.get('/courier/status/:orderId', adminProtect, getDynamicCourierStatus);

// Steadfast Courier Routes
router.post('/steadfast/create-order', adminProtect, createSteadfastOrder);
router.post('/steadfast/bulk-order', adminProtect, bulkCreateSteadfastOrder);
router.get('/steadfast/get-order-status', adminProtect, getSteadfastOrderStatusByInvoice);

// Abandoned Cart Routes
router.post('/abandoned-cart', abandonedCartController.createAbandonedCart);

router.get(
  '/abandoned-cart',
  adminProtect,
  checkPermission('incomplete_orders'),
  abandonedCartController.getAllAbandonedCarts
);

router.get(
  '/abandoned-cart/stats',
  adminProtect,
  checkPermission('incomplete_orders'),
  abandonedCartController.getAbandonedCartStats
);

router.put(
  '/abandoned-cart/:id',
  adminProtect,
  checkPermission('edit_incomplete_orders'),
  abandonedCartController.updateAbandonedCart
);

router.delete(
  '/abandoned-cart/bulk-delete',
  adminProtect,
  checkPermission('delete_incomplete_orders'),
  abandonedCartController.bulkDeleteAbandonedCarts
);

router.post(
  '/abandoned-cart/:id/convert-to-order',
  adminProtect,
  checkPermission('edit_incomplete_orders'),
  abandonedCartController.convertToOrder
);

router.delete(
  '/abandoned-cart/:id',
  adminProtect,
  checkPermission('delete_incomplete_orders'),
  abandonedCartController.deleteAbandonedCart
);

// Google Tag Manager Routes
router.get('/getGTM', GoogleTagManagerController.getGTM);
router.post(
  '/updateGTM',
  adminProtect,
  checkPermission('setup_config'),
  GoogleTagManagerController.updateGTM
);

// bKash Config Routes
router.get(
  '/bkash-config',
  adminProtect,
  checkPermission('bkash_api'),
  bkashConfigController.getBkashConfig
);
router.patch(
  '/bkash-config',
  adminProtect,
  checkPermission('bkash_api'),
  bkashConfigController.updateBkashConfig
);

router.get('/bkash-is-active', bkashConfigController.getBkashIsActive);

// SteadFast Config Routes
router.get(
  '/steadfast-config',
  adminProtect,
  checkPermission('steadfast_api'),
  SteadfastConfigController.getConfig
);
router.patch(
  '/steadfast-config',
  adminProtect,
  checkPermission('steadfast_api'),
  SteadfastConfigController.updateConfig
);

// Pathao Config Routes
router.get(
  '/pathao-config',
  adminProtect,
  checkPermission('pathao_api'),
  pathaoConfigController.getPathaoConfigController
);
router.patch(
  '/pathao-config',
  adminProtect,
  checkPermission('pathao_api'),
  pathaoConfigController.updatePathaoConfigController
);

// Pathao Courier Routes
router.get('/pathao/cities', adminProtect, pathaoController.getCitiesController);
router.get('/pathao/zones/:cityId', adminProtect, pathaoController.getZonesController);
router.get('/pathao/areas/:zoneId', adminProtect, pathaoController.getAreasController);
router.get('/pathao/stores', adminProtect, pathaoController.getStoresController);
router.post('/pathao/stores', adminProtect, pathaoController.createStoreController);
router.post('/pathao/orders', adminProtect, pathaoController.createOrderController);
router.get('/pathao/issue-token', adminProtect, pathaoController.issueTokenController);
router.get('/pathao/refresh-token', adminProtect, pathaoController.refreshTokenController);
router.post('/pathao/orders/bulk', adminProtect, pathaoController.createBulkOrderController);
router.get('/pathao/orders/:consignmentId', adminProtect, pathaoController.getOrderInfoController);
router.get(
  '/pathao/orders/:consignmentId/status',
  adminProtect,
  pathaoController.getOrderStatusController
);
router.post('/pathao/price-plan', adminProtect, pathaoController.calculatePriceController);

// Routes for Blogs
router.post('/blog', upload, adminProtect, checkPermission('blogs'), blogController.createBlog);
router.patch(
  '/blog/:id',
  upload,
  adminProtect,
  checkPermission('blogs'),
  blogController.updateBlog
);
router.delete('/blog/:id', adminProtect, checkPermission('blogs'), blogController.deleteBlog);
router.get('/blog', blogController.getAllBlogs);
router.get('/activeblog', blogController.getActiveBlogs);
router.get('/blog/slug/:slug', blogController.getBlogBySlug);
router.get('/blog/:id', blogController.getBlogById);

// Password Reset Routes
router.post('/request-reset', passwordResetLimiter, PassWordResetController.requestPasswordReset);
router.post('/reset-password', passwordResetLimiter, PassWordResetController.resetPasswordWithOTP);

// Product Option Routes
router.get('/product-options', productOptionController.getAllProductOptions);
router.get('/product-options/:id', productOptionController.getProductOptionById);
router.post(
  '/product-options',
  adminProtect,
  checkPermission('product_size'),
  productOptionController.createProductOption
);
router.put(
  '/product-options/:id',
  adminProtect,
  checkPermission('product_size'),
  productOptionController.updateProductOption
);
router.delete(
  '/product-options/:id',
  adminProtect,
  checkPermission('product_size'),
  productOptionController.deleteProductOption
);

// Routes for Customer Feedback
router.post(
  '/customer-feedback',
  adminProtect,
  checkPermission('customer_feedback'),
  upload,
  customerFeedbackController.createFeedback
);
router.get(
  '/customer-feedback',
  adminProtect,
  checkPermission('customer_feedback'),
  customerFeedbackController.getAllFeedback
);
router.get(
  '/customer-feedback/:id',
  adminProtect,
  checkPermission('customer_feedback'),
  customerFeedbackController.getFeedbackById
);
router.put(
  '/customer-feedback/:id',
  adminProtect,
  checkPermission('customer_feedback'),
  upload,
  customerFeedbackController.updateFeedback
);
router.delete(
  '/customer-feedback/:id',
  adminProtect,
  checkPermission('customer_feedback'),
  customerFeedbackController.deleteFeedback
);

// Public route for the storefront testimonials slider
router.get('/activecustomer-feedback', customerFeedbackController.getActiveFeedback);

// Routes for meta catalog
router.get('/catalog', getMetaCatalog);

// Brand Routes
router.post(
  '/brands',
  adminProtect,
  checkPermission('brands'),
  upload,
  brandController.createBrand
);
router.get('/brands', brandController.getBrands);
router.get('/brands/slug/:slug', brandController.getBrandBySlug);
router.get('/brands/:id', brandController.getBrandById);
router.put(
  '/brands/:id',
  adminProtect,
  checkPermission('brands'),
  upload,
  brandController.updateBrand
);
router.delete('/brands/:id', adminProtect, checkPermission('brands'), brandController.deleteBrand);

// Certificate Routes
router.post(
  '/certificates',
  adminProtect,
  checkPermission('certificates'),
  upload,
  certificatesController.createCertificate
);
router.get('/certificates', certificatesController.getCertificates);
router.get('/certificates/:id', certificatesController.getCertificateById);
router.put(
  '/certificates/:id',
  adminProtect,
  checkPermission('certificates'),
  upload,
  certificatesController.updateCertificate
);
router.delete(
  '/certificates/:id',
  adminProtect,
  checkPermission('certificates'),
  certificatesController.deleteCertificate
);

// Gallery Routes
router.post(
  '/gallery',
  adminProtect,
  checkPermission('gallery'),
  upload,
  galleryController.createGallery
);
router.get('/gallery', galleryController.getAllGalleries);
router.get('/gallery/home', galleryController.getActiveGalleriesForHome);
router.get('/gallery/tags', galleryController.getAllTags);
router.get('/gallery/:id', galleryController.getGalleryById);
router.put(
  '/gallery/:id',
  adminProtect,
  checkPermission('gallery'),
  galleryController.updateGallery
);
router.put(
  '/gallery/:id/image',
  adminProtect,
  checkPermission('gallery'),
  upload,
  galleryController.updateGalleryImage
);
router.delete(
  '/gallery/:id',
  adminProtect,
  checkPermission('gallery'),
  galleryController.deleteGallery
);

// Routes for Team Members
router.get('/team-members', teamMemberController.getActiveTeamMembers);
router.get(
  '/team-members/all',
  adminProtect,
  checkPermission('team_members'),
  teamMemberController.getTeamMembers
);
router.post(
  '/team-members',
  uploadSingle,
  adminProtect,
  checkPermission('team_members'),
  teamMemberController.createTeamMember
);
router.get(
  '/team-members/:id',
  adminProtect,
  checkPermission('team_members'),
  teamMemberController.getTeamMemberById
);
router.put(
  '/team-members/:id',
  uploadSingle,
  adminProtect,
  checkPermission('team_members'),
  teamMemberController.updateTeamMember
);
router.delete(
  '/team-members/:id',
  adminProtect,
  checkPermission('team_members'),
  teamMemberController.deleteTeamMember
);

// Product Reviews
router.get('/product-reviews/my', userProtect, productReviewController.getMyReviews);
router.get('/product-reviews/:productId', productReviewController.getReviews);
router.post('/product-reviews', userProtect, productReviewController.submitReview);
router.get(
  '/product-reviews',
  adminProtect,
  checkPermission('products-reviews'),
  productReviewController.getAllReviewsAdmin
);
router.put(
  '/product-reviews/:id/approve',
  adminProtect,
  checkPermission('products-reviews'),
  productReviewController.approveReview
);
router.delete(
  '/product-reviews/:id',
  adminProtect,
  checkPermission('products-reviews'),
  productReviewController.deleteReview
);

// Product Questions  CRUD Routes
router.post(
  '/products/:productId/questions',
  userProtect,
  productQuestionController.createQuestion
);

router.get('/products/:productId/questions', productQuestionController.getQuestionsByProduct);
router.get('/questions/:id', productQuestionController.getQuestionById);
router.put(
  '/questions/:id',
  adminProtect,
  checkPermission('product_questions'),
  productQuestionController.updateQuestion
);
router.delete(
  '/questions/:id',
  adminProtect,
  checkPermission('product_questions'),
  productQuestionController.deleteQuestion
);

router.get(
  '/questions',
  adminProtect,
  checkPermission('product_questions'),
  productQuestionController.getAllQuestions
);

router.get('/users/me/questions', userProtect, productQuestionController.getUserQuestions);

module.exports = router;
