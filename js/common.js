// Bendros funkcijos visiems puslapiams.
function el(id) {
  return document.getElementById(id);
}

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    notify(t("Nepavyko išsaugoti. Patikrink naršyklės saugyklą.", "Storage unavailable or full."));
    return false;
  }
}

let language = read("boomfood.language.v1", "lt") === "en" ? "en" : "lt";
let dark = read("boomfood.theme.v2", "light") === "dark";

function t(lt, en) {
  return language === "lt" ? lt : en;
}

function money(cents) {
  return (cents / 100).toLocaleString(t("lt-LT", "en-IE"), {style: "currency", currency: "EUR"});
}

function dateText(date) {
  return new Date(date).toLocaleString(t("lt-LT", "en-GB"), {dateStyle: "medium", timeStyle: "short"});
}

// Tekstas iš formų negali tapti HTML kodu.
function safe(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function label(id, text) {
  el(id).title = text;
  el(id).setAttribute("aria-label", text);
}

let messageTimer;
function notify(text) {
  const toast = el("toast");
  // Pranešimą rodome virš atidaryto lango.
  const parent = el("dialog").open ? el("dialog") : document.body;
  parent.append(toast);
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => toast.hidden = true, 2800);
}

function show(html) {
  el("content").innerHTML = html;
  const dialog = el("dialog");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  el("title").tabIndex = -1;
  el("title").focus({preventScroll: true});
}

function closeDialog() {
  el("dialog").close();
}

const icons = {
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  bag: '<path d="M5 8h14l1.5 13h-17L5 8ZM8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  heart: '<path d="M12 21 3.7 13C-2 6 6 0 12 6.7 18 0 26 6 20.3 13Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  receipt: '<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h6"/>',
  dice: '<g transform="rotate(-15 12 12)"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1" stroke-width="2.7"/></g>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  fire: '<path d="M6 11C4 18 9 21 12 21c7 0 11-8 4-14 0 3-2 4-2 4 1-4-1-7-5-9 2 5-3 6-3 9Z" fill="currentColor"/>'
};

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
}

const dishes = [];
for (const place of restaurants) {
  for (const dish of place.dishes) {
    dishes.push({...dish, place});
  }
}

function dishById(id) {
  return dishes.find(dish => dish.id === id);
}

function dishName(dish) {
  return t(dish.name, dish.en);
}

function unitPrice(dish) {
  return Math.round(dish.price * 100);
}

// Ankstesnė versija krepšelyje laikė pavadinimus, o kainas saugojo eurais.
function oldGuestData() {
  const profile = read("boomfood.profile.v1", {});
  const cart = [];
  for (const item of read("boomfood.cart.v1", [])) {
    const dish = dishes.find(d => d.name === (item.name || item));
    if (dish) cart.push(dish.id);
  }
  const orders = read("boomfood.orderHistory.v1", []).map(order => ({
    id: String(order.id), date: Date.parse(order.createdAt), total: Math.round(order.total * 100),
    seconds: 0, items: order.items.map(item => ({
      id: dishes.find(d => d.name === item.name)?.id, name: item.name,
      quantity: item.quantity, price: Math.round(item.price * 100)
    }))
  }));
  return {
    ...profile, orders, cart, places: profile.favouriteRestaurants || [],
    xp: read("boomfood.xp.v1", 0), balance: Math.round(read("boomfood.balance.v1", 0) * 100)
  };
}

let owner = "guest";
let state = loadState();

function loadState() {
  let data = read("boomfood.v2." + owner, null);
  if (owner !== "guest") {
    const device = read("boomfood.device." + owner, {});
    data = {cart: device.cart || data?.cart || []};
  }
  if (!data && owner === "guest") {
    try {
      data = oldGuestData();
    } catch {
      console.warn("Nepavyko perskaityti senų duomenų.");
    }
  }
  return {
    cart: [], orders: [], places: [], likes: [], address: "", avatar: "",
    name: "", xp: 0, balance: 0, ...data
  };
}

function save() {
  if (owner !== "guest") {
    // Priedai ir nebaigtas krepšelis priklauso tik šiam įrenginiui.
    const key = "boomfood.device." + owner;
    const device = read(key, {});
    const requests = device.requests || {};
    for (const order of state.orders) {
      if (order.request) requests[order.id] = order.request;
    }
    return write(key, {cart:state.cart, requests, imported: device.imported || syncStatus === "ready"});
  }
  return write("boomfood.v2." + owner, state);
}
