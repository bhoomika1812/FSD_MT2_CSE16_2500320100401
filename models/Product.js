const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productName: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  price: {
    type: Number,
    required: true,
    validate: {
      validator: (v) => v > 0,
      message: 'Price must be greater than zero'
    }
  },
  stock: { type: Number, required: true, min: 0 },
  description: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

productSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_, ret) => {
    ret.id = ret._id.toString();
    return ret;
  }
});

module.exports = mongoose.model('Product', productSchema);