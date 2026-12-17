const express = require('express');
const router = express.Router();
const productRoutes = require('./productRoutes');

// Temporary in-memory cart storage (replace with MongoDB/Mongoose later)
let cartItems = [];
let nextCartId = 1;

// Helper to enrich cart items with product details & subtotal
function formatCartItem(item) {
  const product = productRoutes.products.find(
    (p) => String(p.id) === String(item.productId)
  );
  const price = product ? Number(product.price) : 0;
  const quantity = Number(item.quantity);

  return {
    id: item.id,
    userName: item.userName,
    productId: item.productId,
    productName: product ? product.productName : 'Product not found',
    category: product ? product.category : '-',
    price,
    stock: product ? product.stock : 0,
    quantity,
    subtotal: Number((price * quantity).toFixed(2)),
    addedAt: item.addedAt
  };
}

// GET all cart items (optional filter by ?userName=...)
router.get('/', (req, res) => {
  const { userName } = req.query;
  const filtered = userName
    ? cartItems.filter((item) => item.userName.toLowerCase() === String(userName).toLowerCase())
    : cartItems;

  const formatted = filtered.map(formatCartItem);
  const totalAmount = formatted.reduce((sum, item) => sum + item.subtotal, 0);

  res.status(200).json({
    items: formatted,
    totalAmount: Number(totalAmount.toFixed(2))
  });
});

// POST add item to cart (or increment quantity if same userName + productId exists)
router.post('/', (req, res) => {
  const { userName, productId, quantity } = req.body;
  const qty = Number(quantity);

  if (!userName || !String(userName).trim() || productId === undefined || productId === '' || !Number.isFinite(qty) || qty < 1) {
    return res.status(400).json({
      message: 'userName, productId, and a valid quantity (>= 1) are required'
    });
  }

  const product = productRoutes.products.find(
    (p) => String(p.id) === String(productId)
  );
  if (!product) {
    return res.status(404).json({ message: 'Referenced product does not exist' });
  }

  const existing = cartItems.find(
    (item) =>
      item.userName.toLowerCase() === String(userName).trim().toLowerCase() &&
      String(item.productId) === String(productId)
  );

  if (existing) {
    const updatedQty = existing.quantity + qty;
    if (product.stock < updatedQty) {
      return res.status(400).json({
        message: `Insufficient stock. Available stock: ${product.stock}`
      });
    }
    existing.quantity = updatedQty;
    return res.status(200).json(formatCartItem(existing));
  }

  if (product.stock < qty) {
    return res.status(400).json({
      message: `Insufficient stock. Available stock: ${product.stock}`
    });
  }

  const newItem = {
    id: nextCartId++,
    userName: String(userName).trim(),
    productId: Number.isNaN(Number(productId)) ? String(productId) : Number(productId),
    quantity: qty,
    addedAt: new Date().toISOString()
  };

  cartItems.push(newItem);
  res.status(201).json(formatCartItem(newItem));
});

// PUT update cart item quantity
router.put('/:id', (req, res) => {
  const item = cartItems.find((c) => c.id === parseInt(req.params.id, 10));
  if (!item) {
    return res.status(404).json({ message: 'Cart item not found' });
  }

  const qty = Number(req.body.quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    return res.status(400).json({ message: 'Quantity must be at least 1' });
  }

  const product = productRoutes.products.find(
    (p) => String(p.id) === String(item.productId)
  );
  if (product && product.stock < qty) {
    return res.status(400).json({
      message: `Insufficient stock. Available stock: ${product.stock}`
    });
  }

  item.quantity = qty;
  res.status(200).json(formatCartItem(item));
});

// DELETE remove item from cart
router.delete('/:id', (req, res) => {
  const index = cartItems.findIndex((c) => c.id === parseInt(req.params.id, 10));
  if (index === -1) {
    return res.status(404).json({ message: 'Cart item not found' });
  }

  const [removed] = cartItems.splice(index, 1);
  res.status(200).json({ message: 'Item removed from cart', item: formatCartItem(removed) });
});

router.cartItems = cartItems;

module.exports = router;