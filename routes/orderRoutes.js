const express = require('express');
const router = express.Router();
const productRoutes = require('./productRoutes');
const cartRoutes = require('./cartRoutes');

// Temporary in-memory order storage (replace with MongoDB/Mongoose later)
let orders = [];
let nextOrderId = 1;

const ALLOWED_STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// GET all orders (optional filter by ?userName=...)
router.get('/', (req, res) => {
  const { userName } = req.query;
  const result = userName
    ? orders.filter((o) => o.userName.toLowerCase() === String(userName).toLowerCase())
    : orders;

  res.status(200).json(result);
});

// GET single order by ID
router.get('/:id', (req, res) => {
  const order = orders.find((o) => o.id === parseInt(req.params.id, 10));
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  res.status(200).json(order);
});

// POST place a new order from the user's cart
router.post('/', (req, res) => {
  const { userName } = req.body;

  if (!userName || !String(userName).trim()) {
    return res.status(400).json({ message: 'userName is required to place an order' });
  }

  const normalizedUser = String(userName).trim();
  const userCartItems = cartRoutes.cartItems.filter(
    (item) => item.userName.toLowerCase() === normalizedUser.toLowerCase()
  );

  if (!userCartItems.length) {
    return res.status(400).json({ message: `No items in cart for "${normalizedUser}"` });
  }

  const orderProducts = [];
  let totalAmount = 0;

  // Validate products and stock before mutating anything
  for (const item of userCartItems) {
    const product = productRoutes.products.find(
      (p) => String(p.id) === String(item.productId)
    );

    if (!product) {
      return res.status(404).json({
        message: `Product ID ${item.productId} no longer exists`
      });
    }

    if (product.stock < item.quantity) {
      return res.status(400).json({
        message: `Insufficient stock for "${product.productName}". Available: ${product.stock}, Requested: ${item.quantity}`
      });
    }

    const subtotal = Number((Number(product.price) * Number(item.quantity)).toFixed(2));
    totalAmount += subtotal;

    orderProducts.push({
      productId: product.id,
      productName: product.productName,
      category: product.category,
      price: Number(product.price),
      quantity: Number(item.quantity),
      subtotal
    });
  }

  // Deduct stock
  for (const item of userCartItems) {
    const product = productRoutes.products.find(
      (p) => String(p.id) === String(item.productId)
    );
    product.stock = Number(product.stock) - Number(item.quantity);
  }

  // Remove placed items from cart
  cartRoutes.cartItems = cartRoutes.cartItems.filter(
    (item) => item.userName.toLowerCase() !== normalizedUser.toLowerCase()
  );

  const newOrder = {
    id: nextOrderId++,
    userName: normalizedUser,
    products: orderProducts,
    totalAmount: Number(totalAmount.toFixed(2)),
    orderStatus: 'Placed',
    orderDate: new Date().toISOString()
  };

  orders.push(newOrder);
  res.status(201).json(newOrder);
});

// PUT update orderStatus
router.put('/:id', (req, res) => {
  const order = orders.find((o) => o.id === parseInt(req.params.id, 10));
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const { orderStatus } = req.body;
  if (!orderStatus || !ALLOWED_STATUSES.includes(orderStatus)) {
    return res.status(400).json({
      message: `Invalid orderStatus. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
    });
  }

  order.orderStatus = orderStatus;
  res.status(200).json(order);
});

// DELETE / cancel an order
router.delete('/:id', (req, res) => {
  const index = orders.findIndex((o) => o.id === parseInt(req.params.id, 10));
  if (index === -1) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const [removed] = orders.splice(index, 1);
  res.status(200).json({ message: 'Order deleted', order: removed });
});

router.orders = orders;

module.exports = router;