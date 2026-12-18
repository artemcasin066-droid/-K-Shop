/**
 * K'Shop — логика каталога и корзины.
 * Данные хранятся в localStorage, поэтому товары не пропадают после перезагрузки.
 */

const STORAGE_KEYS = {
  products: "kshop.products",
  cart: "kshop.cart",
};

/** Стартовый набор товаров, если каталог пуст. */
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
};

/* ===== Отрисовка каталога ===== */

function renderProducts() {
  const query = els.search.value.trim().toLowerCase();
  const visible = products.filter((p) =>
    [p.title, p.category, p.description]
      .join(" ")
      .toLowerCase()
      .includes(query)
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
      // JSON.stringify экранирует кавычки и спецсимволы — безопасно для CSS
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

/* ===== Товары ===== */

function addProduct(data) {
  products = [{ id: uid(), ...data }, ...products];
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

/* ===== Форма ===== */

function showError(message) {
  els.formError.textContent = message;
  els.formError.hidden = !message;
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault();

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
  showError("");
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

renderProducts();
renderCart();
