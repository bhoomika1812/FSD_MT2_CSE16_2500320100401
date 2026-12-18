const express = require('express');
const router = express.Router();
const CartItem = require('../models/CartItem');
const Product = require('../models/Product');

function formatCartItem(item) {
  const product = item.productId && typeof item.productId === 'object' ? item.productId : null;
  const price = product ? Number(product.price) : 0;
  const quantity = Number(item.quantity);

  return {
    id: item._id.toString(),
    userName: item.userName,
    productId: product ? product._id.toString() : item.productId,
    productName: product ? product.productName : 'Product not found',
    category: product ? product.category : '-',
    price,
    stock: product ? product.stock : 0,
    quantity,
    subtotal: Number((price * quantity).toFixed(2)),
    addedAt: item.addedAt
  };
}

// GET /api/cart/:userName (matches teacher sheet)
router.get('/:userName', async (req, res) => {
  try {
    const userName = req.params.userName.trim();
    const items = await CartItem.find({
      userName: new RegExp(`^${userName}$`, 'i')
    })
      .populate('productId')
      .sort({ addedAt: -1 });

    const formatted = items.map(formatCartItem);
    const totalAmount = formatted.reduce((sum, item) => sum + item.subtotal, 0);

    res.status(200).json({
      userName,
      items: formatted,
      totalAmount: Number(totalAmount.toFixed(2))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Optional GET /api/cart for convenience
router.get('/', async (req, res) => {
  try {
    const items = await CartItem.find().populate('productId').sort({ addedAt: -1 });
    const formatted = items.map(formatCartItem);
    const totalAmount = formatted.reduce((sum, item) => sum + item.subtotal, 0);
    res.status(200).json({ items: formatted, totalAmount: Number(totalAmount.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { userName, productId, quantity } = req.body;
    const qty = Number(quantity);
    if (!userName || !String(userName).trim() || !productId || !Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        message: 'userName, productId, and a valid quantity (>= 1) are required'
      });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Referenced product does not exist' });

    const normalizedUser = String(userName).trim();
    const existing = await CartItem.findOne({
      userName: new RegExp(`^${normalizedUser}$`, 'i'),
      productId
    });

    if (existing) {
      const updatedQty = existing.quantity + qty;
      if (product.stock < updatedQty) {
        return res.status(400).json({ message: `Insufficient stock. Available stock: ${product.stock}` });
      }
      existing.quantity = updatedQty;
      await existing.save();
      await existing.populate('productId');
      return res.status(200).json(formatCartItem(existing));
    }

    if (product.stock < qty) {
      return res.status(400).json({ message: `Insufficient stock. Available stock: ${product.stock}` });
    }

    const newItem = await CartItem.create({ userName: normalizedUser, productId, quantity: qty });
    await newItem.populate('productId');
    res.status(201).json(formatCartItem(newItem));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const qty = Number(req.body.quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    const item = await CartItem.findById(req.params.id).populate('productId');
    if (!item) return res.status(404).json({ message: 'Cart item not found' });
    if (item.productId && item.productId.stock < qty) {
      return res.status(400).json({ message: `Insufficient stock. Available stock: ${item.productId.stock}` });
    }

    item.quantity = qty;
    await item.save();
    res.status(200).json(formatCartItem(item));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const removed = await CartItem.findByIdAndDelete(req.params.id).populate('productId');
    if (!removed) return res.status(404).json({ message: 'Cart item not found' });
    res.status(200).json({ message: 'Item removed from cart', item: formatCartItem(removed) });
  } catch (err) {
    res.status(400).json({ message: 'Invalid cart item ID' });
  }
});

module.exports = router;