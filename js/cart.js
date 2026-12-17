function renderCount() {
  el("count").textContent = state.cart.length;
  label("basket", t("Krepšelis", "Cart") + " (" + state.cart.length + ")");
}

function addDish(id, quantity) {
  const count = state.cart.filter(item => item === id).length;
  if (count + quantity > 99) {
    notify(t("Galima rinktis iki 99 porcijų.", "Maximum 99 portions per dish."));
    return false;
  }
  for (let i = 0; i < quantity; i++) state.cart.push(id);
  save();
  renderCount();
  return true;
}

function totals(cart, district = state.district || "Senamiestis", point = null) {
  const items = [];
  const ids = new Set();
  let subtotal = 0;

  for (const id of new Set(cart)) {
    const dish = dishById(id);
    if (!dish) continue;
    const quantity = cart.filter(item => item === id).length;
    const price = unitPrice(dish);
    subtotal += price * quantity;
    items.push({id, name: dish.name, price, quantity});
    ids.add(dish.place.id);
  }
  if (point == null && district === state.district) point = state.dropoff;
  const route = ids.size ? routeFor(ids, district, cart.length, point ?? districts[district]) : {delivery:0};
  const fees = ids.size ? [{name: distanceText(route.km), cost: route.delivery}] : [];
  const timing = ids.size ? deliveryTime(items, route) : {};
  return {items, fees, subtotal, ...route, ...timing, total: subtotal + route.delivery};
}

function timeBreakdown(bill) {
  return t("Paruošimas ", "Preparation ") + bill.prepMinutes + " min · " +
    t("Kelionė ", "Travel ") + bill.rideMinutes + " min";
}

function feeName(bill, fee) {
  const label = bill.km == null ? fee.name : distanceText(bill.km);
  return t("Pristatymas", "Delivery") + (label ? " · " + label : "");
}

function summary(bill) {
  return `<div class="summary">
    ${bill.minutes && !bill.date ? `<div class="estimate">
      ${icon("clock")} <div><b>${t("Pristatymas per ", "Delivery in ")}${bill.minutes} min</b>
      <small>${timeBreakdown(bill)}</small></div></div>` : ""}
    <div class="row">${t("Patiekalai", "Food")} <b>${money(bill.subtotal)}</b></div>
    ${bill.fees.map(fee => `<div class="row">${safe(feeName(bill, fee))} <b>${money(fee.cost)}</b></div>`).join("")}
    <div class="row total">${t("Iš viso", "Total")} <b>${money(bill.total)}</b></div>
  </div>`;
}

function cartRow(item) {
  const dish = dishById(item.id);
  return `<div class="row cart-item">
    <img src="${dish.image}" alt="">
    <div class="grow">
      <small>${dish.place.name}</small>
      <h3>${dishName(dish)}</h3>
      <div class="stepper">
        <button data-minus="${dish.id}" aria-label="${t("Mažinti", "Decrease")} ${dishName(dish)}">−</button>
        <b>${item.quantity}</b>
        <button data-plus="${dish.id}" aria-label="${t("Didinti", "Increase")} ${dishName(dish)}">+</button>
      </div>
    </div>
    <b>${money(item.price * item.quantity)}</b>
  </div>`;
}

function openCart() {
  const bill = totals(state.cart);
  const title = `<h2 id="title">${t("Tavo krepšelis", "Your cart")}</h2>`;
  if (!bill.items.length) {
    show(`<div class="pad">${title}<p>${t("Krepšelis dar tuščias.", "Your cart is empty.")}</p>
      <button class="primary" id="browse">${t("Rinktis patiekalus", "Browse dishes")}</button></div>`);
    el("browse").onclick = () => { closeDialog(); choose("all"); };
    return;
  }
  show(`<div class="pad">${title}
    <div id="cartItems">${bill.items.map(cartRow).join("")}</div>
    ${summary(bill)}
    <button class="primary wide" id="checkout">${t("Tęsti užsakymą", "Continue")} ${icon("arrow")}</button>
    <button class="soft wide" id="keep">${t("Dar rinktis", "Keep browsing")}</button></div>`);

  el("keep").onclick = closeDialog;
  el("checkout").onclick = checkout;
  el("cartItems").onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.plus) {
      if (!addDish(button.dataset.plus, 1)) return;
    } else {
      state.cart.splice(state.cart.indexOf(button.dataset.minus), 1);
      save();
      renderCount();
    }
    const position = el("dialog").scrollTop;
    openCart();
    el("dialog").scrollTop = position;
  };
}

function checkout() {
  if (!accountReady()) return;
  let bill = totals(state.cart);
  show(`<form class="pad" id="checkoutForm" autocomplete="off" method="dialog">
    <h2 id="title">${t("Pristatymas", "Delivery")}</h2>
    <label>${t("Vilniaus rajonas","District in Vilnius")}
      <select id="district">${Object.keys(districts).map(name => `<option ${name===bill.district?"selected":""}>${name}</option>`).join("")}</select>
    </label>
    <div id="route">${mapPanel()}</div>
    <small id="mapHint">${t("Įrašyk adresą. Pristatymo vietą gali patikslinti žemėlapyje.", "Enter your address. Tap the map to adjust the drop-off.")}</small>
    <label>${t("Gatvė ir namo numeris", "Street and number")}
      <input id="street" required maxlength="90" pattern=".*\\S.*" value="${safe(state.address)}" placeholder="${t("Pvz., Gedimino pr. 9", "E.g. Gedimino pr. 9")}">
    </label>
    <small id="addressInfo" role="status"></small>
    <label>${t("Pristatymo būdas", "Delivery option")}
      <select id="method">
        <option value="door">${t("Prie durų", "At the door")}</option>
        <option value="outside">${t("Pasitiksiu lauke", "Meet outside")}</option>
      </select>
    </label>
    <label>${t("Pastaba kurjeriui", "Delivery instructions")}
      <textarea id="note" maxlength="200" rows="2"></textarea>
    </label>
    <label class="check"><input id="utensils" type="checkbox"> ${t("Pridėti įrankius", "Include cutlery")}</label>
    ${paymentFields()}
    <div id="bill">${summary(bill)}</div>
    <button class="primary wide">${t("Patvirtinti užsakymą", "Place order")} · <span id="amount">${money(bill.total)}</span></button>
    <button type="button" class="soft wide" id="back">${t("Į krepšelį", "Back to cart")}</button>
  </form>`);
  setupPayment();
  function changePoint(point, fit, fromDistrict = false) {
    if (!fromDistrict) {
      el("district").value = nearestDistrict(point);
    }
    bill = totals(state.cart, el("district").value, point);
    el("bill").innerHTML = summary(bill);
    el("amount").textContent = money(bill.total);
    map.setRoute(bill, fit);
    el("addressInfo").textContent = t("Kaina pagal žymeklį", "Price based on pin") + " · " + money(bill.delivery);
  }
  // Neužbaigtas namo numeris neturi palikti žymeklio prie kito namo.
  let district = bill.district;
  let pin = state.dropoff != null && state.dropoff !== findAddress(state.address) ? state.dropoff : null;
  const map = mountMap(bill, point => {
    pin = point;
    changePoint(point, false);
    district = bill.district;
  });
  el("district").onchange = () => {
    district = el("district").value;
    pin = null;
    changePoint(districts[district], true, true);
  };
  el("street").oninput = () => {
    const point = findAddress(el("street").value);
    if (point == null) {
      const target = pin ?? districts[district];
      el("district").value = district;
      if (bill.point !== target) changePoint(target, true, true);
      const hint = pin == null
        ? t("Kaina pagal rajono centrą. Patikslink vietą žemėlapyje.", "Price based on the district centre. Adjust the pin on the map.")
        : t("Kaina pagal pasirinktą žymeklį.", "Price based on the selected pin.");
      el("addressInfo").textContent = hint + " · " + money(bill.delivery);
      return;
    }
    changePoint(point, true);
    el("addressInfo").textContent = t("Adresas rastas · ", "Address found · ") + money(bill.delivery);
  };
  if (state.address && pin == null) el("street").oninput();
  el("back").onclick = openCart;
  const requestId = user ? crypto.randomUUID() : null;
  const form = el("checkoutForm");
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.inert || !validPayment() || !state.cart.length || !el("street").value.trim()) return;
    const order = {
      ...bill, id: String(Date.now()), date: Date.now(),
      address: el("street").value.trim(), method: el("method").value,
      note: el("note").value.trim(), utensils: el("utensils").checked,
      points: 30 + 5 * state.cart.length
    };
    el("card").value = el("expiry").value = el("cvc").value = "";
    form.inert = true;
    const close = el("close");
    close.disabled = true;
    try {
      await placeOrder(order, requestId);
    } finally {
      form.inert = false;
      close.disabled = false;
    }
  };
}
