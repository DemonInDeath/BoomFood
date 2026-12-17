// Svečias veikia vietoje. Prisijungus pagrindinė kopija yra Supabase.
let syncStatus = "guest";
let sessionNumber = 0;

function showSync(status) {
  syncStatus = status;
  const notice = el("syncNotice");
  if (!notice) return;
  notice.hidden = status === "guest" || status === "ready";
  notice.disabled = status === "loading" || status === "pending";
  notice.textContent = notice.disabled
    ? t("Įkeliama paskyra…", "Loading your account…")
    : t("Nepavyko įkelti paskyros. Bandyti dar kartą", "Could not load your account. Retry");
  notice.onclick = () => loadAccount();
}

function accountReady() {
  if (!user || syncStatus === "ready") return true;
  notify(t("Pirmiausia įkelk paskyrą.", "Wait for your account to load or retry."));
  return false;
}

async function accountCall(action, data) {
  const session = sessionNumber;
  try {
    const result = await client.rpc("boomfood_account", {
      p_owner: owner, p_action: action, p_data: data
    });
    if (session !== sessionNumber) return null;
    if (result.error) throw result.error;
    return result.data;
  } catch (error) {
    if (session !== sessionNumber) return null;
    console.warn("BoomFood", action, error.code || "network");
    if (error.code === "PGRST202" || error.code === "42883") {
      notify(t("Trūksta paskyros funkcijos. Paleisk BoomFood.sql.", "Account function missing. Run BoomFood.sql."));
    } else {
      notify(t("Nepavyko susisiekti su duomenų baze. Bandyk dar kartą.", "Database request failed. Please retry."));
    }
    return null;
  }
}

// Siunčiame tik užsakymo laukus. Formos, kortelės ir priedų čia nėra.
function orderData(order, requestId) {
  const items = order.items.map(item => {
    const place = dishById(item.id).place;
    return {id:item.id, name:item.name, price:item.price, quantity:item.quantity,
      restaurantId:place.id, restaurantName:place.name};
  });
  return {requestId, items, address:order.address, district:order.district, point:order.point,
    km:order.km, method:order.method, note:order.note, utensils:order.utensils,
    prepMinutes:order.prepMinutes, rideMinutes:order.rideMinutes, delivery:order.delivery};
}

// Senosios versijos prisijungusio naudotojo istorija. Svečio įrašų nesiunčiame.
async function importHistory(previous, requests) {
  for (const order of previous.orders || []) {
    if (!order.items?.length || order.items.some(item => !dishById(item.id))) continue;
    if (!Number.isInteger(order.delivery) || order.delivery < 700 || order.delivery > 2000) continue;
    const key = "boomfood.import." + owner + "." + order.id;
    let requestId = read(key, null);
    if (!requestId) {
      requestId = crypto.randomUUID();
      if (!write(key, requestId)) return false;
    }
    const data = orderData(order, requestId);
    data.previousDate = order.date;
    data.rating = order.rating;
    data.feedback = order.feedback;
    const result = await accountCall("order", data);
    if (!result) return false;
    if (order.request) requests[result.id] = order.request;
  }
  return true;
}

async function loadAccount() {
  if (!user || syncStatus === "loading") return;
  const session = sessionNumber;
  showSync("loading");
  const key = "boomfood.v2." + owner;
  const previous = read(key, {});
  const device = read("boomfood.device." + owner, {});
  const requests = device.requests || {};
  const name = previous.name || user.user_metadata?.display_name || "";
  let account = await accountCall("load", {name});
  if (session !== sessionNumber) return;
  if (!account) return showSync("error");

  // Senos vietinės kopijos neliečiame, kol perkėlimas nepavyko.
  if (!device.imported && Object.keys(previous).length) {
    if (!Object.keys(account.details).length) {
      const {avatar,address,dropoff,district,likes,places} = previous;
      const saved = await accountCall("profile", {name:previous.name?.length >= 2 ? previous.name : undefined,
        avatar,address,dropoff,district,likes,places});
      if (session !== sessionNumber) return;
      if (!saved) return showSync("error");
    }
    const imported = await importHistory(previous, requests);
    if (session !== sessionNumber) return;
    if (!imported) return showSync("error");
    account = await accountCall("load", {name});
    if (session !== sessionNumber) return;
    if (!account) return showSync("error");
  }

  const details = account.details;
  state.name = account.name || name;
  state.xp = account.xp;
  state.balance = account.balance;
  state.avatar = details.avatar || "";
  state.address = details.address || "";
  state.likes = Array.isArray(details.likes) ? details.likes : [];
  state.places = Array.isArray(details.places) ? details.places : [];
  state.district = Object.hasOwn(districts, details.district) ? details.district : "Senamiestis";
  state.dropoff = city.roads[details.dropoff] ? details.dropoff : null;
  state.orders = account.orders;
  for (const order of state.orders) {
    order.fees = [{name:order.km == null ? "" : distanceText(order.km), cost:order.delivery}];
    order.request = requests[order.id];
  }
  showSync("ready");
  save();
  renderHeader();
  renderCatalog();
  updateDelivery();
  if (el("dialog")?.open && el("myOrders")) profile();
}

async function updateProfile(changes) {
  if (!accountReady()) return false;
  if (user && !await accountCall("profile", changes)) return false;
  const before = state;
  state = {...state, ...changes};
  if (!user && !save()) {
    state = before;
    return false;
  }
  return true;
}
