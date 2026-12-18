const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

router.get('/', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(product);
  } catch (err) {
    res.status(400).json({ message: 'Invalid product ID' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { productName, category, price, stock, description } = req.body;
    if (!productName || !category || price === undefined || stock === undefined) {
      return res.status(400).json({
        message: 'productName, category, price, and stock are required'
      });
    }
    if (Number(price) <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero' });
    }
    if (Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    const product = await Product.create({
      productName,
      category,
      price: Number(price),
      stock: Number(stock),
      description: description || ''
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { productName, category, price, stock, description } = req.body;
    if (price !== undefined && Number(price) <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        ...(productName !== undefined && { productName }),
        ...(category !== undefined && { category }),
        ...(price !== undefined && { price: Number(price) }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(description !== undefined && { description })
      },
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json({ message: 'Product deleted', product });
  } catch (err) {
    res.status(400).json({ message: 'Invalid product ID' });
  }
});

module.exports = router;