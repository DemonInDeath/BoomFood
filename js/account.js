let client = null;
let user = null;

// Jei projekte jau pateiktas klientas, naudojame jį.
function initAccount() {
  if (typeof supabaseClient !== "undefined" && supabaseClient) {
    connect(supabaseClient);
  } else if (settings.url && settings.publishableKey) {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = () => {
      try {
        connect(window.supabase.createClient(settings.url, settings.publishableKey));
      } catch {
        notify(t("Patikrink „Supabase“ nustatymus.", "Check Supabase settings."));
      }
    };
    script.onerror = () => notify(t("Prisijungimas nepasiekiamas.", "Sign-in unavailable."));
    document.head.append(script);
  }
}

function connect(api) {
  client = api;
  if (el("myOrders") && el("dialog").open) profile();
  api.auth.onAuthStateChange((event, session) => {
    user = session?.user || null;
    const next = user?.id || "guest";
    if (owner === next) return;
    sessionNumber++;
    showSync("guest");
    const guest = owner === "guest" ? state : null;
    owner = next;
    state = loadState();
    if (!state.name && user) state.name = user.user_metadata?.display_name || "";
    if (guest?.cart.length && !state.cart.length) {
      state.cart = guest.cart;
      if (save()) {
        guest.cart = [];
        write("boomfood.v2.guest", guest);
      }
    }
    closeDialog();
    choose("all");
    renderHeader();
    updateDelivery();
    // Supabase turi baigti keisti sesiją prieš pirmąją duomenų užklausą.
    if (user) {
      showSync("pending");
      setTimeout(() => { if (owner === next) loadAccount(); }, 0);
    }
  });
}

function authForm(register) {
  const login = t("Prisijungti", "Sign in");
  const signup = t("Registruotis", "Sign up");
  show(`<form class="pad" id="auth">
    <h2 id="title">${register ? signup : login}</h2>
    ${register ? `<label>${t("Vardas", "Name")}<input id="newName" required minlength="2" maxlength="30" autocomplete="nickname"></label>` : ""}
    <label>${t("El. paštas", "Email")}<input id="email" type="email" autocomplete="email" required></label>
    <label>${t("Slaptažodis", "Password")}<input id="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="${register ? 8 : 1}" required></label>
    <p role="alert" id="authMessage"></p>
    <button class="primary wide" id="submitAuth">${register ? signup : login}</button>
    <button class="soft wide" type="button" id="switch">${register ? login : signup}</button>
  </form>`);
  el("switch").onclick = () => authForm(!register);
  el("auth").onsubmit = async event => {
    event.preventDefault();
    const message = el("authMessage");
    const button = el("submitAuth");
    const credentials = {email: el("email").value.trim(), password: el("password").value};
    button.disabled = true;
    try {
      let result;
      if (register) {
        const name = el("newName").value.trim();
        if (name.length < 2) {
          message.textContent = t("Vardas per trumpas.", "Name too short.");
          return;
        }
        credentials.options = {data: {display_name: name}};
        result = await client.auth.signUp(credentials);
      } else {
        result = await client.auth.signInWithPassword(credentials);
      }
      if (result.error) throw result.error;
      if (!result.data.session) message.textContent = t("Patikrink savo el. paštą.", "Check your email.");
    } catch (error) {
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}

function locationForm() {
  if (!accountReady()) return;
  show(`<form class="pad" id="locationForm">
    <h2 id="title">${t("Pristatymo vieta", "Delivery address")}</h2>
    <p>Vilnius</p>
    <label>${t("Gatvė ir namo numeris", "Street and number")}
      <input id="address" maxlength="90" value="${safe(state.address)}">
    </label>
    <button class="primary wide">${t("Išsaugoti", "Save")}</button>
  </form>`);
  el("locationForm").onsubmit = async event => {
    event.preventDefault();
    const address = el("address").value.trim();
    const dropoff = findAddress(address);
    const district = dropoff != null ? nearestDistrict(dropoff) : state.district;
    if (!await updateProfile({address,dropoff,district})) return;
    renderHeader();
    renderCatalog();
    closeDialog();
  };
}

function avatar() {
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(state.avatar)) {
    return `<img src="${safe(state.avatar)}" alt="">`;
  }
  return state.name ? safe(state.name[0].toUpperCase()) : icon("user");
}

function profile() {
  const name = state.name || t("Svečias", "Guest");
  show(`<div class="pad">
    <h2 id="title">${t("Mano profilis", "My profile")}</h2>
    <div class="row"><span class="avatar">${avatar()}</span>
      <div class="grow"><h3>${safe(name)}</h3>
      <small>${safe(user?.email || t("Vietinis profilis", "Local profile"))}</small></div>
    </div>
    ${user ? `<button class="link wide" id="reloadAccount">${t("Atnaujinti paskyros duomenis","Refresh account data")}</button>` : ""}
    ${client && !user ? `<button class="primary wide" id="login">${t("Prisijungti arba registruotis", "Sign in or register")}</button>` : ""}
    <div class="summary">
      <div class="row"><b>${t("Lygis", "Level")} ${level()}</b>${state.xp % 100} / 100 XP</div>
      <progress value="${state.xp % 100}" max="100"></progress>
      <div class="row">${t("Balansas", "Balance")} <b>${money(state.balance)}</b></div>
      <details><summary>${t("Apdovanojimai", "Rewards")}</summary>
        <p>${t("Už užsakymą gauni 30 XP ir po 5 XP už porciją.", "Earn 30 XP per order and 5 XP per portion.")}</p>
        ${[1,2,3].map(i => `<div class="row">${t("Lygis", "Level")} ${level()+i}<b>+${money(reward(level()+i))}</b></div>`).join("")}
      </details>
    </div>
    <button class="soft wide" id="myOrders">${icon("receipt")} ${t("Mano užsakymai", "My orders")}</button>
    <button class="soft wide" id="edit">${t("Redaguoti profilį", "Edit profile")}</button>
    <button class="soft wide" id="appearance">${el("theme").textContent}</button>
    <button class="soft wide" id="lang">${el("language").textContent}</button>
    <button class="link wide" id="info">${t("Apie BoomFood", "About BoomFood")}</button>
    ${user ? `<button class="link wide" id="logout">${t("Atsijungti", "Sign out")}</button>` : ""}
  </div>`);
  el("myOrders").onclick = openHistory;
  if (user) el("reloadAccount").onclick = () => { closeDialog(); loadAccount(); };
  el("edit").onclick = editProfile;
  el("appearance").onclick = () => { toggleTheme(); profile(); };
  el("lang").onclick = () => { toggleLanguage(); profile(); };
  el("info").onclick = about;
  if (el("login")) el("login").onclick = () => authForm(false);
  if (user) el("logout").onclick = async () => {
    const {error} = await client.auth.signOut({scope:"local"});
    if (error) notify(error.message);
  };
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function editProfile() {
  if (!accountReady()) return;
  show(`<form id="editForm" class="pad">
    <h2 id="title">${t("Redaguoti profilį", "Edit profile")}</h2>
    <label>${t("Vardas", "Name")}<input required id="name" minlength="2" maxlength="30" value="${safe(state.name)}"></label>
    <label>${t("Nuotrauka", "Photo")} (JPG, PNG, WebP · 500 KB)<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
    <button class="primary wide">${t("Išsaugoti", "Save")}</button>
    ${user ? "" : `<button class="link wide" type="button" id="clear">${t("Išvalyti šio profilio vietinius duomenis", "Clear local profile data")}</button>`}
  </form>`);
  el("editForm").onsubmit = async event => {
    event.preventDefault();
    const name = el("name").value.trim();
    if (name.length < 2) return notify(t("Vardas per trumpas.", "Name too short."));
    const file = el("photo").files[0];
    if (file && (file.size > 500000 || !["image/jpeg","image/png","image/webp"].includes(file.type))) {
      return notify(t("Netinkamas failas arba dydis.", "Invalid file or size."));
    }
    const current = state;
    try {
      const photo = file ? await readFile(file) : state.avatar;
      if (state !== current) return;
      if (!await updateProfile(file ? {name, avatar:photo} : {name})) return;
      renderHeader();
      profile();
    } catch {
      notify(t("Failo perskaityti nepavyko.", "Cannot read file."));
    }
  };
  if (!user) el("clear").onclick = () => {
    if (!confirm(t("Ištrinti šio profilio krepšelį, istoriją, priedus, XP ir nuostatas šiame įrenginyje?", "Clear this profile’s local cart, orders, attachments, XP and preferences?"))) return;
    if (!write("boomfood.v2." + owner, {})) return;
    state = loadState();
    closeDialog();
    choose("all");
    renderHeader();
    updateDelivery();
  };
}
