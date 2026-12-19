const PRODUCTS_API = '/api/products';
const CART_API = '/api/cart';
const ORDERS_API = '/api/orders';

// Product DOM elements
const form = document.getElementById('product-form');
const productList = document.getElementById('product-list');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

const idInput = document.getElementById('product-id');
const nameInput = document.getElementById('productName');
const categoryInput = document.getElementById('category');
const priceInput = document.getElementById('price');
const stockInput = document.getElementById('stock');
const descInput = document.getElementById('description');

// Cart DOM elements
const cartForm = document.getElementById('cart-form');
const cartUserInput = document.getElementById('cartUserName');
const cartProductSelect = document.getElementById('cartProductId');
const cartQtyInput = document.getElementById('cartQuantity');
const cartList = document.getElementById('cart-list');
const cartTotalEl = document.getElementById('cart-total');
const cartMessageEl = document.getElementById('cart-message');

// Order DOM elements
const orderForm = document.getElementById('order-form');
const orderUserInput = document.getElementById('orderUserName');
const orderList = document.getElementById('order-list');
const orderMessageEl = document.getElementById('order-message');

// --- MODULE 1: PRODUCTS ---
async function fetchProducts() {
  const res = await fetch(PRODUCTS_API);
  const products = await res.json();
  renderProducts(products);
  populateProductDropdown(products);
}

function renderProducts(products) {
  if (!products.length) {
    productList.innerHTML = '<tr><td colspan="8">No products added yet.</td></tr>';
    return;
  }

  productList.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td>${escapeHtml(p.productName)}</td>
        <td>${escapeHtml(p.category)}</td>
        <td>₹${p.price}</td>
        <td>${p.stock}</td>
        <td>${escapeHtml(p.description || '-')}</td>
        <td>${new Date(p.createdAt).toLocaleDateString()}</td>
        <td>
          <button class="small" onclick='editProduct(${JSON.stringify(p)})'>Edit</button>
          <button class="small danger" onclick="deleteProduct('${p.id}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join('');
}

function populateProductDropdown(products) {
  const selectedValue = cartProductSelect.value;
  cartProductSelect.innerHTML =
    '<option value="">Select a product</option>' +
    products
      .map(
        (p) =>
          `<option value="${p.id}">${escapeHtml(p.productName)} (₹${p.price}, Stock: ${p.stock})</option>`
      )
      .join('');
  if (selectedValue) {
    cartProductSelect.value = selectedValue;
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    productName: nameInput.value.trim(),
    category: categoryInput.value.trim(),
    price: Number(priceInput.value),
    stock: Number(stockInput.value),
    description: descInput.value.trim()
  };

  const id = idInput.value;
  const method = id ? 'PUT' : 'POST';
  const url = id ? `${PRODUCTS_API}/${id}` : PRODUCTS_API;

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    resetForm();
    fetchProducts();
    fetchCart();
  }
});

function editProduct(product) {
  idInput.value = product.id;
  nameInput.value = product.productName;
  categoryInput.value = product.category;
  priceInput.value = product.price;
  stockInput.value = product.stock;
  descInput.value = product.description || '';

  formTitle.textContent = 'Edit Product';
  submitBtn.textContent = 'Update Product';
  cancelBtn.classList.remove('hidden');
}

async function deleteProduct(id) {
  await fetch(`${PRODUCTS_API}/${id}`, { method: 'DELETE' });
  fetchProducts();
  fetchCart();
}

function resetForm() {
  form.reset();
  idInput.value = '';
  formTitle.textContent = 'Add Product';
  submitBtn.textContent = 'Add Product';
  cancelBtn.classList.add('hidden');
}

cancelBtn.addEventListener('click', resetForm);

// --- MODULE 2: SHOPPING CART ---
async function fetchCart(userName = '') {
  const url = userName ? `${CART_API}/${encodeURIComponent(userName)}` : CART_API;
  const res = await fetch(url);
  const data = await res.json();
  renderCart(data.items || [], data.totalAmount || 0);
}

function renderCart(items, totalAmount) {
  if (!items.length) {
    cartList.innerHTML = '<tr><td colspan="8">Your cart is empty.</td></tr>';
    cartTotalEl.textContent = '0';
    return;
  }

  cartList.innerHTML = items
    .map(
      (item) => `
      <tr>
        <td>${item.id}</td>
        <td>${escapeHtml(item.userName)}</td>
        <td>${escapeHtml(item.productName)}</td>
        <td>₹${item.price}</td>
        <td>
          <input
            type="number"
            min="1"
            value="${item.quantity}"
            id="qty-${item.id}"
            class="qty-input"
          />
        </td>
        <td>₹${item.subtotal}</td>
        <td>${new Date(item.addedAt).toLocaleDateString()}</td>
        <td>
          <button class="small" onclick="updateCartQty('${item.id}')">Update</button>
          <button class="small danger" onclick="removeCartItem('${item.id}')">Remove</button>
        </td>
      </tr>
    `
    )
    .join('');

  cartTotalEl.textContent = totalAmount;
}

cartForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  cartMessageEl.textContent = '';

  const payload = {
    userName: cartUserInput.value.trim(),
    productId: cartProductSelect.value,
    quantity: Number(cartQtyInput.value)
  };

  const res = await fetch(CART_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    cartMessageEl.textContent = data.message || 'Could not add item to cart.';
    return;
  }

  cartQtyInput.value = 1;
  fetchCart();
});

async function updateCartQty(cartItemId) {
  cartMessageEl.textContent = '';
  const qtyInput = document.getElementById(`qty-${cartItemId}`);
  const quantity = Number(qtyInput.value);

  const res = await fetch(`${CART_API}/${cartItemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity })
  });

  const data = await res.json();
  if (!res.ok) {
    cartMessageEl.textContent = data.message || 'Could not update quantity.';
    fetchCart();
    return;
  }

  fetchCart();
}

async function removeCartItem(cartItemId) {
  cartMessageEl.textContent = '';
  await fetch(`${CART_API}/${cartItemId}`, { method: 'DELETE' });
  fetchCart();
}

// --- MODULE 3: ORDERS ---
async function fetchOrders() {
  const res = await fetch(ORDERS_API);
  const orders = await res.json();
  renderOrders(orders);
}

function renderOrders(orders) {
  if (!orders.length) {
    orderList.innerHTML = '<tr><td colspan="7">No orders placed yet.</td></tr>';
    return;
  }

  const statuses = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  orderList.innerHTML = orders
    .map((o) => {
      const itemsHtml = (o.products || [])
        .map(
          (item) =>
            `<li>${escapeHtml(item.productName)} &times; ${item.quantity} (₹${item.subtotal})</li>`
        )
        .join('');

      const optionsHtml = statuses
        .map(
          (st) =>
            `<option value="${st}" ${o.orderStatus === st ? 'selected' : ''}>${st}</option>`
        )
        .join('');

      return `
        <tr>
          <td>${o.id}</td>
          <td>${escapeHtml(o.userName)}</td>
          <td><ul class="order-items-list">${itemsHtml}</ul></td>
          <td>₹${o.totalAmount}</td>
          <td>${escapeHtml(o.orderStatus)}</td>
          <td>${new Date(o.orderDate).toLocaleDateString()}</td>
          <td>
            <select id="status-${o.id}" class="status-select">${optionsHtml}</select>
            <button class="small" onclick="updateOrderStatus('${o.id}')">Save</button>
            <button class="small danger" onclick="deleteOrder('${o.id}')">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');
}

orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  orderMessageEl.textContent = '';

  const userName = orderUserInput.value.trim();
  const res = await fetch(ORDERS_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userName })
  });

  const data = await res.json();
  if (!res.ok) {
    orderMessageEl.textContent = data.message || 'Could not place order.';
    return;
  }

  orderUserInput.value = '';
  fetchProducts();
  fetchCart();
  fetchOrders();
});

async function updateOrderStatus(orderId) {
  orderMessageEl.textContent = '';
  const selectEl = document.getElementById(`status-${orderId}`);
  const orderStatus = selectEl.value;

  const res = await fetch(`${ORDERS_API}/${orderId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderStatus })
  });

  const data = await res.json();
  if (!res.ok) {
    orderMessageEl.textContent = data.message || 'Could not update order status.';
    return;
  }

  fetchOrders();
}

async function deleteOrder(orderId) {
  orderMessageEl.textContent = '';
  await fetch(`${ORDERS_API}/${orderId}`, { method: 'DELETE' });
  fetchOrders();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Initial load
fetchProducts();
fetchCart();
fetchOrders();