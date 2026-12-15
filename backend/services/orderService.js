const mongoose = require('mongoose');
const Order = require('../models/OrderModel');
const Product = require('../models/ProductModel');
const OrderCounter = require('../models/OrderCounterModel');
const VatPercentage = require('../models/VatPercentage'); // adjust path as needed
const Shipping = require('../models/ShippingModel');
const FreeDeliveryAmount = require('../models/FreeDeliveryAmount');
const User = require('../models/UserModel');
const Coupon = require('../models/CouponModel');

// A combo product bundles other products. Its own stock is derived from them,
// so every stock change on a combo item must be applied to the component
// products too. `delta` follows the combo item's own quantity change:
// negative deducts (order placed / qty increased), positive restores
// (cancelled / returned / qty decreased / deleted).
const adjustComboComponentsStock = async (item, delta) => {
  const selections = Array.isArray(item.comboSelections) ? item.comboSelections : [];
  if (delta === 0 || selections.length === 0) return;

  // Group by component + variant so repeated picks of the same bundle item
  // accumulate into one change instead of overwriting each other on save.
  const pending = new Map();

  for (const selection of selections) {
    if (!selection?.productId) continue;

    const variantId = selection.variantId ? String(selection.variantId) : 'Default';
    const key = `${selection.productId}:${variantId}`;
    const change = delta * Math.max(1, Number(selection.quantity) || 1);

    let entry = pending.get(key);
    if (!entry) {
      const component = await Product.findById(selection.productId);
      if (!component) continue;

      let variant = null;
      if (selection.variantId) {
        variant =
          component.variants.find((v) => v._id.toString() === String(selection.variantId)) || null;
      }

      // A variant was selected but no longer exists — leave its stock alone
      if (selection.variantId && !variant) continue;
      // No variant selected but the product is variant-based — nothing to adjust
      if (!selection.variantId && component.variants.length > 0) continue;

      entry = { component, variant, change: 0 };
      pending.set(key, entry);
    }

    entry.change += change;
  }

  for (const { component, variant, change } of pending.values()) {
    if (change === 0) continue;

    const available = variant ? variant.stock : component.finalStock;
    if (change < 0 && available < -change) {
      throw new Error(`Not enough stock for ${component.name}`);
    }
    if (variant) variant.stock += change;
    else component.finalStock += change;
  }

  await Promise.all(
    [...pending.values()]
      .filter((entry) => entry.change !== 0)
      .map((entry) => entry.component.save())
  );
};

const createOrder = async (orderData, userId) => {
  try {
    // Get user (optional for guests)
    let user = null;
    if (userId) {
      user = await User.findById(userId);
      if (!user) throw new Error('User not found');
    }

    // Generate order number
    const counter = await OrderCounter.findOneAndUpdate(
      { id: 'order' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    const orderNo = String(counter.seq).padStart(6, '0');

    // Get VAT
    const vatEntry = await VatPercentage.findOne().sort({ createdAt: -1 });
    const vatPercent = vatEntry ? vatEntry.value : 0;

    // Calculate subtotal and update stock
    let subtotal = 0;
    const updatedItems = [];
    let hasFreeShippingProduct = false;

    for (const item of orderData.items) {
      const { productId, variantId, quantity } = item;

      const product = await Product.findById(productId);
      if (!product) throw new Error('Product not found');

      if (product.freeShipping) {
        hasFreeShippingProduct = true;
      }

      let price, stock;

      if (product.variants.length === 0) {
        price = product.finalDiscount > 0 ? product.finalDiscount : product.finalPrice;
        stock = product.finalStock;

        if (stock < quantity) throw new Error(`Not enough stock for product ${productId}`);

        product.finalStock -= quantity;
        await product.save();
      } else {
        const variant = product.variants.find((v) => v._id.toString() === variantId);
        if (!variant) throw new Error('Variant not found');

        if (variant.stock < quantity) throw new Error(`Not enough stock for variant ${variantId}`);

        price = variant.discount || variant.price;

        variant.stock -= quantity;
        await product.save();
      }

      // A combo product bundles other products: the selected component
      // variants also need their stock reduced by the ordered quantity.
      if (product.isCombo) {
        await adjustComboComponentsStock(item, -quantity);

        // Recompute the combo's own stock from the now-updated components
        await product.save();
      }

      subtotal += price * quantity;
      const orderItem = { productId, variantId, quantity, price };
      if (item.comboKey) orderItem.comboKey = item.comboKey;
      if (Array.isArray(item.comboSelections) && item.comboSelections.length > 0) {
        orderItem.comboSelections = item.comboSelections;
      }
      updatedItems.push(orderItem); // Store price for each item
    }

    // Handle shipping
    const shippingMethod = await Shipping.findById(orderData.shippingId);
    if (!shippingMethod) throw new Error('Invalid shipping method');

    const freeDelivery = await FreeDeliveryAmount.findOne().sort({
      createdAt: -1,
    });
    const freeDeliveryThreshold = freeDelivery ? freeDelivery.value : 0;

    const deliveryCharge =
      orderData.noShippingCharge ||
      hasFreeShippingProduct ||
      (freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold)
        ? 0
        : shippingMethod.value;

    // ✅ Backend Coupon Validation
    let promoDiscount = 0;
    let appliedCouponCode = orderData.promoCode || null;

    if (appliedCouponCode) {
      const coupon = await Coupon.findOne({
        code: appliedCouponCode.toUpperCase(),
        status: 'active',
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() },
      });

      if (!coupon) throw new Error('Invalid or expired promo code');

      if (subtotal < coupon.minimumOrder)
        throw new Error(`Minimum order amount for this coupon is ৳${coupon.minimumOrder}`);

      if (coupon.type === 'percentage') {
        promoDiscount = Math.floor((coupon.value / 100) * subtotal);
      } else if (coupon.type === 'amount') {
        promoDiscount = coupon.value;
      }

      // Cap promo discount if it exceeds subtotal
      promoDiscount = Math.min(promoDiscount, subtotal);
    }

    // Reward points
    const rewardPointsUsed = orderData.rewardPointsUsed || 0;
    const finalSubtotal = subtotal - promoDiscount - rewardPointsUsed;

    const vat = (finalSubtotal * vatPercent) / 100;
    const totalAmount = finalSubtotal + vat + deliveryCharge;

    // Save order
    const newOrder = new Order({
      ...orderData,
      orderNo,
      userId,
      items: updatedItems,
      subtotalAmount: subtotal,
      deliveryCharge,
      vat,
      totalAmount,
      promoCode: appliedCouponCode,
      promoDiscount,
      rewardPointsUsed,
      specialDiscount: orderData.specialDiscount || 0,
      rewardPointsEarned: 0,
      adminNote: orderData.adminNote || '',
      // Request metadata captured by the controller
      ipAddress: orderData.ipAddress,
      deviceInfo: orderData.deviceInfo,
    });

    const savedOrder = await newOrder.save();

    return savedOrder;
  } catch (error) {
    throw new Error(error.message);
  }
};

const ORDER_STATUSES = [
  'pending',
  'approved',
  'intransit',
  'delivered',
  'returned',
  'cancelled',
];

// Attach per-customer stats (including a breakdown by order status) to a set
// of orders. Counts are taken from the customer's entire order history, not
// just the orders passed in, so repeat-customer badges stay accurate across
// pagination.
const attachCustomerStats = async (orders) => {
  if (!Array.isArray(orders) || orders.length === 0) return orders;

  const phoneNumbers = [
    ...new Set(
      orders
        .map((order) => order.shippingInfo?.mobileNo)
        .filter((phone) => typeof phone === 'string' && phone.trim())
    ),
  ];

  if (phoneNumbers.length === 0) {
    orders.forEach((order) => {
      order.customerOrderCount = 1;
      order.customerStatusCounts = order.orderStatus
        ? { [order.orderStatus]: 1 }
        : {};
    });
    return orders;
  }

  const statusTotals = ORDER_STATUSES.reduce((acc, status) => {
    acc[status] = {
      $sum: { $cond: [{ $eq: ['$orderStatus', status] }, 1, 0] },
    };
    return acc;
  }, {});

  const customerStats = await Order.aggregate([
    { $match: { 'shippingInfo.mobileNo': { $in: phoneNumbers } } },
    {
      $group: {
        _id: '$shippingInfo.mobileNo',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
        firstOrderDate: { $min: '$createdAt' },
        lastOrderDate: { $max: '$createdAt' },
        ...statusTotals,
      },
    },
  ]);

  const statsByPhone = new Map(
    customerStats.map((stat) => [stat._id, stat])
  );

  orders.forEach((order) => {
    const stats = statsByPhone.get(order.shippingInfo?.mobileNo);
    order.customerOrderCount = stats?.orderCount || 1;
    order.customerTotalSpent = stats?.totalSpent ?? order.totalAmount ?? 0;
    order.customerFirstOrderDate = stats?.firstOrderDate || order.createdAt;
    order.customerLastOrderDate = stats?.lastOrderDate || order.createdAt;
    order.customerStatusCounts = ORDER_STATUSES.reduce((acc, status) => {
      const count =
        stats?.[status] ?? (order.orderStatus === status ? 1 : 0);
      if (count > 0) acc[status] = count;
      return acc;
    }, {});
  });

  return orders;
};

const getAllOrders = async (filter = {}, page, limit, search = '', startDate, endDate) => {
  try {
    let queryFilter = { ...filter };

    // Add date range filtering if startDate and/or endDate are provided
    if (startDate || endDate) {
      queryFilter.createdAt = {};
      if (startDate) {
        queryFilter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        // To include the entire end day, set the end of the day
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        queryFilter.createdAt.$lte = endOfDay;
      }
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      queryFilter.$or = [
        { orderNo: searchRegex },
        { 'shippingInfo.fullName': searchRegex },
        { 'shippingInfo.mobileNo': searchRegex },
        { 'shippingInfo.email': searchRegex },
        { 'shippingInfo.address': searchRegex },
      ];
    }

    // 1. Create count query
    const countQuery = Order.countDocuments(queryFilter);

    // 2. Create find query with the lightweight product fields the admin
    // dashboard needs (names, media, variants and stock) while keeping the
    // payload small.
    let findQuery = Order.find(queryFilter)
      .populate({
        path: 'items.productId',
        select:
          'name slug thumbnailImage images variants finalStock isCombo isActive',
      })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    // 3. Apply pagination to the find query
    if (page && limit) {
      const validatedPage = Math.max(1, parseInt(page));
      const validatedLimit = Math.max(1, parseInt(limit));
      const skip = (validatedPage - 1) * validatedLimit;
      findQuery = findQuery.skip(skip).limit(validatedLimit);
    }

    // 4. Execute both count and find queries in parallel
    const [totalOrders, orders] = await Promise.all([countQuery, findQuery]);

    // 4b. Attach repeat-customer stats (counts + breakdown by order status).
    await attachCustomerStats(orders);

    // 5. Calculate pagination details
    let totalPages = null;
    let currentPage = null;
    if (page && limit) {
      const validatedPage = Math.max(1, parseInt(page));
      const validatedLimit = Math.max(1, parseInt(limit));
      totalPages = Math.ceil(totalOrders / validatedLimit);
      currentPage = validatedPage;
    }

    return {
      totalOrders,
      orders,
      totalPages,
      currentPage,
    };
  } catch (error) {
    console.error('Error in getAllOrders:', error);
    throw new Error('Error fetching orders: ' + error.message);
  }
};

// Get order by ID
const getOrderById = async (orderId) => {
  try {
    const order = await Order.findById(orderId)
      .populate('userId')
      .populate({
        path: 'items.productId',
        select:
          '-sizeChart -longDesc -shortDesc -shippingReturn -videoUrl -flags -metaTitle -metaDescription -metaKeywords -searchTags',
        populate: [
          {
            path: 'category',
            select: 'name', // Only bring category name
          },
          {
            path: 'variants.attributes.option',
            select: 'name',
          },
        ],
      })
      .populate({
        path: 'items.variantId',
      })
      .populate({
        path: 'items.comboSelections.productId',
        select: 'name thumbnailImage images variants',
      })
      .populate({
        path: 'updatedBy',
        select: 'name email',
      })
      .sort({ createdAt: -1 })
      .lean();

    if (!order) {
      throw new Error('Order not found');
    }

    // Filter and structure variants for each item
    const finalItems = order.items.map((item) => {
      if (!item.productId || !item.productId.variants || !item.variantId) {
        return item;
      }

      const matchedVariant = item.productId.variants.find(
        (variant) => variant._id.toString() === item.variantId.toString()
      );

      return {
        ...item,
        productId: {
          ...item.productId,
          variants: matchedVariant ? [matchedVariant] : [],
        },
      };
    });

    order.items = finalItems;

    // Attach repeat-customer stats (counts + breakdown by order status).
    await attachCustomerStats([order]);

    return order;
  } catch (error) {
    throw new Error('Error fetching order by ID: ' + error.message);
  }
};

const updateOrder = async (orderId, updateData) => {
  try {
    const existingOrder = await Order.findById(orderId);
    if (!existingOrder) {
      throw new Error('Order not found');
    }

    const finalUpdate = { ...updateData };

    // If items are being updated, adjust stock and recalculate subtotal
    if (finalUpdate.items) {
      let subtotal = 0;
      const productsToUpdate = new Map(); // Map<string, MongooseDocument>

      // Create maps for old and new items for efficient lookup. The combo key
      // keeps two combos of the same product/variant but different component
      // picks as separate lines.
      const buildItemKey = (item) =>
        `${(item.productId || '').toString()}:${(item.variantId || 'Default').toString()}:${item.comboKey || ''}`;
      const newItemsMap = new Map(
        finalUpdate.items.map((item) => [buildItemKey(item), item])
      );
      const oldItemsMap = new Map(
        existingOrder.items.map((item) => [buildItemKey(item), item])
      );
      const allItemKeys = new Set([...newItemsMap.keys(), ...oldItemsMap.keys()]);

      // First pass: Fetch all products and run checks against in-memory state
      for (const itemKey of allItemKeys) {
        const oldItem = oldItemsMap.get(itemKey);
        const newItem = newItemsMap.get(itemKey);
        const quantityChange = (oldItem ? oldItem.quantity : 0) - (newItem ? newItem.quantity : 0);

        if (quantityChange === 0) {
          if (newItem) subtotal += newItem.price * newItem.quantity;
          continue;
        }

        const itemForStock = oldItem || newItem;
        const productIdStr = itemForStock.productId.toString();

        let product = productsToUpdate.get(productIdStr);
        if (!product) {
          product = await Product.findById(itemForStock.productId);
          if (!product) throw new Error('Product not found');
          productsToUpdate.set(productIdStr, product);
        }

        const hasVariants = product.variants && product.variants.length > 0;

        if (hasVariants) {
          if (!itemForStock.variantId) {
            throw new Error(`Product ${product.name} has variants, but variantId is missing.`);
          }
          const variant = product.variants.find(
            (v) => v._id.toString() === itemForStock.variantId.toString()
          );
          if (!variant) throw new Error(`Variant not found for id ${itemForStock.variantId}`);

          if (quantityChange < 0 && variant.stock < -quantityChange) {
            throw new Error(`Not enough stock for variant ${variant.name}`);
          }
          // Apply change to in-memory document
          variant.stock += quantityChange;
        } else {
          if (itemForStock.variantId) {
            throw new Error(`Product ${product.name} has no variants, but variantId was provided.`);
          }
          if (quantityChange < 0 && product.finalStock < -quantityChange) {
            throw new Error(`Not enough stock for product ${product.name}`);
          }
          // Apply change to in-memory document
          product.finalStock += quantityChange;
        }

        // Keep the bundled products' stock in sync with a combo item, exactly
        // like the combo product's own stock
        if (product.isCombo) {
          const comboItemForStock = newItem?.comboSelections?.length > 0 ? newItem : oldItem;
          await adjustComboComponentsStock(comboItemForStock, quantityChange);
        }

        if (newItem) {
          subtotal += newItem.price * newItem.quantity;
        }
      }

      // Second pass: If all checks passed, save all modified products
      const savePromises = [];
      for (const product of productsToUpdate.values()) {
        savePromises.push(product.save());
      }
      await Promise.all(savePromises);

      finalUpdate.subtotalAmount = subtotal;
    }

    // Update the order
    const updatedOrder = await Order.findByIdAndUpdate(orderId, finalUpdate, {
      new: true,
    });
    if (!updatedOrder) {
      throw new Error('Order not found after update');
    }

    // Stock adjustment for status changes (only if items were not updated in this call)
    if (!finalUpdate.items && finalUpdate.orderStatus) {
      const isNowReturnedOrCancelled =
        updatedOrder.orderStatus === 'returned' || updatedOrder.orderStatus === 'cancelled';
      const wasNotReturnedOrCancelled =
        existingOrder.orderStatus !== 'returned' && existingOrder.orderStatus !== 'cancelled';

      if (isNowReturnedOrCancelled && wasNotReturnedOrCancelled) {
        for (const item of updatedOrder.items) {
          const { productId, variantId, quantity } = item;
          const product = await Product.findById(productId);
          if (!product) continue; // Or throw an error

          if (variantId) {
            const variant = product.variants.find((v) => v._id.toString() === variantId.toString());
            if (variant) {
              variant.stock += quantity;
            }
          } else {
            product.finalStock += quantity;
          }
          // Restore the bundled products of a combo item as well
          if (product.isCombo) {
            await adjustComboComponentsStock(item, quantity);
          }
          await product.save();
        }
      }

      const isRevertingToActiveStatus =
        (existingOrder.orderStatus === 'returned' || existingOrder.orderStatus === 'cancelled') &&
        ['pending', 'approved', 'intransit', 'delivered'].includes(updatedOrder.orderStatus);

      if (isRevertingToActiveStatus) {
        for (const item of updatedOrder.items) {
          const { productId, variantId, quantity } = item;
          const product = await Product.findById(productId);
          if (!product) continue; // Or throw an error

          if (variantId) {
            const variant = product.variants.find((v) => v._id.toString() === variantId.toString());
            if (variant) {
              variant.stock -= quantity;
            }
          } else {
            product.finalStock -= quantity;
          }
          // Deduct the bundled products of a combo item again
          if (product.isCombo) {
            await adjustComboComponentsStock(item, -quantity);
          }
          await product.save();
        }
      }
    }

    if (updatedOrder.orderStatus === 'delivered' && existingOrder.orderStatus !== 'delivered') {
      updatedOrder.paymentStatus = 'paid';
      await updatedOrder.save();
    }

    const result = await getOrderById(orderId);

    return {
      success: true,
      message: `Order updated successfully`,
      updatedOrder: result,
    };
  } catch (error) {
    throw new Error('Error updating order: ' + error.message);
  }
};

// Delete and order
const deleteOrder = async (orderId) => {
  try {
    // Find the order by ID
    const order = await Order.findById(orderId)
      .populate('items.productId')
      .populate('items.variantId');

    if (!order) throw new Error('Order not found');

    // Restore stock for each item in the order
    for (const item of order.items) {
      const { productId, variantId, quantity } = item;

      const product = await Product.findById(productId);
      if (!product) {
        // Skip stock update if product not found, proceed with order deletion
        continue;
      }

      // Restore the bundled products of a combo item as well
      if (product.isCombo) {
        await adjustComboComponentsStock(item, quantity);
      }

      if (product.variants.length === 0) {
        // If the product doesn't have variants, restore the stock to the product
        product.finalStock += quantity;
        await product.save();
      } else {
        // If the product has variants, find the specific variant and restore the stock
        const variant = product.variants.find((v) => v._id.toString() === variantId.toString());
        if (!variant) {
          // Skip stock update if variant not found
          continue;
        }

        variant.stock += quantity;
        await product.save();
      }
    }

    // Delete the order after updating stock
    await Order.findByIdAndDelete(orderId);

    return { message: 'Order deleted successfully, stock updated' };
  } catch (error) {
    // Abort the transaction if there's an error
    throw new Error('Error deleting order and updating stock: ' + error.message);
  }
};

const getOrderByOrderNo = async (orderNo) => {
  try {
    const order = await Order.findOne({ orderNo })
      .populate('userId')
      .populate({
        path: 'items.productId',
        select:
          '-sizeChart -longDesc -shortDesc -shippingReturn -videoUrl -flags -metaTitle -metaDescription -metaKeywords -searchTags',
        populate: [
          {
            path: 'category',
            select: 'name',
          },
          {
            path: 'variants.attributes.option',
            select: 'name',
          },
        ],
      })
      .populate({
        path: 'items.variantId',
      })
      .sort({ createdAt: -1 })
      .lean();

    if (!order) {
      throw new Error('Order not found');
    }

    // Filter and structure variants for each item
    const finalItems = order.items.map((item) => {
      if (!item.productId || !item.productId.variants || !item.variantId) {
        return item;
      }
      const matchedVariant = item.productId.variants.find(
        (variant) => variant._id.toString() === item.variantId.toString()
      );

      return {
        ...item,
        productId: {
          ...item.productId,
          variants: matchedVariant ? [matchedVariant] : [],
        },
      };
    });
    order.items = finalItems;

    return order;
  } catch (error) {
    throw new Error('Error fetching order by orderNo: ' + error.message);
  }
};

const getOrdersByUserId = async (userId) => {
  try {
    const orders = await Order.find({ userId })
      .populate({
        path: 'items.productId',
        select:
          '-sizeChart -longDesc -shortDesc -shippingReturn -videoUrl -flags -metaTitle -metaDescription -metaKeywords -searchTags',
        populate: [
          {
            path: 'category',
            select: 'name',
          },
          {
            path: 'variants.attributes.option',
            select: 'name',
          },
        ],
      })
      .populate({
        path: 'items.variantId',
      })
      .sort({ createdAt: -1 })
      .lean();

    const totalOrders = orders.length;

    if (totalOrders === 0) {
      throw new Error('No orders found for this user');
    }

    // Clean up and structure variants for all orders
    const updatedOrders = orders.map((order) => {
      const finalItems = order.items.map((item) => {
        if (!item.productId || !item.productId.variants || !item.variantId) {
          return item;
        }
        const matchedVariant = item.productId.variants.find(
          (variant) => variant._id.toString() === item.variantId.toString()
        );

        return {
          ...item,
          productId: {
            ...item.productId,
            variants: matchedVariant ? [matchedVariant] : [],
          },
        };
      });
      order.items = finalItems;
      return order;
    });

    return {
      totalOrders,
      orders: updatedOrders,
    };
  } catch (error) {
    throw new Error('Error fetching orders by userId: ' + error.message);
  }
};

const trackOrderByOrderNoAndPhone = async (orderNo, phone) => {
  const order = await Order.findOne({ orderNo })
    .populate('userId', 'phone')
    .populate({
      path: 'items.productId',
      select:
        '-sizeChart -longDesc -shortDesc -shippingReturn -videoUrl -flags -metaTitle -metaDescription -metaKeywords -searchTags',
      populate: [
        {
          path: 'category',
          select: 'name',
        },
        {
          path: 'variants.attributes.option',
          select: 'name',
        },
      ],
    })
    .populate('items.variantId')
    .lean();

  if (!order) {
    throw new Error('Order not found');
  }

  // Get phone from userId or shippingInfo or fallback to order.phone
  const storedPhone = order.userId?.phone || order.shippingInfo?.mobileNo || order.phone;

  const normalize = (num) => (num || '').replace(/[^0-9]/g, '').replace(/^88/, '');

  if (normalize(storedPhone) !== normalize(phone)) {
    throw new Error('Phone number does not match order');
  }

  // Structure variants for each item
  order.items = order.items.map((item) => {
    if (item.productId?.variants && item.variantId) {
      const matchedVariant = item.productId.variants.find(
        (variant) => variant._id.toString() === item.variantId.toString()
      );

      return {
        ...item,
        productId: {
          ...item.productId,
          variants: matchedVariant ? [matchedVariant] : [],
        },
      };
    }
    return item;
  });

  return order;
};

const updateMultipleOrderStatuses = async (orderIds, orderStatus) => {
  const results = [];
  const errors = [];
  for (const orderId of orderIds) {
    try {
      const result = await updateOrder(orderId, { orderStatus });
      results.push(result.updatedOrder);
    } catch (error) {
      errors.push({ orderId, error: error.message });
    }
  }
  return {
    success: errors.length === 0,
    totalUpdated: results.length,
    totalErrors: errors.length,
    results,
    errors,
  };
};

const bulkDeleteOrders = async (orderIds) => {
  const results = [];
  const errors = [];
  for (const orderId of orderIds) {
    try {
      const result = await deleteOrder(orderId);
      results.push(result);
    } catch (error) {
      errors.push({ orderId, error: error.message });
    }
  }
  return {
    success: errors.length === 0,
    totalDeleted: results.length,
    totalErrors: errors.length,
    results,
    errors,
  };
};

const enrichCustomersWithProducts = async (customers) => {
  if (!Array.isArray(customers) || customers.length === 0) return customers;

  const phones = [
    ...new Set(
      customers
        .map((customer) => customer.phone)
        .filter((phone) => typeof phone === 'string' && phone.trim())
    ),
  ];

  if (phones.length === 0) {
    customers.forEach((customer) => {
      customer.products = [];
      customer.itemCount = 0;
    });
    return customers;
  }

  const productBuckets = await Order.aggregate([
    { $match: { 'shippingInfo.mobileNo': { $in: phones } } },
    { $unwind: '$items' },
    {
      $lookup: {
        from: Product.collection.name,
        localField: 'items.productId',
        foreignField: '_id',
        as: 'productInfo',
      },
    },
    { $unwind: { path: '$productInfo', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: {
          phone: '$shippingInfo.mobileNo',
          productId: '$items.productId',
        },
        name: {
          $first: { $ifNull: ['$productInfo.name', 'Unknown product'] },
        },
        image: {
          $first: {
            $ifNull: [
              '$productInfo.thumbnailImage',
              { $arrayElemAt: ['$productInfo.images', 0] },
            ],
          },
        },
        quantity: { $sum: { $ifNull: ['$items.quantity', 0] } },
        amount: {
          $sum: {
            $multiply: [
              { $ifNull: ['$items.price', 0] },
              { $ifNull: ['$items.quantity', 0] },
            ],
          },
        },
      },
    },
    { $sort: { quantity: -1, amount: -1 } },
    {
      $group: {
        _id: '$_id.phone',
        products: {
          $push: {
            productId: '$_id.productId',
            name: '$name',
            image: '$image',
            quantity: '$quantity',
            amount: '$amount',
          },
        },
        productCount: { $sum: 1 },
        itemCount: { $sum: '$quantity' },
      },
    },
    { $sort: { itemCount: -1 } },
  ]);

  const byPhone = new Map(
    productBuckets.map((bucket) => [bucket._id, bucket])
  );

  customers.forEach((customer) => {
    const bucket = byPhone.get(customer.phone);
    customer.products = bucket?.products ?? [];
    customer.productCount = bucket?.productCount ?? 0;
    customer.itemCount = bucket?.itemCount ?? 0;
  });

  return customers;
};

const getCustomersFromOrders = async (search, page, limit) => {
  try {
    const statusTotals = ORDER_STATUSES.reduce((acc, status) => {
      acc[status] = {
        $sum: { $cond: [{ $eq: ['$orderStatus', status] }, 1, 0] },
      };
      return acc;
    }, {});

    const pipeline = [
      {
        $group: {
          _id: '$shippingInfo.mobileNo',
          fullName: { $last: '$shippingInfo.fullName' },
          email: { $last: '$shippingInfo.email' },
          address: { $last: '$shippingInfo.address' },
          phone: { $last: '$shippingInfo.mobileNo' },
          firstOrderDate: { $min: '$createdAt' },
          lastOrderDate: { $max: '$createdAt' },
          orderCount: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
          ...statusTotals,
        },
      },
      { $sort: { lastOrderDate: -1 } },
    ];

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      pipeline.unshift({
        $match: {
          $or: [
            { 'shippingInfo.fullName': searchRegex },
            { 'shippingInfo.mobileNo': searchRegex },
            { 'shippingInfo.email': searchRegex },
            { 'shippingInfo.address': searchRegex },
          ],
        },
      });
    }

    const countPipeline = [...pipeline, { $count: 'total' }];
    const countResult = await Order.aggregate(countPipeline);
    const totalCustomers = countResult[0]?.total || 0;

    const usePagination = page && limit;
    if (usePagination) {
      const validatedPage = Math.max(1, parseInt(page));
      const validatedLimit = Math.max(1, parseInt(limit));
      pipeline.push({ $skip: (validatedPage - 1) * validatedLimit });
      pipeline.push({ $limit: validatedLimit });
    }

    const customers = await Order.aggregate(pipeline);
    await enrichCustomersWithProducts(customers);

    const totalPages = usePagination ? Math.ceil(totalCustomers / parseInt(limit)) : null;
    const currentPage = usePagination ? parseInt(page) : null;

    return { customers, totalCustomers, totalPages, currentPage };
  } catch (error) {
    throw new Error('Error fetching customers from orders: ' + error.message);
  }
};

// Get the orders immediately before and after the given order in the same
// newest-first order used by the admin order list.
const getAdjacentOrders = async (orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error('Invalid order id');
  }

  const current = await Order.findById(orderId).select('_id createdAt').lean();
  if (!current) {
    throw new Error('Order not found');
  }

  // In a newest-first list, the previous order is the closest newer one and
  // the next order is the closest older one. The _id tie-breaker keeps the
  // navigation stable when several orders share the same createdAt.
  const [previous, next] = await Promise.all([
    Order.findOne({
      $or: [
        { createdAt: { $gt: current.createdAt } },
        { createdAt: current.createdAt, _id: { $gt: current._id } },
      ],
    })
      .sort({ createdAt: 1, _id: 1 })
      .select('_id orderNo createdAt')
      .lean(),
    Order.findOne({
      $or: [
        { createdAt: { $lt: current.createdAt } },
        { createdAt: current.createdAt, _id: { $lt: current._id } },
      ],
    })
      .sort({ createdAt: -1, _id: -1 })
      .select('_id orderNo createdAt')
      .lean(),
  ]);

  return { previous: previous || null, next: next || null };
};

const getOrdersByPhone = async (phone) => {
  try {
    const orders = await Order.find({ 'shippingInfo.mobileNo': phone })
      .populate({
        path: 'items.productId',
        select:
          'name productCode finalPrice finalDiscount finalStock variants images',
      })
      .populate({
        path: 'items.variantId',
      })
      .sort({ createdAt: -1 })
      .lean();
    return orders;
  } catch (error) {
    throw new Error('Error fetching orders by phone: ' + error.message);
  }
};

// Export the functions as an object
module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  getOrderByOrderNo,
  getOrdersByUserId,
  trackOrderByOrderNoAndPhone,
  updateMultipleOrderStatuses,
  bulkDeleteOrders,
  getCustomersFromOrders,
  getOrdersByPhone,
  getAdjacentOrders,
};
