// Logotipas ir šriftai įtraukti į pdf/assets.js, kad kvitas veiktų ir per file://.
function receipt(order) {
  try {
    const pdf = makeReceipt(order);
    download(pdf.output("blob"), "BoomFood-" + t("kvitas-", "receipt-") + order.id + ".pdf");
  } catch (error) {
    console.error(error);
    notify(t("Nepavyko sukurti PDF kvito.", "Could not create the PDF receipt."));
  }
}

function makeReceipt(order) {
  const pdf = new window.jspdf.jsPDF({unit:"pt", compress:true});
  for (const style of ["normal", "bold"]) {
    pdf.addFileToVFS(style + ".ttf", receiptAssets[style]);
    pdf.addFont(style + ".ttf", "Liberation", style);
  }

  const title = t("Kvitas", "Receipt");
  const number = orderNumber(order);
  const ink = "#29241f";
  const muted = "#655d54";
  const left = 22;
  const right = 318;
  pdf.setProperties({title: "BoomFood · " + title + " " + number, author:"BoomFood"});

  // Ilgesnius pavadinimus suskaidome prieš nustatydami kvito aukštį.
  pdf.setFont("Liberation", "normal").setFontSize(11);
  const rows = order.items.map(item => {
    const dish = dishById(item.id);
    const name = language === "en" && dish ? dishName(dish) : item.name;
    return {lines:pdf.splitTextToSize(name, 141), item};
  });
  const fees = order.fees || [];
  const height = 265 + rows.reduce((sum,row) => sum + 13 * row.lines.length + 11, 0) + fees.length * 18;
  pdf.addPage([340, height], height < 340 ? "landscape" : "portrait");
  pdf.deletePage(1);

  function text(value, x, y, size = 11, bold = false, align = "left", color = ink) {
    pdf.setFont("Liberation", bold ? "bold" : "normal");
    pdf.setFontSize(size).setTextColor(color);
    pdf.text(String(value), x, y, {align});
  }
  function line(y) {
    pdf.setDrawColor("#b6ab9c").setLineWidth(0.6).line(left, y, right, y);
  }

  pdf.setFillColor("#ece6de").rect(0, 0, 340, 58, "F");
  pdf.addImage(receiptAssets.logo, "PNG", left, 20, 144, 18);
  text(title, right, 36, 19, true, "right");
  text(t("Užsakymas ", "Order ") + number, left, 83, 12, true);
  text(dateText(order.date), right, 83, 10, false, "right", muted);
  line(98);
  text(t("Patiekalas", "Item"), left, 116, 10, true);
  text(t("Kiekis", "Qty"), 197, 116, 10, true, "right");
  text(t("Vnt. kaina", "Unit price"), 256, 116, 10, true, "right");
  text(t("Suma", "Amount"), right, 116, 10, true, "right");

  let y = 138;
  for (const {lines, item} of rows) {
    lines.forEach((name, i) => text(name, left, y + i * 13));
    text(item.quantity, 197, y, 11, false, "right");
    text(money(item.price), 256, y, 11, false, "right", muted);
    text(money(item.price * item.quantity), right, y, 11, true, "right");
    y += 13 * lines.length + 11;
  }
  line(y - 6);
  y += 14;
  const subtotal = order.items.reduce((sum,item) => sum + item.price * item.quantity, 0);
  text(t("Patiekalai", "Food"), left, y);
  text(money(subtotal), right, y, 11, false, "right");
  for (const fee of fees) {
    y += 18;
    text(feeName(order, fee), left, y);
    text(money(fee.cost), right, y, 11, false, "right");
  }
  pdf.setFillColor("#ece6de").roundedRect(left, y + 15, right - left, 38, 6, 6, "F");
  text(t("Sumokėta", "Paid"), left + 12, y + 39, 14, true);
  text(money(order.total), right - 12, y + 39, 16, true, "right");
  text(t("Ačiū už užsakymą!", "Thank you for your order!"), 170, y + 83, 11, true, "center", muted);
  return pdf;
}