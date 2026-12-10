const User = require('../models/UserModel'); // Import the User model
const orderService = require('../services/orderService');
const orderSpamProtectionService = require('../services/OrderSpamProtectionService');
const BlockedPhone = require('../models/BlockedPhone');

/** Resolve the real client IP, accounting for proxies (x-forwarded-for). */
const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = String(forwarded).split(',').map((ip) => ip.trim());
    const ip = ips[0] || req.ip || req.socket.remoteAddress || '';
    return normalizeIp(ip);
  }
  const ip = req.ip || req.socket.remoteAddress || '';
  return normalizeIp(ip);
};

/** Normalize IPv6 loopback (::1) to IPv4 (127.0.0.1) for cleaner local dev display. */
const normalizeIp = (ip) => {
  if (!ip || ip === '::1' || ip === '::ffff:127.0.0.1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) return ip.replace('::ffff:', '');
  return ip;
};

/** Capture a short device description from the user-agent header. */
const getDeviceInfo = (req) => {
  return req.headers['user-agent'] || '';
};

const createOrder = async (req, res) => {
  try {
    const { userId, rewardPointsUsed = 0, ...orderData } = req.body;

    let user = null;

    if (userId) {
      user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const rewardPointsUsedNumber = Number(rewardPointsUsed);
      const userRewardPoints = Number(user.rewardPoints || 0);

      if (rewardPointsUsedNumber > userRewardPoints) {
        return res.status(400).json({
          success: false,
          message: 'You cannot use more reward points than you have available.',
        });
      }
    }

    // Order spam protection: block repeat orders from the same phone/IP
    // within the configured cooldown window.
    const spamCheck = await orderSpamProtectionService.checkSpamProtection({
      phone: orderData?.shippingInfo?.mobileNo || '',
      ip: getClientIp(req),
    });
    if (!spamCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: spamCheck.reason || 'Too many requests. Please try again later.',
      });
    }

    // Mobile Number Blocklist: block orders from mobile numbers on the blocklist
    // (only when the blocklist feature is enabled).
    const phone = orderData?.shippingInfo?.mobileNo;
    if (phone) {
      const { enabled: blocklistEnabled } = await BlockedPhone.getConfig();
      if (blocklistEnabled) {
        const blocked = await BlockedPhone.exists({
          phone: String(phone).trim(),
        });
        if (blocked) {
          return res.status(403).json({
            success: false,
            message:
              'Orders from this mobile number are blocked. Please contact support.',
          });
        }
      }
    }

    // Web (customer) orders must never trust client-supplied specialDiscount.
    // Only admin-created orders may set a special discount.
    const isAdminOrder = orderData.orderSource === 'admin';
    const sanitizedOrderData = { ...orderData };
    if (!isAdminOrder) {
      delete sanitizedOrderData.specialDiscount;
    }

    // Deduct reward points BEFORE order creation so the deduction and the
    // order are atomic. Refund if order creation fails.
    if (user && rewardPointsUsed > 0) {
      user.rewardPoints -= Number(rewardPointsUsed);
      await user.save();
    }

    try {
      const order = await orderService.createOrder(
        {
          ...sanitizedOrderData,
          rewardPointsUsed,
          ipAddress: getClientIp(req),
          deviceInfo: getDeviceInfo(req),
        },
        userId || null
      );

      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        order,
      });
    } catch (orderError) {
      // Refund the deducted points if order creation failed
      if (user && rewardPointsUsed > 0) {
        user.rewardPoints += Number(rewardPointsUsed);
        await user.save();
      }
      throw orderError;
    }
  } catch (error) {
    console.error('Order Creation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating order: ' + error.message,
    });
  }
};

// Create order from admin
const createAdminOrder = async (req, res) => {
  try {
    const { userId, rewardPointsUsed = 0, ...orderData } = req.body;

    let user = null;

    if (userId) {
      user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const rewardPointsUsedNumber = Number(rewardPointsUsed);
      const userRewardPoints = Number(user.rewardPoints || 0);

      if (rewardPointsUsedNumber > userRewardPoints) {
        return res.status(400).json({
          success: false,
          message: 'You cannot use more reward points than you have available.',
        });
      }
    }

    // Order spam protection: block repeat orders from the same phone/IP
    // within the configured cooldown window (applies to admin-created orders too).
    const spamCheck = await orderSpamProtectionService.checkSpamProtection({
      phone: orderData?.shippingInfo?.mobileNo || '',
      ip: getClientIp(req),
    });
    if (!spamCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: spamCheck.reason || 'Too many requests. Please try again later.',
      });
    }

    // Create order with admin source
    const order = await orderService.createOrder(
      {
        ...orderData,
        rewardPointsUsed,
        orderSource: 'admin',
        ipAddress: getClientIp(req),
        deviceInfo: getDeviceInfo(req),
      },
      userId || null
    );

    if (user && rewardPointsUsed > 0) {
      user.rewardPoints -= Number(rewardPointsUsed);
      await user.save();
    }

    res.status(201).json({
      success: true,
      message: 'Admin order created successfully',
      order,
    });
  } catch (error) {
    console.error('Admin Order Creation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating admin order: ' + error.message,
    });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const { orderStatus, page, limit, search, startDate, endDate } = req.query;

    const filter = {};
    if (orderStatus) {
      filter.orderStatus = orderStatus;
    }

    const usePagination = page && limit;
    const pageNum = usePagination ? parseInt(page) : null;
    const limitNum = usePagination ? parseInt(limit) : null;

    const { totalOrders, orders, totalPages, currentPage } = await orderService.getAllOrders(
      filter,
      pageNum,
      limitNum,
      search,
      startDate,
      endDate
    );

    res.status(200).json({
      success: true,
      totalOrders,
      totalPages,
      currentPage,
      orders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get previous and next order for navigation
const getAdjacentOrders = async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await orderService.getAdjacentOrders(orderId);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  const { orderId } = req.params;
  try {
    const order = await orderService.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update an order
const updateOrder = async (req, res) => {
  const { orderId } = req.params;
  const updateData = req.body;
  try {
    // Add admin info to track who updated the order
    if (req.admin) {
      updateData.updatedBy = req.admin._id;
      updateData.updatedByName = req.admin.name || req.admin.email;
    }
    const updatedOrder = await orderService.updateOrder(orderId, updateData);
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({
      success: true,
      message: 'Order updated successfully',
      updatedOrder,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete an order
const deleteOrder = async (req, res) => {
  const { orderId } = req.params;
  try {
    const deletedOrder = await orderService.deleteOrder(orderId);
    if (!deletedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get order by Order No
const getOrderByOrderNo = async (req, res) => {
  const { orderNo } = req.params;
  try {
    const order = await orderService.getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get oder by Registered User
const getOrdersForUser = async (req, res) => {
  try {
    const requestedUserId = req.params.userId; // get userId from URL parameter

    if (!requestedUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    // Users can only fetch their own orders. Admin endpoints exist separately.
    if (req.user._id.toString() !== requestedUserId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own orders.',
      });
    }

    const result = await orderService.getOrdersByUserId(requestedUserId);

    if (!result || result.totalOrders === 0) {
      return res.status(404).json({ success: false, message: 'No orders found for this user' });
    }

    return res.status(200).json({
      success: true,
      totalOrders: result.totalOrders,
      orders: result.orders,
    });
  } catch (error) {
    console.error('Fetch error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Unknown error occurred while fetching orders',
    });
  }
};

const trackOrderByOrderNoAndPhone = async (req, res) => {
  try {
    const { orderNo, phone } = req.body;

    if (!orderNo || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Order number and phone are required',
      });
    }

    const order = await orderService.trackOrderByOrderNoAndPhone(orderNo, phone);

    return res.status(200).json({ success: true, order });
  } catch (error) {
    if (
      error.message === 'Order not found' ||
      error.message === 'Phone number does not match order'
    ) {
      return res.status(404).json({ success: false, message: error.message });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Update multiple order statuses
const updateMultipleOrderStatuses = async (req, res) => {
  const { orderIds, orderStatus } = req.body;
  if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Order IDs are required and must be an array.',
    });
  }
  if (!orderStatus) {
    return res.status(400).json({ success: false, message: 'Order status is required.' });
  }
  try {
    const result = await orderService.updateMultipleOrderStatuses(orderIds, orderStatus);
    res.status(200).json({
      success: true,
      message: `${result.totalUpdated} orders updated successfully.`,
      ...result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Bulk delete orders
const bulkDeleteOrders = async (req, res) => {
  const { orderIds } = req.body;
  if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Order IDs are required and must be an array.',
    });
  }
  try {
    const result = await orderService.bulkDeleteOrders(orderIds);
    res.status(200).json({
      success: true,
      message: `${result.totalDeleted} orders deleted successfully.`,
      ...result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCustomersFromOrders = async (req, res) => {
  try {
    const { search, page, limit } = req.query;
    const result = await orderService.getCustomersFromOrders(search, page, limit);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getOrdersByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone is required' });
    }
    const orders = await orderService.getOrdersByPhone(phone);
    res.status(200).json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Exporting the controller functions
module.exports = {
  createOrder,
  createAdminOrder,
  getAllOrders,
  getAdjacentOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  getOrderByOrderNo,
  getOrdersForUser,
  trackOrderByOrderNoAndPhone,
  updateMultipleOrderStatuses,
  bulkDeleteOrders,
  getCustomersFromOrders,
  getOrdersByPhone,
};
