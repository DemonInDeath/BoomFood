// Pristatymo eiga priklauso nuo sukūrimo laiko. Perkrovus puslapį ji tęsiasi.
const minute = 60000;
const vilniusClock = new Intl.DateTimeFormat("lt-LT", {
  timeZone: "Europe/Vilnius", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});

function arrivalTime(order) {
  // Ankstesni užsakymai saugojo trukmę sekundėmis.
  const duration = order.minutes ? order.minutes * minute : (order.seconds || 0) * 1000;
  return order.date + duration;
}

function remaining(order, now = Date.now()) {
  return Math.max(0, Math.ceil((arrivalTime(order) - now) / minute));
}

function arrivalText(order, now = Date.now()) {
  const left = remaining(order, now);
  const time = vilniusClock.format(arrivalTime(order));
  if (!left) return t("Pristatyta ", "Delivered at ") + time;
  return t("Liko ", "") + left + t(" min · Kurjeris atvyks apie ", " min left · Arriving around ") + time;
}

function steps() {
  return t(["Užsakymas pateiktas", "Ieškomas kurjeris", "Užsakymas priimtas", "Užsakymas keliauja", "Pristatyta"],
    ["Order placed", "Finding a courier", "Order accepted", "Out for delivery", "Delivered"]);
}

function step(order, now = Date.now()) {
  const elapsed = now - order.date;
  if (now >= arrivalTime(order)) return 4;
  if (!order.minutes) {
    if (elapsed < 5000) return 0;
    if (elapsed < 15000) return 1;
    return elapsed < 30000 ? 2 : 3;
  }
  if (elapsed < minute) return 0;
  if (elapsed < 3 * minute) return 1;
  if (elapsed < order.prepMinutes * minute) return 2;
  return 3;
}

function rideProgress(order, now = Date.now()) {
  const duration = order.rideMinutes ? order.rideMinutes * minute : 30000;
  return Math.max(0, Math.min(1, 1 - (arrivalTime(order) - now) / duration));
}

function statusText(order) {
  const stage = steps()[step(order)];
  return remaining(order) ? stage + " · " + arrivalText(order) : stage;
}

function orderNumber(order) {
  return "#" + String(order.id).slice(-6);
}

function level() {
  return Math.floor(state.xp / 100) + 1;
}

function reward(number) {
  if (number % 5 === 0) return number / 5 * 2500;
  const euros = [4, 7, 9, 6, 11, 8, 13, 10, 15, 7, 12];
  return euros[(number - 2) % euros.length] * 100;
}

async function placeOrder(order, requestId) {
  if (!accountReady()) return;
  const previous = state;
  const before = level();
  let result;
  if (user) {
    result = await accountCall("order", orderData(order, requestId));
    if (!result) return;
    order.id = result.id;
    order.date = result.date;
  }
  state = {...state, orders: [order, ...state.orders], cart: [], district: order.district, dropoff: order.point, address: order.address};
  if (result) {
    state.xp = result.xp;
    state.balance = result.balance;
  } else {
    state.xp += order.points;
    for (let n = before + 1; n <= level(); n++) state.balance += reward(n);
  }
  if (!save() && !result) {
    state = previous;
    return;
  }
  renderHeader();
  renderCatalog();
  showOrder(order);
  if (before < level()) notify(t("Naujas lygis! ", "Level up! ") + level());
}

function orderLine(item) {
  const dish = dishById(item.id);
  return item.quantity + " × " + (dish ? dishName(dish) : item.name);
}

function orderDetails(order) {
  if (!order.address) return "";
  const method = order.method === "door" ? t("Prie durų", "At the door") : t("Pasitiksiu lauke", "Meet outside");
  const utensils = order.utensils ? t("Su įrankiais", "With cutlery") : t("Be įrankių", "No cutlery");
  return [order.address, method, utensils, order.note].filter(Boolean).join(" · ");
}

function openHistory() {
  if (!accountReady()) return;
  let html = "";
  for (const order of state.orders) {
    html += `<button class="history-entry" data-order="${safe(order.id)}">
      <div class="row"><b>${safe(orderNumber(order))} · ${dateText(order.date)}</b>${money(order.total)}</div>
      <p>${safe(order.items.map(orderLine).join(", "))}</p>
      <strong data-status="${safe(order.id)}">${statusText(order)}</strong> →</button>`;
  }
  show(`<div class="pad"><h2 id="title">${t("Mano užsakymai", "My orders")}</h2>
    <p>${user ? t("Istorija saugoma tavo paskyroje.", "History is saved to your account.") : t("Istorija saugoma šioje naršyklėje.", "History is stored in this browser.")}</p>
    ${html || t("Užsakymų dar nėra.", "No orders yet.")}</div>`);
  for (const button of document.querySelectorAll("[data-order]")) {
    button.onclick = () => showOrder(state.orders.find(order => order.id === button.dataset.order));
  }
}

let liveMap = null;

// Ankstesniems užsakymams atkuriame tik žemėlapį. Kvito kainos nekeičiame.
function savedRoute(order) {
  if (order.stops) return order;
  if (!Object.hasOwn(districts, order.district)) return null;
  const ids = order.items.map(item => dishById(item.id)?.place.id).filter(Boolean);
  const point = city.roads[order.point] ? order.point : districts[order.district];
  return ids.length ? routeFor(ids, order.district, 1, point) : null;
}

function showOrder(order) {
  const route = savedRoute(order);
  const pickup = route?.stops.map(stop => restaurants.find(r => r.id === stop.id).name);
  const destination = [order.address, order.district].filter(Boolean).join(", ");
  show(`<div class="order-layout">
    ${route ? mapPanel() : ""}
    <div class="order-info">
      <div class="order-label" id="title">${t("Užsakymas", "Order")} ${safe(orderNumber(order))}</div>
      <section id="progress" data-id="${safe(order.id)}">
        <h2 id="stage" aria-live="polite"></h2>
        <div class="step-bars">${steps().map(name => `<span title="${name}"></span>`).join("")}</div>
        <div class="estimate">${icon("clock")}<div>
          <strong id="arrival"></strong>
          ${order.minutes ? `<small>${timeBreakdown(order)}</small>` : ""}
        </div></div>
      </section>
      ${route ? `<div class="addresses">
        <div>${mapIcon("shop")}<div><small>${t("Paėmimas", "Pickup")}</small><b>${safe(pickup.join(" · "))}</b></div></div>
        <div>${mapIcon("home")}<div><small>${t("Pristatymas", "Drop-off")}</small><b>${safe(destination)}</b></div></div>
      </div>` : ""}
      <div id="rate"></div>
      <details class="order-summary">
        <summary>${t("Užsakymo informacija", "Order details")} · ${money(order.total)}</summary>
        <small>${dateText(order.date)} · +${order.points || 0} XP</small>
        <p>${safe(orderDetails(order))}</p>
        ${order.items.map(item => `<div class="row"><span>${safe(orderLine(item))}</span>
          <b>${money(item.price * item.quantity)}</b></div>`).join("")}
        ${order.fees ? summary(order) : `<h3>${money(order.total)}</h3>`}
        <p>${t("Sumokėta", "Paid")} · ${money(order.total)}</p>
      </details>
      <button id="again" class="primary wide">${t("Pakartoti užsakymą", "Order again")}</button>
      <button id="receipt" class="soft wide">${icon("receipt")} ${t("Atsisiųsti kvitą", "Download receipt")}</button>
      <button id="help" class="soft wide">${order.request ? t("Peržiūrėti prašymą", "View request") : t("Pagalba dėl užsakymo", "Order support")}</button>
      <button id="orders" class="link wide">${t("Visi užsakymai", "All orders")}</button>
    </div>
  </div>`);
  liveMap = route ? mountMap(route) : null;
  updateDelivery();
  el("orders").onclick = openHistory;
  el("again").onclick = () => repeatOrder(order);
  el("receipt").onclick = () => receipt(order);
  el("help").onclick = () => showSupport(order);
}

function updateDelivery() {
  const active = state.orders.find(order => remaining(order) > 0);
  el("tracking").hidden = !active;
  if (active) {
    el("tracking").textContent = orderNumber(active) + " · " + statusText(active) + " →";
    el("tracking").onclick = () => showOrder(active);
  }
  if (!el("dialog").open) return;
  for (const status of document.querySelectorAll("[data-status]")) {
    const order = state.orders.find(item => item.id === status.dataset.status);
    if (order) status.textContent = statusText(order);
  }
  const progress = el("progress");
  if (!progress) return;
  const order = state.orders.find(item => item.id === progress.dataset.id);
  if (!order) return;
  const current = step(order);
  if (el("stage").textContent !== steps()[current]) {
    el("stage").textContent = steps()[current];
    const bars = progress.querySelectorAll(".step-bars span");
    bars.forEach((bar,i) => bar.classList.toggle("done", i <= current));
  }
  el("arrival").textContent = !order.minutes && current === 4
    ? t("Skanaus!", "Enjoy your meal!") : arrivalText(order);
  liveMap?.move(rideProgress(order));
  if (current === 4 && !el("rate").children.length) rateOrder(order);
}

function repeatOrder(order) {
  const next = [...state.cart];
  for (const item of order.items) {
    if (!dishById(item.id)) return notify(t("Patiekalo meniu nebėra.", "A dish is no longer available."));
    if (next.filter(id => id === item.id).length + item.quantity > 99) {
      return notify(t("Viršytas 99 porcijų limitas.", "Limit of 99 portions exceeded."));
    }
    for (let i = 0; i < item.quantity; i++) next.push(item.id);
  }
  state.cart = next;
  save();
  renderCount();
  openCart();
}

function download(file, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function receipt(order) {
  const lines = ["BoomFood " + orderNumber(order), dateText(order.date), ""];
  for (const item of order.items) lines.push(orderLine(item) + " — " + money(item.quantity * item.price));
  for (const fee of order.fees || []) lines.push(feeName(order, fee) + " — " + money(fee.cost));
  lines.push("", t("Iš viso ", "Total ") + money(order.total), t("Sumokėta ", "Paid ") + money(order.total));
  download(new Blob([lines.join("\n")], {type: "text/plain;charset=utf-8"}), "BoomFood-" + order.id + ".txt");
}


function rateOrder(order) {
  if (order.rating) {
    el("rate").innerHTML = `<h3>${"★".repeat(order.rating)}</h3><p>${safe(order.feedback)}</p>`;
    return;
  }
  el("rate").innerHTML = `<form id="ratingForm">
    <h3>${t("Įvertink užsakymą", "Rate order")}</h3>
    <div class="stars">${[1,2,3,4,5].map(i => `<label><input required type="radio" name="stars" value="${i}" aria-label="${i}"><span>★</span></label>`).join("")}</div>
    <textarea id="feedback" maxlength="500" placeholder="${t("Palik atsiliepimą", "Leave a review")}"></textarea>
    <button class="primary wide">${t("Pateikti įvertinimą","Submit rating")}</button>
  </form>`;
  el("ratingForm").onsubmit = async event => {
    event.preventDefault();
    const rating = Number(event.target.elements.stars.value);
    const feedback = el("feedback").value.trim();
    if (user && !await accountCall("rate", {id:order.id, rating, feedback})) return;
    order.rating = rating;
    order.feedback = feedback;
    if ((user || save()) && el("ratingForm") === event.target) rateOrder(order);
  };
}
