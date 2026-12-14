// Žemėlapio koordinatės nurodytos metrais. Kiekvienas restoranas turi
// lentelę, kurioje prie gatvės taško įrašytas kitas taškas restorano link.
const districts = city.districts;

function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function distanceText(km) {
  return km.toLocaleString(language) + " km";
}

function nearestStreet(point) {
  let nearest = 0;
  let best = Infinity;
  for (let i = 0; i < city.roads.length; i++) {
    const d = distance(point, city.roads[i]);
    if (d < best) {
      nearest = i;
      best = d;
    }
  }
  return nearest;
}

// Lyginame ir „gatvė“, ir „g.“, taip pat tekstą be lietuviškų raidžių.
function streetKey(value) {
  return clean(value).replace(/\./g, "").replace(/ (gatve|g|prospektas|pr|plentas|pl|aleja|al)$/, "").trim();
}

function findAddress(text) {
  const parts = text.trim().match(/^(.+?)\s+(\d+[a-z]?)(?:-\d+)?$/i);
  if (!parts) return null;
  const key = streetKey(parts[1]);
  const street = Object.keys(city.addresses).find(name => streetKey(name) === key);
  const house = city.addresses[street]?.[parts[2].toUpperCase()];
  if (!house) return null;
  const point = nearestStreet(house);
  if (distance(house, city.roads[point]) > 350) return null;
  return point;
}

function nearestDistrict(point) {
  const options = Object.keys(districts);
  const metres = name => distance(city.roads[point], city.roads[districts[name]]);
  return options.sort((a,b) => metres(a)-metres(b))[0];
}

function toRestaurant(id, start) {
  const path = [];
  let metres = 0;
  let index = start;
  while (index !== -1) {
    const point = city.roads[index];
    if (path.length) metres += distance(path.at(-1), point);
    path.push(point);
    index = city.parents[id][index];
  }
  return {id, path, metres};
}

// Maršrutą renkame nuo namų atgal. Paskutinis sustojimas – arčiausias restoranas.
function routeFor(ids, district, portions, point = districts[district]) {
  const pending = new Set(ids);
  const path = [city.roads[point]];
  const stops = [];
  let index = point;
  let metres = 0;
  while (pending.size) {
    const options = [...pending].map(id => toRestaurant(id, index));
    options.sort((a,b) => a.metres - b.metres || a.id.localeCompare(b.id));
    const leg = options[0];
    path.push(...leg.path.slice(1));
    metres += leg.metres;
    stops.push({id:leg.id, point:path.at(-1)});
    index = city.parents[leg.id].indexOf(-1);
    pending.delete(leg.id);
  }
  const km = Math.round(metres / 100) / 10;
  const delivery = Math.min(2000, 700 + Math.round(km * 85) + (portions - 1) * 35);
  return {district, point, km, delivery, path:path.reverse(), stops:stops.reverse()};
}

// Dviračiu per minutę nuvažiuojama apie 250 m. Papildomas paėmimas užtrunka 2 min.
function rideTime(route) {
  return Math.max(2, Math.ceil(route.km * 4)) + 2 * (route.stops.length - 1);
}

// Virtuvės gamina vienu metu. Laukiame ilgiausiai ruošiamo patiekalo.
function deliveryTime(items, route) {
  let prepMinutes = 0;
  for (const item of items) {
    const dish = dishById(item.id);
    const extra = Math.floor((item.quantity - 1) / 3) * 2;
    prepMinutes = Math.max(prepMinutes, dish.prepMinutes + extra);
  }
  const rideMinutes = rideTime(route);
  return {prepMinutes, rideMinutes, minutes: prepMinutes + rideMinutes};
}

function paymentFields() {
  return `<h3>${t("Mokėjimas kortele", "Card payment")}</h3>
    <label>${t("Kortelės numeris", "Card number")}
      <input id="card" inputmode="numeric" autocomplete="off" required maxlength="19" placeholder="4242 4242 4242 4242">
    </label>
    <div class="row">
      <label>${t("Galioja iki", "Expiry")}<input id="expiry" required inputmode="numeric" maxlength="5" placeholder="MM/YY" autocomplete="off"></label>
      <label>CVC<input id="cvc" required type="password" inputmode="numeric" maxlength="3" pattern="[0-9]{3}" autocomplete="off" placeholder="123"></label>
    </div>
    <button class="link" id="fillCard" type="button">${t("Įrašyti pavyzdinius duomenis","Fill sample details")}</button>`;
}

function setupPayment() {
  const card = el("card");
  const expiry = el("expiry");
  card.oninput = () => {
    card.setCustomValidity("");
    card.value = card.value.replace(/\D/g,"").slice(0,16).replace(/(\d{4})(?=\d)/g,"$1 ");
  };
  expiry.oninput = () => {
    expiry.setCustomValidity("");
    expiry.value = expiry.value.replace(/\D/g,"").replace(/^(\d\d)(\d)/,"$1/$2");
  };
  el("fillCard").onclick = () => {
    card.value = "4242 4242 4242 4242";
    expiry.value = "12/" + String(new Date().getFullYear()+3).slice(-2);
    el("cvc").value = "123";
    card.oninput();
    expiry.oninput();
  };
}

function validPayment() {
  const card = el("card");
  const expiry = el("expiry");
  if (card.value.replaceAll(" ","") !== "4242424242424242") {
    card.setCustomValidity(t("Naudok kortelę 4242 4242 4242 4242.", "Use card 4242 4242 4242 4242."));
  }
  const [month,year] = expiry.value.split("/").map(Number);
  if (!/^(0[1-9]|1[012])\/\d{2}$/.test(expiry.value) || new Date(2000+year,month,1) <= new Date()) {
    expiry.setCustomValidity(t("Patikrink galiojimo datą.", "Check the expiry date."));
  }
  return el("checkoutForm").reportValidity();
}
