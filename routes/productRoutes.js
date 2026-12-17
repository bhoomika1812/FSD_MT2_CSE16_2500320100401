const express = require('express');
const router = express.Router();

// Temporary in-memory storage (we will replace this with MongoDB/Mongoose later)
let products = [
  {
    id: 1,
    productName: 'Wireless Mouse',
    category: 'Electronics',
    price: 799,
    stock: 25,
    description: 'Ergonomic optical wireless mouse with USB receiver',
    createdAt: new Date().toISOString()
  }
];
let nextId = 2;

// GET all products
router.get('/', (req, res) => {
  res.status(200).json(products);
});

// GET single product by ID
router.get('/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.status(200).json(product);
});

// POST create a new product
router.post('/', (req, res) => {
  const { productName, category, price, stock, description } = req.body;

  if (!productName || !category || price === undefined || stock === undefined) {
    return res.status(400).json({ message: 'productName, category, price, and stock are required' });
  }

  const newProduct = {
    id: nextId++,
    productName: String(productName),
    category: String(category),
    price: Number(price),
    stock: Number(stock),
    description: description ? String(description) : '',
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

// PUT update a product
router.put('/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const { productName, category, price, stock, description } = req.body;

  if (productName !== undefined) product.productName = String(productName);
  if (category !== undefined) product.category = String(category);
  if (price !== undefined) product.price = Number(price);
  if (stock !== undefined) product.stock = Number(stock);
  if (description !== undefined) product.description = String(description);

  res.status(200).json(product);
});

// DELETE a product
router.delete('/:id', (req, res) => {
  const index = products.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const deleted = products.splice(index, 1);
  res.status(200).json({ message: 'Product deleted', product: deleted[0] });
});

router.products = products;

module.exports = router;