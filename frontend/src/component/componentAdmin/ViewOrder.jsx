import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import useGeneralInfoStore from '../../store/GeneralInfoStore';
import useAuthAdminStore from '../../store/AuthAdminStore';
import { STATUS_META } from '@/utils/orderStatusMeta.js';

// Core UI components (extracted for maintainability)
import OrderInvoice from './OrderInvoice.jsx';
import OrderHeader from './OrderHeader.jsx';
import OrderLastUpdated from './OrderLastUpdated.jsx';
import OrderActionButtons from './OrderActionButtons.jsx';
import RepeatCustomerBanner from './RepeatCustomerBanner.jsx';
import OrderStatusUpdate from './OrderStatusUpdate.jsx';
import CourierStats from './CourierStats.jsx';
import RequirePermission from './RequirePermission.jsx';
import CustomerOrdersDialog from './CustomerOrdersDialog.jsx';
import CustomerDeviceInfo from './CustomerDeviceInfo.jsx';

// Dialog components for product management
import ProductSearchDialog from './ProductSearchDialog.jsx';
import VariantSelectionDialog from './VariantSelectionDialog.jsx';
import ComboProductDialog from './ComboProductDialog.jsx';

// State components
import OrderLoadingSkeleton from './OrderLoadingSkeleton.jsx';
import OrderErrorState from './OrderErrorState.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

// Helper to get status display metadata (colors, labels)
const getStatusMeta = (status) =>
  STATUS_META[status] ?? {
    label: 'Unknown',
    className: 'border-border bg-muted text-muted-foreground',
  };

/**
 * ViewOrder - Main admin order detail view component
 *
 * Handles:
 * - Fetching and displaying order details
 * - Edit mode for shipping/billing info and items
 * - Adding products (simple, variants, combos)
 * - Order status updates
 * - Customer history and courier stats
 * - Invoice printing
 */
const ViewOrder = ({ headerActions = null }) => {
  // Refs for imperative handles
  const invoiceRef = useRef(null); // For printing invoice
  const comboSelectorRef = useRef(null); // For combo product validation

  // Global stores
  const { GeneralInfoList } = useGeneralInfoStore(); // Company info for invoice
  const { admin } = useAuthAdminStore(); // Current admin user
  const { orderId } = useParams(); // Order ID from URL

  // Order data state
  const [order, setOrder] = useState(null); // Original order from API
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [editableOrder, setEditableOrder] = useState(null); // Cloned order for editing
  const [saving, setSaving] = useState(false);

  // Customer history dialog state
  const [customerOrdersDialogOpen, setCustomerOrdersDialogOpen] =
    useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Add product dialog states
  const [isAddProductModalOpen, setAddProductModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null); // For variant selection
  const [comboProduct, setComboProduct] = useState(null); // For combo configuration
  const [comboVariant, setComboVariant] = useState(null); // Selected combo variant

  // Print invoice via iframe
  const handlePrint = useCallback(() => {
    invoiceRef.current?.print();
  }, []);

  // Fetch order details from API with abort controller support
  const fetchOrder = useCallback(
    async (signal, { showLoading = true } = {}) => {
      try {
        if (showLoading) setLoading(true);
        setError('');
        const token = localStorage.getItem('token');
        if (!token) throw new Error('You are not authenticated.');

        const res = await axios.get(`${apiUrl}/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });

        if (signal?.aborted) return;

        setOrder(res.data.order);
        // Deep clone for edit mode (ensure billingInfo exists)
        const editable = JSON.parse(JSON.stringify(res.data.order));
        if (!editable.billingInfo) {
          editable.billingInfo = { ...editable.shippingInfo };
        }
        setEditableOrder(editable);
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || signal?.aborted) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            'Failed to fetch order details.',
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [orderId],
  );

  // Initial fetch on mount/orderId change
  useEffect(() => {
    const controller = new AbortController();
    fetchOrder(controller.signal);
    return () => controller.abort();
  }, [fetchOrder]);

  // Toggle edit mode - reset editable copy when entering
  const handleEditToggle = () => {
    if (isEditMode) {
      const editable = JSON.parse(JSON.stringify(order));
      if (!editable.billingInfo) {
        editable.billingInfo = { ...editable.shippingInfo };
      }
      setEditableOrder(editable);
    }
    setIsEditMode(!isEditMode);
  };

  // Shipping info field handlers
  const handleShippingInfoChange = (e) => {
    const { name, value } = e.target;
    setEditableOrder((prev) => ({
      ...prev,
      shippingInfo: { ...prev.shippingInfo, [name]: value },
    }));
  };

  const handleBillingInfoChange = (e) => {
    const { name, value } = e.target;
    setEditableOrder((prev) => ({
      ...prev,
      billingInfo: { ...prev.billingInfo, [name]: value },
    }));
  };

  // Item quantity change with minimum 1
  const handleItemQuantityChange = (index, quantity) => {
    const newQuantity = Math.max(1, Number(quantity) || 1);
    setEditableOrder((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, quantity: newQuantity } : item,
      ),
    }));
  };

  // Remove item from order
  const handleRemoveItem = (index) => {
    setEditableOrder((prev) => ({
      ...prev,
      items: prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  // Add simple product or variant to order
  const handleAddProduct = (product, variant = null) => {
    const price = variant
      ? variant.discount || variant.price
      : product.finalDiscount > 0
        ? product.finalDiscount
        : product.finalPrice;

    const newItem = {
      productId: product._id,
      variantId: variant ? variant._id : undefined,
      quantity: 1,
      price: price,
      product: {
        _id: product._id,
        name: product.name,
        productCode: product.productCode || product.code,
        category: { name: product.category?.name },
        variants: variant ? [variant] : [],
      },
    };

    setEditableOrder((prev) => ({ ...prev, items: [...prev.items, newItem] }));
  };

  // Route product selection to appropriate dialog
  const handleProductSelect = (product) => {
    if (product.isCombo && product.comboProducts?.length > 0) {
      setAddProductModalOpen(false);
      setComboProduct(product);
      setComboVariant(null);
      return;
    }

    if (product.variants?.length > 0) {
      setSelectedProduct(product);
    } else {
      handleAddProduct(product);
      setAddProductModalOpen(false);
    }
  };

  // Close combo dialog and reset state
  const closeComboDialog = () => {
    setComboProduct(null);
    setComboVariant(null);
  };

  // Add configured combo product to order
  const handleAddComboProduct = () => {
    if (!comboProduct) return;

    if (comboProduct.variants?.length > 0 && !comboVariant) {
      toast.error('Select a combo pack option first.');
      return;
    }

    if (!comboSelectorRef.current?.validate()) return;

    const comboSelections = comboSelectorRef.current?.getPayload() || [];
    if (comboSelections.length === 0) {
      toast.error('Select the products for this combo.');
      return;
    }

    const price = comboVariant
      ? comboVariant.discount || comboVariant.price
      : comboProduct.finalDiscount > 0
        ? comboProduct.finalDiscount
        : comboProduct.finalPrice;

    // Unique key for combo configuration
    const comboKey = comboSelections
      .map(
        (selection) =>
          `${selection.productId}:${selection.variantId || 'Default'}:${selection.quantity || 1}`,
      )
      .sort()
      .join('|');

    const newItem = {
      productId: comboProduct._id,
      variantId: comboVariant ? comboVariant._id : undefined,
      quantity: 1,
      price,
      comboKey,
      comboSelections,
      product: {
        _id: comboProduct._id,
        name: comboProduct.name,
        productCode: comboProduct.productCode || comboProduct.code,
        category: { name: comboProduct.category?.name },
        variants: comboVariant ? [comboVariant] : [],
      },
    };

    setEditableOrder((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    closeComboDialog();
    toast.success('Combo product added to the order.');
  };

  // Save order changes to API
  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication token not found.');

      // Normalize items for API (handle populated objects)
      const updatePayload = {
        shippingInfo: editableOrder.shippingInfo,
        billingInfo: editableOrder.billingInfo,
        items: editableOrder.items.map(
          ({
            productId,
            variantId,
            quantity,
            price,
            comboKey,
            comboSelections,
          }) => ({
            productId:
              typeof productId === 'object' ? productId._id : productId,
            variantId:
              typeof variantId === 'object' && variantId !== null
                ? variantId._id
                : variantId,
            quantity,
            price,
            comboKey: comboKey || '',
            comboSelections: (comboSelections || []).map((selection) => ({
              ...selection,
              productId:
                typeof selection.productId === 'object' &&
                selection.productId !== null
                  ? selection.productId._id
                  : selection.productId,
            })),
          }),
        ),
        updatedBy: admin?._id,
        updatedByName: admin?.name || admin?.email,
      };

      await axios.put(`${apiUrl}/orders/${orderId}`, updatePayload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setIsEditMode(false);
      await fetchOrder(undefined, { showLoading: false });
      toast.success('Order updated successfully.');
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || 'Failed to update order.',
      );
    } finally {
      setSaving(false);
    }
  };

  // Loading/error states
  if (loading) return <OrderLoadingSkeleton />;
  if (error) {
    return <OrderErrorState message={error} onRetry={() => fetchOrder()} />;
  }
  if (!order) return null;

  // Use editable copy in edit mode, original otherwise
  const currentOrderData = isEditMode ? editableOrder : order;
  if (!currentOrderData) return null;

  const orderStatus = getStatusMeta(currentOrderData.orderStatus);

  // Open customer order history dialog
  const handleViewHistory = () => {
    setSelectedCustomer({
      fullName: order?.shippingInfo?.fullName,
      phone: order?.shippingInfo?.mobileNo,
      orderCount: order?.customerOrderCount,
    });
    setCustomerOrdersDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header with title, order number, status badge */}
      <OrderHeader
        order={currentOrderData}
        orderNo={currentOrderData.orderNo}
        headerActions={headerActions}
      />

      {/* Last updated info + action buttons (edit/print) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <OrderLastUpdated order={currentOrderData} />
        <OrderActionButtons
          isEditMode={isEditMode}
          saving={saving}
          onEditToggle={handleEditToggle}
          onPrint={handlePrint}
        />
      </div>

      {/* Customer device info (IP, device, source) */}
      <CustomerDeviceInfo currentOrderData={currentOrderData} />

      {/* Repeat customer banner with order history link */}
      <RepeatCustomerBanner order={order} onViewHistory={handleViewHistory} />

      {/* Main invoice - shipping/billing, items, totals */}
      <OrderInvoice
        ref={invoiceRef}
        order={currentOrderData}
        isEditMode={isEditMode}
        saving={saving}
        generalInfo={GeneralInfoList}
        orderStatusMeta={orderStatus}
        onShippingInfoChange={handleShippingInfoChange}
        onBillingInfoChange={handleBillingInfoChange}
        onItemQuantityChange={handleItemQuantityChange}
        onRemoveItem={handleRemoveItem}
        onSave={handleSave}
        onCancel={handleEditToggle}
        onAddProduct={() => setAddProductModalOpen(true)}
      />

      {/* Order status update (requires permission) */}
      <RequirePermission permission="edit_orders">
        <OrderStatusUpdate
          orderId={order._id}
          onUpdate={() => fetchOrder(undefined, { showLoading: false })}
        />
      </RequirePermission>

      {/* Courier performance stats for customer phone */}
      <CourierStats phone={order?.shippingInfo?.mobileNo ?? ''} />

      {/* Product search/add dialog */}
      <ProductSearchDialog
        open={isAddProductModalOpen}
        onOpenChange={setAddProductModalOpen}
        onProductSelect={handleProductSelect}
      />

      {/* Variant selection dialog */}
      <VariantSelectionDialog
        open={!!selectedProduct}
        onOpenChange={() => setSelectedProduct(null)}
        selectedProduct={selectedProduct}
        onAddProduct={handleAddProduct}
      />

      {/* Combo product configuration dialog */}
      <ComboProductDialog
        open={!!comboProduct}
        onOpenChange={() => closeComboDialog()}
        comboProduct={comboProduct}
        comboVariant={comboVariant}
        onVariantSelect={setComboVariant}
        onAddComboProduct={handleAddComboProduct}
        onClose={closeComboDialog}
      />

      {/* Customer order history dialog */}
      <CustomerOrdersDialog
        customer={selectedCustomer}
        open={customerOrdersDialogOpen}
        onOpenChange={setCustomerOrdersDialogOpen}
      />
    </div>
  );
};

export default ViewOrder;
