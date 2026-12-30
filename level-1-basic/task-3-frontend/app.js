'use strict';

const API_URL = 'http://localhost:4000/api/products';
const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const byId = (id) => document.getElementById(id);

const list = byId('product-list');
const statusText = byId('status');
const search = byId('search');
const categoryFilter = byId('category-filter');
const dialog = byId('product-dialog');
const form = byId('product-form');
const formError = byId('form-error');

let products = [];
let editingId = null;

async function request(path = '', options = {}) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      ...options,
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch {
    throw new Error('Cannot reach the API. Start the Task 2 server, then reload this page.');
  }

  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) {
    const details = Object.entries(body.error.details ?? {}).map(([field, text]) => `${field} ${text}`);
    throw new Error(details.length ? `Please fix: ${details.join('; ')}.` : body.error.message);
  }
  return body.data;
}

function showStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle('error', isError);
}

// textContent is used for all API data, so product text can never run as HTML.
function createCard(product) {
  const card = byId('product-template').content.cloneNode(true);
  const set = (selector, text) => { card.querySelector(selector).textContent = text; };

  set('.category', product.category);
  set('.name', product.name);
  set('.description', product.description);
  set('.price', formatPrice.format(product.price));
  set('.stock', product.stock > 0 ? `${product.stock} in stock` : 'Out of stock');
  card.querySelector('.stock').classList.toggle('out', product.stock === 0);

  const edit = card.querySelector('.edit');
  edit.setAttribute('aria-label', `Edit ${product.name}`);
  edit.addEventListener('click', () => openForm(product));

  const remove = card.querySelector('.delete');
  remove.setAttribute('aria-label', `Delete ${product.name}`);
  remove.addEventListener('click', () => deleteProduct(product));
  return card;
}

function render() {
  const term = search.value.trim().toLowerCase();
  const visible = products.filter(
    (product) =>
      `${product.name} ${product.description}`.toLowerCase().includes(term) &&
      (!categoryFilter.value || product.category === categoryFilter.value),
  );

  list.replaceChildren(...visible.map(createCard));
  if (products.length === 0) showStatus('No products yet. Add the first one.');
  else if (visible.length === 0) showStatus('No products match your search.');
  else showStatus(`Showing ${visible.length} of ${products.length} products`);
}

function renderCategories() {
  const selected = categoryFilter.value;
  const categories = [...new Set(products.map((product) => product.category))].sort();
  categoryFilter.replaceChildren(
    new Option('All categories', ''),
    ...categories.map((category) => new Option(category, category)),
  );
  categoryFilter.value = categories.includes(selected) ? selected : '';
  byId('category-options').replaceChildren(...categories.map((category) => new Option('', category)));
}

async function loadProducts() {
  if (products.length === 0) showStatus('Loading products…');
  try {
    products = await request();
    renderCategories();
    render();
  } catch (error) {
    showStatus(error.message, true);
  }
}

function openForm(product) {
  editingId = product?.id ?? null;
  form.reset();
  formError.textContent = '';
  byId('dialog-title').textContent = product ? 'Edit product' : 'Add product';
  if (product) {
    for (const name of ['name', 'description', 'category', 'price', 'stock']) {
      form.elements[name].value = product[name];
    }
  }
  dialog.showModal();
}

async function saveProduct(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  // An empty number field is left out so the API reports it as missing instead of reading it as 0.
  data.price = data.price === '' ? undefined : Number(data.price);
  data.stock = data.stock === '' ? undefined : Number(data.stock);

  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    await request(editingId ? `/${editingId}` : '', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    });
    dialog.close();
    await loadProducts();
  } catch (error) {
    formError.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
}

async function deleteProduct(product) {
  if (!confirm(`Delete "${product.name}"?`)) return;
  try {
    await request(`/${product.id}`, { method: 'DELETE' });
    await loadProducts();
  } catch (error) {
    showStatus(error.message, true);
  }
}

search.addEventListener('input', render);
categoryFilter.addEventListener('change', render);
form.addEventListener('submit', saveProduct);
byId('add-button').addEventListener('click', () => openForm());
byId('cancel-button').addEventListener('click', () => dialog.close());

loadProducts();
