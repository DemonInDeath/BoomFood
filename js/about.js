function about() {
  show(`<div class="pad">
    <h2 id="title">${t("Apie BoomFood", "About BoomFood")}</h2>
    <p>${t("Atrask Vilniaus restoranus ir užsisakyk maisto į namus.", "Explore restaurants in Vilnius and order to your door.")}</p>
    <h3>${t("Kaip užsisakyti?", "How does it work?")}</h3>
    <p>${t("Rinkis iš kelių restoranų arba spausk „Nustebink mane“. Pristatymo kaina priklauso nuo atstumo ir porcijų skaičiaus. Atvykimo laiką skaičiuojame pagal patiekalų paruošimo trukmę ir kurjerio maršrutą.", "Mix dishes from different restaurants or try Surprise me. Delivery costs depend on distance and quantity. Arrival estimates include preparation and travel time.")}</p>
    <h3>${t("Kur saugomi duomenys?", "Where is my data stored?")}</h3>
    <p>${t("Prisijungus profilis, mėgstamiausi, XP, balansas ir užsakymų istorija saugomi paskyroje. Svečio duomenys, krepšelis, pagalbos prašymai ir restoranų atsiliepimai lieka šioje naršyklėje.", "Your profile, favourites, XP, balance and order history are saved to your account when signed in. Guest data, the cart, support requests and restaurant reviews stay in this browser.")}</p>
    <p>${client ? t("Registraciją ir prisijungimą tvarko „Supabase“.", "Supabase handles account sign-up and sign-in.") : t("Veikia vietinis svečio profilis.", "Using a local guest profile.")}</p>
  </div>`);
}

const reviews = read("boomfood.reviewsByRestaurant.v1", {});
function reviewsFor(id) {
  if (!reviews[id]) {
    reviews[id] = seedReviews[id].map(([name, rating, comment]) => ({name, rating, comment}));
  }
  return reviews[id];
}

function rating(id) {
  const list = reviewsFor(id);
  const sum = list.reduce((total, item) => total + Number(item.rating), 0);
  return list.length ? (sum / list.length).toFixed(1) : "–";
}

function showReviews(id) {
  const place = restaurants.find(r => r.id === id);
  show(`<div class="pad">
    <h2 id="title">${place.name}</h2>
    <h3>${t("Atsiliepimai", "Reviews")} · ★ ${rating(id)}</h3>
    <form id="review">
      <label>${t("Vardas", "Name")}<input id="author" required maxlength="40" value="${safe(state.name)}"></label>
      <label>${t("Įvertinimas", "Rating")}
        <select id="score">${[5,4,3,2,1].map(n => `<option value="${n}">${"★".repeat(n)}</option>`).join("")}</select>
      </label>
      <label>${t("Komentaras", "Comment")}<textarea id="comment" required maxlength="500"></textarea></label>
      <button class="primary wide">${t("Palikti atsiliepimą", "Add review")}</button>
    </form>
    ${reviewsFor(id).map(item => `<section class="review">
      <div class="row"><b>${safe(item.name)}</b><span>★ ${safe(item.rating)}</span></div>
      <p>${safe(item.comment)}</p></section>`).join("")}
  </div>`);
  el("review").onsubmit = event => {
    event.preventDefault();
    const name = el("author").value.trim();
    const comment = el("comment").value.trim();
    if (!name || !comment) return notify(t("Užpildyk laukus.", "Fill in all fields."));
    reviews[id].unshift({name, rating: Number(el("score").value), comment});
    if (!write("boomfood.reviewsByRestaurant.v1", reviews)) {
      reviews[id].shift();
      return;
    }
    renderCatalog();
    showReviews(id);
  };
}

// Vienam užsakymui galima pridėti vieną vietinį pagalbos prašymą.
function showSupport(order) {
  const title = `<h2 id="title">${t("Pagalbos prašymas", "Support request")} ${safe(orderNumber(order))}</h2>`;
  const request = order.request;
  if (request) {
    show(`<div class="pad">${title}<small>${dateText(request.date)}</small>
      <h3>${safe(request.topic)}</h3><p>${safe(request.text)}</p>
      ${request.file ? `<button class="soft wide" id="fileDownload">↓ ${safe(request.filename)}</button>` : ""}
      <p>${t("Išsaugota tik šiame įrenginyje.", "Saved only on this device.")}</p>
      <button class="primary" id="back">${t("Grįžti", "Back")}</button></div>`);
    el("back").onclick = () => showOrder(order);
    if (request.file) el("fileDownload").onclick = () => {
      const bytes = atob(request.file.split(",")[1]);
      const data = Uint8Array.from(bytes, char => char.charCodeAt(0));
      download(new Blob([data], {type:"application/octet-stream"}), request.filename);
    };
    return;
  }
  show(`<form class="pad" id="request">${title}
    <p>${t("Prašymas su priedu liks tik šioje naršyklėje.", "This request and its attachment stay in this browser.")}</p>
    <label>${t("Tema", "Topic")}<select id="topic">
      <option>${t("Trūksta patiekalo", "Missing dish")}</option>
      <option>${t("Pristatymas", "Delivery")}</option>
      <option>${t("Kita", "Other")}</option>
    </select></label>
    <label>${t("Aprašymas", "Details")}<textarea required minlength="5" maxlength="500" id="details"></textarea></label>
    <label>${t("Priedas", "Attachment")} (PDF, DOC, DOCX, JPEG, PNG · 1 MB)
      <input type="file" id="file" accept=".pdf,.doc,.docx,.jpeg,.jpg,.png">
    </label>
    <label class="check"><input type="checkbox" required>${t("Patvirtinu pateiktus duomenis", "I confirm these details")}</label>
    <button class="primary wide">${t("Išsaugoti prašymą", "Save request")}</button>
  </form>`);
  el("request").onsubmit = async event => {
    event.preventDefault();
    const text = el("details").value.trim();
    const topic = el("topic").value;
    const file = el("file").files[0];
    if (text.length < 5) return notify(t("Įrašyk bent 5 simbolius.", "Enter at least 5 characters."));
    if (file && (!/\.(pdf|docx?|jpe?g|png)$/i.test(file.name) || file.size > 1000000 || !file.size)) {
      return notify(t("Netinkamas failas arba dydis.", "Invalid file or size."));
    }
    try {
      const data = file ? await readFile(file) : "";
      if (!state.orders.includes(order)) return;
      order.request = {date: Date.now(), text, topic, file: data, filename: file?.name};
      if (!save()) { delete order.request; return; }
      showSupport(order);
    } catch {
      notify(t("Failo perskaityti nepavyko.", "Cannot read file."));
    }
  };
}
