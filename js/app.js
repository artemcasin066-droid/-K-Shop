/**
 * K'Shop — каталог, корзина и простая регистрация/вход.
 * Данные хранятся в localStorage (учебный проект, без сервера).
 */

const STORAGE_KEYS = {
  products: "kshop.products",
  cart: "kshop.cart",
  users: "kshop.users",
  currentUser: "kshop.currentUser",
};

const DEFAULT_PRODUCTS = [
  {
    id: "p1",
    title: "Наушники AirSound",
    price: 3490,
    category: "Электроника",
    description: "Беспроводные наушники с шумоподавлением.",
    image: "",
  },
  {
    id: "p2",
    title: "Кружка «Код»",
    price: 590,
    category: "Посуда",
    description: "Керамическая кружка 350 мл для долгих дебагов.",
    image: "",
  },
  {
    id: "p3",
    title: "Рюкзак Urban",
    price: 2790,
    category: "Аксессуары",
    description: "Городской рюкзак с отделением для ноутбука 15\".",
    image: "",
  },
];

/* ===== Хранилище ===== */

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let products = load(STORAGE_KEYS.products, null) ?? DEFAULT_PRODUCTS;
let cart = load(STORAGE_KEYS.cart, []);
let users = load(STORAGE_KEYS.users, []);
let currentUser = load(STORAGE_KEYS.currentUser, null);

if (!localStorage.getItem(STORAGE_KEYS.products)) {
  save(STORAGE_KEYS.products, products);
}

/* ===== Утилиты ===== */

const formatPrice = (value) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);

const uid = () => `p_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// Простое кодирование для учебного проекта (не для продакшена)
const encodePassword = (value) => btoa(unescape(encodeURIComponent(String(value))));

/* ===== DOM ===== */

const els = {
  form: document.getElementById("product-form"),
  formError: document.getElementById("form-error"),
  products: document.getElementById("products"),
  productsCount: document.getElementById("products-count"),
  emptyState: document.getElementById("empty-state"),
  search: document.getElementById("search"),
  cart: document.getElementById("cart"),
  cartList: document.getElementById("cart-list"),
  cartCount: document.getElementById("cart-count"),
  cartTotal: document.getElementById("cart-total"),
  cartToggle: document.getElementById("cart-toggle"),
  cartClose: document.getElementById("cart-close"),
  overlay: document.getElementById("overlay"),
  checkout: document.getElementById("checkout"),

  // auth
  authStatus: document.getElementById("auth-status"),
  authGuest: document.getElementById("auth-guest"),
  authUser: document.getElementById("auth-user"),
  userName: document.getElementById("user-name"),
  userEmail: document.getElementById("user-email"),
  loginForm: document.getElementById("login-form"),
  registerForm: document.getElementById("register-form"),
  loginError: document.getElementById("login-error"),
  registerError: document.getElementById("register-error"),
  logout: document.getElementById("logout"),
  addProductPanel: document.getElementById("add-product-panel"),
  loginNotice: document.getElementById("login-notice"),
  tabs: Array.from(document.querySelectorAll(".tab[data-tab]")),
};

/* ===== Аккаунт ===== */

function showAuthError(target, message) {
  target.textContent = message;
  target.hidden = !message;
}

function isLoggedIn() {
  return Boolean(currentUser && currentUser.email);
}

function renderAuth() {
  const loggedIn = isLoggedIn();

  els.authGuest.hidden = loggedIn;
  els.authUser.hidden = !loggedIn;
  els.addProductPanel.hidden = !loggedIn;
  els.loginNotice.hidden = loggedIn;

  if (loggedIn) {
    els.userName.textContent = currentUser.name || "Пользователь";
    els.userEmail.textContent = currentUser.email;
    els.authStatus.textContent = "Вы вошли в аккаунт. Теперь можно добавлять товары.";
  } else {
    els.authStatus.textContent = "Войдите, чтобы добавлять товары.";
  }
}

function setSession(user) {
  currentUser = { name: user.name, email: user.email };
  save(STORAGE_KEYS.currentUser, currentUser);
  renderAuth();
}

function clearSession() {
  currentUser = null;
  localStorage.removeItem(STORAGE_KEYS.currentUser);
  renderAuth();
}

function switchTab(tabName) {
  const isLogin = tabName === "login";
  els.loginForm.hidden = !isLogin;
  els.registerForm.hidden = isLogin;
  els.tabs.forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("tab--active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  showAuthError(els.loginError, "");
  showAuthError(els.registerError, "");
}

els.tabs.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

els.registerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showAuthError(els.registerError, "");

  const data = new FormData(els.registerForm);
  const name = String(data.get("name") || "").trim();
  const email = normalizeEmail(data.get("email"));
  const password = String(data.get("password") || "");

  if (name.length < 2) {
    showAuthError(els.registerError, "Введите имя (минимум 2 символа).");
    return;
  }
  if (!email.includes("@")) {
    showAuthError(els.registerError, "Введите корректный email.");
    return;
  }
  if (password.length < 4) {
    showAuthError(els.registerError, "Пароль должен быть не короче 4 символов.");
    return;
  }
  if (users.some((u) => normalizeEmail(u.email) === email)) {
    showAuthError(els.registerError, "Пользователь с таким email уже зарегистрирован.");
    return;
  }

  const user = { name, email, password: encodePassword(password) };
  users.push(user);
  save(STORAGE_KEYS.users, users);
  els.registerForm.reset();
  setSession(user);
});

els.loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showAuthError(els.loginError, "");

  const data = new FormData(els.loginForm);
  const email = normalizeEmail(data.get("email"));
  const password = String(data.get("password") || "");

  const user = users.find((u) => normalizeEmail(u.email) === email);
  if (!user || user.password !== encodePassword(password)) {
    showAuthError(els.loginError, "Неверный email или пароль.");
    return;
  }

  els.loginForm.reset();
  setSession(user);
});

els.logout.addEventListener("click", () => {
  clearSession();
  switchTab("login");
});

/* ===== Каталог ===== */

function renderProducts() {
  const query = els.search.value.trim().toLowerCase();
  const visible = products.filter((p) =>
    [p.title, p.category, p.description].join(" ").toLowerCase().includes(query)
  );

  els.products.innerHTML = "";
  els.productsCount.textContent = `Найдено: ${visible.length}`;
  els.emptyState.hidden = visible.length > 0;

  const fragment = document.createDocumentFragment();

  for (const product of visible) {
    const card = document.createElement("article");
    card.className = "card";

    const image = document.createElement("div");
    image.className = "card__image";
    if (product.image) {
      image.style.backgroundImage = `url(${JSON.stringify(product.image)})`;
    } else {
      image.textContent = "Нет фото";
    }

    const body = document.createElement("div");
    body.className = "card__body";

    const category = document.createElement("span");
    category.className = "card__category";
    category.textContent = product.category || "Без категории";

    const title = document.createElement("h3");
    title.className = "card__title";
    title.textContent = product.title;

    const description = document.createElement("p");
    description.className = "card__description";
    description.textContent = product.description || "";

    const price = document.createElement("span");
    price.className = "card__price";
    price.textContent = formatPrice(product.price);

    const actions = document.createElement("div");
    actions.className = "card__actions";

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "button";
    addButton.textContent = "В корзину";
    addButton.addEventListener("click", () => addToCart(product.id));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "button button--ghost";
    removeButton.textContent = "Удалить";
    removeButton.addEventListener("click", () => removeProduct(product.id));

    actions.append(addButton, removeButton);
    body.append(category, title, description, price, actions);
    card.append(image, body);
    fragment.append(card);
  }

  els.products.append(fragment);
}

function addProduct(data) {
  products = [{ id: uid(), ...data, owner: currentUser?.email || "" }, ...products];
  save(STORAGE_KEYS.products, products);
  renderProducts();
}

function removeProduct(id) {
  products = products.filter((p) => p.id !== id);
  cart = cart.filter((item) => item.id !== id);
  save(STORAGE_KEYS.products, products);
  save(STORAGE_KEYS.cart, cart);
  renderProducts();
  renderCart();
}

/* ===== Корзина ===== */

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;

  const item = cart.find((i) => i.id === id);
  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }

  save(STORAGE_KEYS.cart, cart);
  renderCart();
  openCart();
}

function changeQuantity(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((i) => i.id !== id);
  }

  save(STORAGE_KEYS.cart, cart);
  renderCart();
}

function cartTotal() {
  return cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.id);
    return product ? sum + product.price * item.quantity : sum;
  }, 0);
}

function renderCart() {
  els.cartList.innerHTML = "";
  let count = 0;

  for (const item of cart) {
    const product = products.find((p) => p.id === item.id);
    if (!product) continue;

    count += item.quantity;

    const li = document.createElement("li");
    li.className = "cart__item";

    const name = document.createElement("span");
    name.textContent = `${product.title} × ${item.quantity}`;

    const controls = document.createElement("span");

    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "icon-button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Уменьшить количество: ${product.title}`);
    minus.addEventListener("click", () => changeQuantity(item.id, -1));

    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "icon-button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Увеличить количество: ${product.title}`);
    plus.addEventListener("click", () => changeQuantity(item.id, 1));

    controls.append(minus, plus);
    li.append(name, controls);
    els.cartList.append(li);
  }

  els.cartCount.textContent = String(count);
  els.cartTotal.textContent = formatPrice(cartTotal());
}

function openCart() {
  els.cart.hidden = false;
  els.overlay.hidden = false;
}

function closeCart() {
  els.cart.hidden = true;
  els.overlay.hidden = true;
}

/* ===== Форма товара ===== */

function showError(message) {
  els.formError.textContent = message;
  els.formError.hidden = !message;
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  showError("");

  if (!isLoggedIn()) {
    showError("Сначала войдите в аккаунт, чтобы добавлять товары.");
    return;
  }

  const data = new FormData(els.form);
  const title = String(data.get("title") || "").trim();
  const price = Number(data.get("price"));

  if (title.length < 2) {
    showError("Введите название товара (минимум 2 символа).");
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    showError("Введите корректную цену больше нуля.");
    return;
  }

  addProduct({
    title,
    price,
    category: String(data.get("category") || "").trim(),
    description: String(data.get("description") || "").trim(),
    image: String(data.get("image") || "").trim(),
  });

  els.form.reset();
  els.form.querySelector('input[name="title"]').focus();
});

/* ===== События интерфейса ===== */

els.search.addEventListener("input", renderProducts);
els.cartToggle.addEventListener("click", openCart);
els.cartClose.addEventListener("click", closeCart);
els.overlay.addEventListener("click", closeCart);

els.checkout.addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Корзина пуста.");
    return;
  }

  alert(`Заказ оформлен на сумму ${formatPrice(cartTotal())}. Спасибо за покупку!`);
  cart = [];
  save(STORAGE_KEYS.cart, cart);
  renderCart();
  closeCart();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCart();
});

/* ===== Старт ===== */

renderAuth();
renderProducts();
renderCart();
