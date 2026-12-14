// Puslapio paleidimas ir pagrindinių mygtukų veiksmai.
function renderHeader() {
  renderCount();
  el("location").innerHTML = icon("pin") + "<span>" + safe(state.address || "Vilnius") + "</span>" + icon("down");
  el("account").innerHTML = avatar();
  el("query").placeholder = shortScreen.matches ? t("Ieškoti", "Search") : t("Ieškoti patiekalo ar restorano", "Search dishes and restaurants");
  el("query").setAttribute("aria-label", t("Ieškoti patiekalo ar restorano", "Search dishes and restaurants"));
  el("cartLabel").textContent = t("Krepšelis", "Cart");
  label("likes", t("Mėgstamiausi", "Favourites"));
  label("history", t("Mano užsakymai", "My orders"));
  label("account", t("Mano profilis", "My profile"));
  label("location", t("Pristatymo vieta", "Delivery address"));
  label("close", t("Uždaryti", "Close"));
  label("sort", t("Rikiuoti", "Sort"));
  label("prevDishes", t("Ankstesni patiekalai", "Previous dishes"));
  label("nextDishes", t("Kiti patiekalai", "Next dishes"));
}

function renderPage() {
  document.documentElement.lang = language;
  document.title = "BoomFood · " + t("Maisto pristatymas", "Food delivery");
  renderHeader();
  renderHero();
  renderCategories();
  el("random").innerHTML = icon("dice") + t("Nustebink mane", "Surprise me");
  el("otherHeading").textContent = t("Restoranai", "Restaurants");
  el("notice").textContent = "© BoomFood · Vilnius";
  el("about").textContent = t("Apie mus", "About us");
  el("language").textContent = t("English", "Lietuvių");
  renderTheme();
  const previous = el("sort").value;
  el("sort").innerHTML = `
    <option value="popular">${t("Populiariausi", "Most popular")}</option>
    <option value="cheap">${t("Pigiausi", "Lowest price")}</option>
    <option value="fast">${t("Greičiausi", "Fastest")}</option>
    <option value="rating">${t("Geriausiai įvertinti", "Top rated")}</option>
    <option value="name">A – Z</option>`;
  if (previous) el("sort").value = previous;
  renderCatalog();
  updateDelivery();
}

function renderTheme() {
  document.body.classList.toggle("dark", dark);
  el("theme").textContent = dark ? t("Šviesi tema", "Light mode") : t("Tamsi tema", "Dark mode");
}

function toggleTheme() {
  dark = !dark;
  write("boomfood.theme.v2", dark ? "dark" : "light");
  renderTheme();
}

function toggleLanguage() {
  language = t("en", "lt");
  write("boomfood.language.v1", language);
  renderPage();
}

const shortScreen = window.matchMedia("(max-width: 380px)");
shortScreen.addEventListener("change", renderHeader);

for (const node of document.querySelectorAll("[data-icon]")) {
  node.innerHTML = icon(node.dataset.icon);
}

el("home").onclick = () => choose("all");
el("likes").onclick = () => choose("all", !favourites);
el("location").onclick = locationForm;
el("history").onclick = openHistory;
el("basket").onclick = openCart;
el("account").onclick = profile;
el("random").onclick = () => randomDish();
el("theme").onclick = toggleTheme;
el("language").onclick = toggleLanguage;
el("about").onclick = about;
el("close").onclick = closeDialog;
el("dialog").oncancel = event => {
  if (el("checkoutForm")?.inert) event.preventDefault();
};
el("dialog").addEventListener("close", () => {
  if (!el("dialog").open && el("checkoutForm")) el("checkoutForm").reset();
});
el("dialog").onclick = event => {
  if (event.target !== el("dialog") || el("checkoutForm")?.inert) return;
  const box = el("dialog").getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) closeDialog();
};
el("more").onclick = () => {
  limit += 8;
  renderCatalog();
};
el("sort").onchange = renderCatalog;
el("prevDishes").onclick = () => scrollDishes(-1);
el("nextDishes").onclick = () => scrollDishes(1);
el("results").onscroll = updateArrows;
window.addEventListener("resize", updateArrows);
el("query").oninput = () => {
  limit = 8;
  renderCatalog();
  window.scrollTo(0, 0);
};

// Kortelės po paieškos sukuriamos iš naujo, todėl paspaudimus stebime bendrame elemente.
document.querySelector("main").addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (data.slide) {
    slide = Number(data.slide);
    renderHero();
  }
  if (data.category) choose(data.category);
  if (data.reviews) showReviews(data.reviews);
  if (data.dish) showDish(data.dish);
  if (data.add && addDish(data.add, 1)) notify(t("Pridėta į krepšelį", "Added to cart"));
  if (data.like) {
    const list = [...state[data.list]];
    const index = list.indexOf(data.like);
    if (index === -1) list.push(data.like);
    else list.splice(index, 1);
    if (!await updateProfile({[data.list]:list})) return;
    renderCatalog();
  }
});

renderPage();
initAccount();
setInterval(updateDelivery, 1000);
