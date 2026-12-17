const API_URL = '/api/products';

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

async function fetchProducts() {
  const res = await fetch(API_URL);
  const products = await res.json();
  renderProducts(products);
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
        <td>${p.productName}</td>
        <td>${p.category}</td>
        <td>₹${p.price}</td>
        <td>${p.stock}</td>
        <td>${p.description || '-'}</td>
        <td>${new Date(p.createdAt).toLocaleDateString()}</td>
        <td>
          <button class="small" onclick='editProduct(${JSON.stringify(p)})'>Edit</button>
          <button class="small danger" onclick="deleteProduct(${p.id})">Delete</button>
        </td>
      </tr>
    `
    )
    .join('');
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
  const url = id ? `${API_URL}/${id}` : API_URL;

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    resetForm();
    fetchProducts();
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
  await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  fetchProducts();
}

function resetForm() {
  form.reset();
  idInput.value = '';
  formTitle.textContent = 'Add Product';
  submitBtn.textContent = 'Add Product';
  cancelBtn.classList.add('hidden');
}

cancelBtn.addEventListener('click', resetForm);

fetchProducts();