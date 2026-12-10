'use strict';

// The catalog is the source of truth for product details and prices in rupees.
const products = [
  { id: 'leather-bomber', name: 'Relaxed Leather Bomber', price: 3499, category: 'women', image: 'images/leather-bomber.jpg', tags: ['trending'] },
  { id: 'wool-overcoat', name: 'Double-Breasted Wool Coat', price: 4299, category: 'men', image: 'images/wool-overcoat.jpg', tags: ['trending'] },
  { id: 'soft-knit', name: 'Soft Knit Crewneck', price: 1599, category: 'women', image: 'images/soft-knit.jpg', tags: ['trending'] },
  { id: 'pleated-trouser', name: 'Pleated Wide-Leg Trousers', price: 1799, category: 'men', image: 'images/pleated-trouser.jpg', tags: ['trending'] },
  { id: 'trench', name: 'Belted Trench Coat', price: 3299, category: 'women', image: 'images/trench.jpg', tags: ['new'] },
  { id: 'overshirt', name: 'Tailored City Coat', price: 2999, category: 'men', image: 'images/overshirt.jpg', tags: ['new'] },
  { id: 'shoulder-bag', name: 'Structured Shoulder Bag', price: 1899, category: 'women', image: 'images/shoulder-bag.jpg', tags: ['new', 'accessories'] },
  { id: 'tee', name: 'Essential Cotton Tee', price: 799, category: 'men', image: 'images/tee.jpg', tags: ['new'] },
  { id: 'blazer', name: 'Tailored Black Blazer', price: 2799, category: 'women', image: 'images/blazer.jpg', tags: [] },
  { id: 'denim', name: 'Straight-Leg Jeans', price: 1699, category: 'women', image: 'images/denim.jpg', tags: [] },
  { id: 'sneakers', name: 'Classic Lace-Up Sneakers', price: 2399, category: 'men', image: 'images/sneakers.jpg', tags: [] },
  { id: 'watch', name: 'Everyday Wristwatch', price: 2199, category: 'men', image: 'images/watch.jpg', tags: ['accessories'] }
];

const cartKey = 'vogueverse-cart';
const shippingThreshold = 2000;
const standardShipping = 99;
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

const findProduct = id => products.find(product => product.id === id);
const formatPrice = amount => rupees.format(amount);
const select = selector => document.querySelector(selector);

// Store product IDs and quantities so totals always use current catalog prices.
let cart = readCart();

function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(cartKey));
    if (!Array.isArray(stored)) return [];
    return stored.filter(item => item && findProduct(item.id) &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0);
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  } catch {
    // Keep the cart usable on this page if the browser blocks local storage.
  }
  updateCartBadge();
}

function updateCartBadge() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  select('[data-cart-count]').textContent = count;
  select('[data-cart-link]').setAttribute('aria-label', 'Cart, ' + count + ' ' + (count === 1 ? 'item' : 'items'));
}

function getTotals() {
  const subtotal = cart.reduce((total, item) => total + findProduct(item.id).price * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal > shippingThreshold ? 0 : standardShipping;
  return { subtotal, shipping, total: subtotal + shipping };
}

function renderTotals() {
  const { subtotal, shipping, total } = getTotals();
  select('[data-subtotal]').textContent = formatPrice(subtotal);
  select('[data-shipping]').textContent = shipping ? formatPrice(shipping) : 'Free';
  select('[data-total]').textContent = formatPrice(total);
}

let toastTimer;

function showToast(message) {
  const toast = select('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
    toast.textContent = '';
  }, 2200);
}

function addToCart(id) {
  const item = cart.find(entry => entry.id === id);
  if (item) item.quantity += 1;
  else cart.push({ id, quantity: 1 });
  saveCart();
  showToast('Added to cart');
}

// Card and line-item templates use only trusted values from the sample catalog.
function productImage(product, alt = '') {
  return '<img src="' + product.image + '" alt="' + alt + '" loading="lazy" width="650" height="812">';
}

function renderProducts(container, entries) {
  container.innerHTML = entries.map(product => {
    const badge = product.tags.includes('new') ? '<span class="product-badge">NEW</span>' : '';
    return '<article class="product-card">' +
      '<div class="product-media">' + productImage(product, product.name) + badge + '</div>' +
      '<div class="product-info"><h3>' + product.name + '</h3><p>' + formatPrice(product.price) + '</p></div>' +
      '<button class="button button-outline" type="button" data-add="' + product.id +
      '" aria-label="Add to Cart: ' + product.name + '">Add to Cart</button></article>';
  }).join('');
}

function initShop(grid) {
  const search = select('#product-search');
  const filters = [...document.querySelectorAll('[data-category]')];
  const params = new URLSearchParams(location.search);
  const initialCategory = params.get('category') || (params.get('tag') === 'new' ? 'new' : 'all');
  let category = filters.some(button => button.dataset.category === initialCategory) ? initialCategory : 'all';

  function renderShop() {
    const query = search.value.trim().toLowerCase();
    const matches = products.filter(product => {
      const inCategory = category === 'all' || category === product.category || product.tags.includes(category);
      return inCategory && product.name.toLowerCase().includes(query);
    });

    filters.forEach(button => {
      const active = button.dataset.category === category;
      button.hidden = false;
      button.setAttribute('aria-pressed', String(active));
    });
    renderProducts(grid, matches);
    select('#product-count').textContent = matches.length + (matches.length === 1 ? ' product' : ' products');
    select('#shop-empty').hidden = matches.length > 0;
  }

  function setCategory(nextCategory) {
    category = nextCategory;
    const url = new URL(location.href);
    url.searchParams.delete('category');
    url.searchParams.delete('tag');
    if (category === 'new') url.searchParams.set('tag', 'new');
    else if (category !== 'all') url.searchParams.set('category', category);
    history.replaceState(null, '', url);
    renderShop();
  }

  filters.forEach(button => button.addEventListener('click', () => setCategory(button.dataset.category)));
  search.addEventListener('input', renderShop);
  select('#reset-filters').addEventListener('click', () => {
    search.value = '';
    setCategory('all');
    search.focus();
  });
  renderShop();
}

function renderCart() {
  const list = select('#cart-items');
  if (!list) return;

  select('#cart-layout').hidden = cart.length === 0;
  select('#cart-empty').hidden = cart.length > 0;
  list.innerHTML = cart.map(item => {
    const product = findProduct(item.id);
    return '<li class="cart-item" data-id="' + product.id + '">' + productImage(product) +
      '<div class="cart-item-info"><h3>' + product.name + '</h3><p class="unit-price">' + formatPrice(product.price) +
      ' each</p><button class="remove-button" type="button" data-action="remove" aria-label="Remove ' + product.name + '">Remove</button></div>' +
      '<div class="quantity-control" role="group" aria-label="Quantity for ' + product.name + '">' +
      '<button type="button" data-action="decrease" aria-label="Decrease quantity"' + (item.quantity === 1 ? ' disabled' : '') + '>−</button>' +
      '<span class="quantity-value">' + item.quantity + '</span>' +
      '<button type="button" data-action="increase" aria-label="Increase quantity">+</button></div>' +
      '<p class="line-total" aria-label="Line subtotal ' + formatPrice(product.price * item.quantity) + '">' +
      formatPrice(product.price * item.quantity) + '</p></li>';
  }).join('');
  renderTotals();
}

function changeQuantity(button) {
  const row = button.closest('.cart-item');
  const id = row.dataset.id;
  const index = cart.findIndex(item => item.id === id);
  if (index === -1) return;

  const action = button.dataset.action;
  if (action === 'remove') cart.splice(index, 1);
  if (action === 'increase') cart[index].quantity += 1;
  if (action === 'decrease') cart[index].quantity = Math.max(1, cart[index].quantity - 1);
  saveCart();
  renderCart();

  // Restore keyboard focus to the equivalent control after drawing the rows.
  const updated = select('.cart-item[data-id="' + id + '"]');
  if (updated) {
    const next = updated.querySelector('[data-action="' + action + '"]');
    (next.disabled ? updated.querySelector('[data-action="increase"]') : next).focus();
  } else {
    const remaining = document.querySelectorAll('.cart-item');
    const nextRow = remaining[Math.min(index, remaining.length - 1)];
    (nextRow?.querySelector('[data-action="remove"]') || select('#cart-empty a')).focus();
  }
}

function renderCheckout() {
  const list = select('#checkout-items');
  if (!list) return;

  select('#checkout-layout').hidden = cart.length === 0;
  select('#checkout-empty').hidden = cart.length > 0;
  list.innerHTML = cart.map(item => {
    const product = findProduct(item.id);
    return '<li>' + productImage(product) +
      '<span class="checkout-item-info">' + product.name + '<small>' + item.quantity + ' × ' + formatPrice(product.price) +
      '</small></span><span class="checkout-item-price">' + formatPrice(product.price * item.quantity) + '</span></li>';
  }).join('');
  renderTotals();
}

const requiredMessages = {
  fullName: 'Enter your full name.',
  phone: 'Enter your phone number.',
  address: 'Enter your delivery address.',
  city: 'Enter your city.',
  pin: 'Enter your PIN code.'
};

function validateField(field) {
  const value = field.value.trim();
  let message = '';

  if (!value) message = requiredMessages[field.name];
  else if (field.name === 'phone' && !/^\d{10}$/.test(value)) message = 'Enter exactly 10 digits.';
  else if (field.name === 'pin' && !/^\d{6}$/.test(value)) message = 'Enter exactly 6 digits.';

  const error = document.getElementById(field.id + '-error');
  error.textContent = message;
  error.hidden = !message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  return !message;
}

function initCheckout(form) {
  const fields = [...form.querySelectorAll('[required]')];
  const dialog = select('#order-success');

  form.addEventListener('input', event => {
    if (event.target.hasAttribute('aria-invalid')) validateField(event.target);
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!cart.length) return;

    const invalidFields = fields.filter(field => !validateField(field));
    if (invalidFields.length) {
      invalidFields[0].focus();
      return;
    }

    const orderId = '#VV' + (10000 + Math.floor(Math.random() * 90000));
    const name = form.elements.fullName.value.trim();
    select('#success-details').textContent =
      'Thank you, ' + name + '. Demo order ' + orderId + ' totals ' + formatPrice(getTotals().total) +
      '. No payment was taken and no items will be shipped.';

    cart = [];
    saveCart();
    form.reset();
    renderCheckout();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => select('#checkout-empty a').focus());
}

const menuButton = select('.menu-toggle');
const navigation = select('#site-nav');

function setMenu(isOpen) {
  navigation.classList.toggle('is-open', isOpen);
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
}

menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') === 'false'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  const addButton = event.target.closest('[data-add]');
  const cartButton = event.target.closest('#cart-items [data-action]');
  if (addButton) addToCart(addButton.dataset.add);
  if (cartButton) changeQuantity(cartButton);
  if (!event.target.closest('.site-header')) setMenu(false);
});
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

const trending = select('#trending');
const newArrivals = select('#new-arrivals');
const shopGrid = select('#shop-products');
const checkoutForm = select('#checkout-form');

if (trending) renderProducts(trending, products.filter(product => product.tags.includes('trending')).slice(0, 4));
if (newArrivals) renderProducts(newArrivals, products.filter(product => product.tags.includes('new')).slice(0, 4));
if (shopGrid) initShop(shopGrid);
if (checkoutForm) initCheckout(checkoutForm);

function refreshCartViews() {
  updateCartBadge();
  renderCart();
  renderCheckout();
}

refreshCartViews();
select('[data-year]').textContent = new Date().getFullYear();

// Refresh when another tab changes the cart or the browser restores a cached page.
window.addEventListener('storage', event => {
  if (event.key !== cartKey && event.key !== null) return;
  cart = readCart();
  refreshCartViews();
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  cart = readCart();
  refreshCartViews();
});
