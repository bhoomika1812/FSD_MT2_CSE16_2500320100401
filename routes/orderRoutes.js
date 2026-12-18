const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const CartItem = require('../models/CartItem');
const Product = require('../models/Product');

const ALLOWED_STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ orderDate: -1 });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(order);
  } catch (err) {
    res.status(400).json({ message: 'Invalid order ID' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { userName } = req.body;
    if (!userName || !String(userName).trim()) {
      return res.status(400).json({ message: 'userName is required to place an order' });
    }

    const normalizedUser = String(userName).trim();
    const userCartItems = await CartItem.find({
      userName: new RegExp(`^${normalizedUser}$`, 'i')
    }).populate('productId');

    if (!userCartItems.length) {
      return res.status(400).json({ message: `No items in cart for "${normalizedUser}"` });
    }

    const orderProducts = [];
    let totalAmount = 0;

    for (const item of userCartItems) {
      const product = item.productId;
      if (!product) return res.status(404).json({ message: 'Product no longer exists' });
      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.productName}". Available: ${product.stock}`
        });
      }
      const subtotal = Number((Number(product.price) * Number(item.quantity)).toFixed(2));
      totalAmount += subtotal;
      orderProducts.push({
        productId: product._id,
        productName: product.productName,
        category: product.category,
        price: Number(product.price),
        quantity: Number(item.quantity),
        subtotal
      });
    }

    for (const item of userCartItems) {
      await Product.findByIdAndUpdate(item.productId._id, {
        $inc: { stock: -Number(item.quantity) }
      });
    }

    await CartItem.deleteMany({ userName: new RegExp(`^${normalizedUser}$`, 'i') });

    const newOrder = await Order.create({
      userName: normalizedUser,
      products: orderProducts,
      totalAmount: Number(totalAmount.toFixed(2)),
      orderStatus: 'Placed'
    });

    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/status (matches teacher sheet)
router.put('/:id/status', async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!orderStatus || !ALLOWED_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        message: `Invalid orderStatus. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { new: true, runValidators: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;