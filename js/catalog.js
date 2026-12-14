let category = "all";
let favourites = false;
let limit = 8;
let slide = 0;
let results = [];

const cuisines = {
  burger: ["Mėsainiai", "Burgers"], pizza: ["Picos", "Pizza"],
  sushi: ["Sušiai", "Sushi"], green: ["Salotos", "Salads"], lt: ["Lietuviška", "Lithuanian"]
};

const offers = [
  ["pepperoni", "Picos vakaras!", "Pizza night!"],
  ["bekono-burgeris", "Mėsainių metas!", "Burger time!"],
  ["susi-rinkinys", "Dalinkis sušiais!", "Sushi to share!"]
];

function renderHero() {
  const [id, lt, en] = offers[slide];
  const dish = dishById(id);
  el("hero").innerHTML = `
    <img src="${dish.image}" alt="">
    <div class="hero-copy">
      <strong>${icon("fire")} ${t("Dienos pasiūlymas", "Today's pick")}</strong>
      <h1>${t(lt, en)}</h1>
      <p>${dishName(dish)} · ${dish.place.name}</p>
      <button class="primary" data-dish="${id}">${t("Užsisakyti", "Order")} · ${money(unitPrice(dish))} ${icon("arrow")}</button>
    </div>
    <div class="dots">${offers.map((offer, i) => `
      <button aria-label="${t(offer[1], offer[2])}" aria-pressed="${i === slide}" data-slide="${i}"></button>`).join("")}</div>
    <div class="arrows">
      <button aria-label="${t("Ankstesnis", "Previous")}" data-slide="${(slide + offers.length - 1) % offers.length}">${icon("next")}</button>
      <button aria-label="${t("Kitas", "Next")}" data-slide="${(slide + 1) % offers.length}">${icon("next")}</button>
    </div>`;
}

function renderCategories() {
  let html = `<button data-category="all">${icon("grid")} ${t("Visi", "All")}</button>`;
  for (const id of Object.keys(cuisines)) {
    const place = restaurants.find(r => r.id === id);
    html += `<button data-category="${id}"><span>${place.icon}</span> ${t(...cuisines[id])}</button>`;
  }
  el("categories").innerHTML = html;
}

function heart(id, list, name) {
  const selected = state[list].includes(id);
  const title = t("Mėgstamiausi", "Favourites") + " · " + name;
  return `<button class="heart circle" data-like="${id}" data-list="${list}"
    aria-label="${title}" aria-pressed="${selected}">${icon("heart")}</button>`;
}

// Vieną kartą apskaičiuojame kelionės laiką kiekvienam restoranui.
const travel = {};
function updateTravel() {
  const district = state.district || "Senamiestis";
  for (const place of restaurants) {
    const route = routeFor([place.id], district, 1, state.dropoff ?? districts[district]);
    travel[place.id] = rideTime(route);
  }
}

function dishTime(dish) {
  return dish.prepMinutes + travel[dish.place.id];
}

function placeInfo(place, dish) {
  const times = place.dishes.map(item => item.prepMinutes + travel[place.id]);
  const estimate = dish ? dishTime(dish) : Math.min(...times) + "–" + Math.max(...times);
  return `<span class="rating"><i>★</i> ${rating(place.id)}</span>
    <span>${icon("clock")} ${estimate} min</span>`;
}

function dishCard(dish) {
  return `<article>
    <button class="photo" data-dish="${dish.id}" aria-label="${dishName(dish)}">
      <img loading="lazy" src="${dish.image}" alt="" style="object-position:${dish.photoFocus || "center"}">
    </button>
    ${heart(dish.id, "likes", dishName(dish))}
    <div class="card-body">
      <div class="dish-meta">
        <button class="muted" data-category="${dish.place.id}">${dish.place.name}</button>
        <small>${icon("clock")} ${dishTime(dish)} min</small>
      </div>
      <button class="name" data-dish="${dish.id}">${dishName(dish)}</button>
      <div class="row"><b>${money(unitPrice(dish))}</b>
        <button class="circle add" data-add="${dish.id}" aria-label="${t("Pridėti", "Add")} ${dishName(dish)}">${icon("plus")}</button>
      </div>
    </div>
  </article>`;
}

function placeCard(place) {
  return `<article>
    <button data-category="${place.id}">
      <div class="photo"><img loading="lazy" src="${place.image}" alt=""></div>
      <div class="card-body">
        <b class="name">${place.name}</b>
        <div class="meta">${placeInfo(place)} · ${t("nuo ", "from ") + money(700)}</div>
      </div>
    </button>
    ${heart(place.id, "places", place.name)}
  </article>`;
}

function clean(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

// Pirmiausia rodome skirtingų virtuvių patiekalus.
const popular = ["klasikinis-burgeris", "susi-rinkinys", "margarita", "cezario-salotos",
  "cepelinai", "lasisos-burgeris", "veganiskas-bowl", "pepperoni"];

function filteredDishes() {
  const words = clean(el("query").value.trim()).split(/\s+/);
  const list = dishes.filter(dish => {
    if (favourites && !state.likes.includes(dish.id)) return false;
    if (category !== "all" && category !== dish.place.id) return false;
    const text = clean([dish.name, dish.en, dish.place.name, ...cuisines[dish.place.id],
      dish.description.lt, dish.description.en].join(" "));
    return words.every(word => text.includes(word));
  });

  function rank(dish) {
    const index = popular.indexOf(dish.id);
    return index === -1 ? popular.length : index;
  }
  switch (el("sort").value) {
    case "cheap": return list.sort((a,b) => a.price - b.price);
    case "fast": return list.sort((a,b) => dishTime(a) - dishTime(b));
    case "name": return list.sort((a,b) => dishName(a).localeCompare(dishName(b), language));
    case "rating": return list.sort((a,b) => rating(b.place.id) - rating(a.place.id));
    default: return list.sort((a,b) => rank(a) - rank(b));
  }
}

function renderCatalog() {
  updateTravel();
  const place = restaurants.find(r => r.id === category);
  const searching = Boolean(el("query").value.trim());
  el("hero").hidden = Boolean(place || searching || favourites);
  el("likes").setAttribute("aria-pressed", favourites);
  for (const btn of el("categories").children) {
    btn.setAttribute("aria-pressed", btn.dataset.category === category);
  }
  el("restaurant").hidden = !place;
  if (place) {
    el("restaurant").innerHTML = `<img src="${place.image}" alt="">
      <div><h2>${place.name}</h2><div class="meta">${placeInfo(place)} · ${t("Pristatymas", "Delivery")} ${t("nuo ", "from ") + money(700)}</div>
      <button class="link" data-reviews="${place.id}">${t("Atsiliepimai", "Reviews")} (${reviewsFor(place.id).length})</button></div>
      ${heart(place.id, "places", place.name)}`;
  }

  results = filteredDishes();
  let title = t("Populiariausi patiekalai", "Popular dishes");
  if (place || el("sort").value !== "popular") title = t("Meniu", "Menu");
  if (favourites) title = t("Mėgstamiausi", "Favourites");
  if (searching) title = t("Paieškos rezultatai", "Search results") + " (" + results.length + ")";
  el("heading").textContent = title;
  el("random").disabled = !results.length;
  const carousel = !place && !searching && !favourites && el("sort").value === "popular";
  const row = el("results");
  row.classList.toggle("carousel", carousel);
  el("dishControls").hidden = !carousel;
  const visible = carousel ? results : results.slice(0, limit);
  row.innerHTML = visible.map(dishCard).join("") || `
    <div class="empty"><p>${t("Patiekalų nerasta.", "No dishes found.")}</p>
    <button class="soft" data-category="all">${t("Visi patiekalai", "All dishes")}</button></div>`;
  if (carousel) updateArrows();
  el("more").hidden = carousel || results.length <= limit;
  el("more").textContent = t("Rodyti daugiau", "Show more") + " (" + Math.max(0, results.length - limit) + ")";

  let places = restaurants;
  if (favourites) places = places.filter(r => state.places.includes(r.id));
  if (searching) places = places.filter(r => clean(r.name).includes(clean(el("query").value.trim())));
  el("other").hidden = Boolean(place || !places.length);
  el("places").innerHTML = places.map(placeCard).join("");
}

function updateArrows() {
  const row = el("results");
  el("prevDishes").disabled = row.scrollLeft <= 1;
  el("nextDishes").disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
}

function scrollDishes(direction) {
  const row = el("results");
  const width = row.children[1].offsetLeft - row.children[0].offsetLeft;
  const count = Math.max(1, Math.round(row.clientWidth / width));
  row.scrollBy({left: direction * count * width});
}

function choose(id, liked = false) {
  category = id;
  favourites = liked;
  el("query").value = "";
  el("sort").value = "popular";
  limit = 8;
  renderCatalog();
  window.scrollTo(0, 0);
}

function showDish(id, surprise = false) {
  const dish = dishById(id);
  const menu = dish.place.dishes;
  const extra = menu.filter(item => item.id !== id).sort((a,b) => a.price - b.price)[0];
  show(`<img class="cover" src="${dish.image}" alt="">
    <div class="pad">
      <button class="link" id="dishPlace">${dish.place.name} →</button>
      <h2 id="title">${dishName(dish)}</h2>
      <div class="meta">${placeInfo(dish.place, dish)}</div>
      <p>${dish.description[language]}</p>
      ${extra ? `<label class="check pairing">
        <input id="pair" type="checkbox">
        <img src="${extra.image}" alt="">
        <span>${t("Pridėti dar", "Also add")}<br>${dishName(extra)} × 1</span>
        <b>+${money(unitPrice(extra))}</b>
      </label>` : ""}
      <div class="row">
        <div class="stepper">
          <button id="minus" aria-label="${t("Mažinti", "Decrease")}">−</button>
          <b id="quantity"></b>
          <button id="plus" aria-label="${t("Didinti", "Increase")}">+</button>
        </div>
        <button class="primary" id="addDish"></button>
      </div>
      ${surprise ? `<button id="reroll" class="soft wide">${icon("dice")} ${t("Kitas variantas", "Another idea")}</button>` : ""}
    </div>`);

  let quantity = 1;
  function update() {
    el("minus").disabled = quantity === 1;
    el("plus").disabled = quantity === 99;
    el("quantity").textContent = quantity;
    const total = unitPrice(dish) * quantity + (el("pair")?.checked ? unitPrice(extra) : 0);
    el("addDish").textContent = t("Į krepšelį", "Add") + " · " + money(total);
  }
  if (extra) el("pair").onchange = update;
  el("minus").onclick = () => { quantity--; update(); };
  el("plus").onclick = () => { quantity++; update(); };
  el("addDish").onclick = () => {
    const pair = el("pair")?.checked;
    if (pair && state.cart.filter(item => item === extra.id).length >= 99) {
      return notify(t("Galima rinktis iki 99 porcijų.", "Maximum 99 portions per dish."));
    }
    if (addDish(id, quantity)) {
      if (pair) addDish(extra.id, 1);
      closeDialog();
      notify(t("Pridėta į krepšelį", "Added to cart"));
    }
  };
  el("dishPlace").onclick = () => { closeDialog(); choose(dish.place.id); };
  if (surprise) el("reroll").onclick = () => randomDish(id);
  update();
}

function randomDish(previous) {
  const options = results.filter(dish => dish.id !== previous);
  const dish = options[Math.floor(Math.random() * options.length)];
  if (dish) showDish(dish.id, results.length > 1);
}
