"use strict";
const $ = id => document.getElementById(id);
let mode = null;
let current = null;
let tab = "discover";
let favoriteIDs = new Set();
try {
  const saved = JSON.parse(localStorage.getItem("calembours-favorites") || "[]");
  if (Array.isArray(saved)) favoriteIDs = new Set(saved.filter(Number.isInteger));
} catch (_) { /* Stockage indisponible ou données invalides. */ }

function available() {
  return mode === "clean" ? CALAMBOURS.filter(x => x.clean) : mode === "spicy" ? CALAMBOURS : [];
}
function saveFavorites() {
  try { localStorage.setItem("calembours-favorites", JSON.stringify([...favoriteIDs])); }
  catch (_) { $("status").textContent = "Les favoris ne peuvent pas être enregistrés sur cet appareil."; }
}
function toggleFavorite(id) {
  if (favoriteIDs.has(id)) favoriteIDs.delete(id); else favoriteIDs.add(id);
  $("status").textContent = favoriteIDs.has(id) ? "Ajouté aux favoris." : "Retiré des favoris.";
  saveFavorites();
  if (tab === "discover") updateHeart(); else renderList();
}
function updateHeart() {
  const selected = current && favoriteIDs.has(current.id);
  $("favorite").textContent = selected ? "♥" : "♡";
  $("favorite").setAttribute("aria-label", selected ? "Retirer des favoris" : "Ajouter aux favoris");
  $("favorite").setAttribute("aria-pressed", String(Boolean(selected)));
}
function display(item) {
  if (!item) return;
  current = item;
  $("number").textContent = "N° " + String(item.id + 1).padStart(3, "0");
  $("setup").textContent = item.setup;
  $("punchline").textContent = item.punchline;
  updateHeart();
}
function next() {
  const options = available().filter(x => !current || x.id !== current.id);
  if (options.length) display(options[Math.floor(Math.random() * options.length)]);
  else display(available()[0]);
}
function selectTab(name) {
  tab = name;
  document.querySelectorAll("[data-tab]").forEach(button => {
    if (button.dataset.tab === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("discover").hidden = name !== "discover";
  $("listing").hidden = name === "discover";
  $("search").value = "";
  $("status").textContent = "";
  if (name !== "discover") renderList();
}
function enterMode(value) {
  mode = value;
  current = null;
  $("welcome").hidden = true;
  $("reader").hidden = false;
  $("mode-label").textContent = value === "clean" ? "OPTION EXPURGÉE" : "OPTION GRIVOISE";
  selectTab("discover");
  next();
  window.scrollTo(0, 0);
}
function changeMode() {
  mode = null;
  current = null;
  $("reader").hidden = true;
  $("welcome").hidden = false;
  $("rows").replaceChildren();
  $("setup").textContent = "";
  $("punchline").textContent = "";
  window.scrollTo(0, 0);
  $("choose-clean").focus();
}
function normalize(value) {
  return value.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");
}
function renderList() {
  const favorites = tab === "favorites";
  const query = normalize($("search").value.trim());
  const items = available().filter(x => (!favorites || favoriteIDs.has(x.id)) &&
    (!query || normalize(x.setup + " " + x.punchline).includes(query)));
  $("count").textContent = items.length ? items.length + (items.length === 1 ? " calembour" : " calembours") :
    favorites && !query ? "Aucun favori dans cette option." : "Aucun résultat.";
  const fragment = document.createDocumentFragment();
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "row";
    const open = document.createElement("button");
    open.className = "open";
    const title = document.createElement("strong");
    title.textContent = item.setup;
    const sub = document.createElement("small");
    sub.textContent = item.punchline;
    open.append(title, sub);
    open.addEventListener("click", () => { selectTab("discover"); display(item); window.scrollTo(0, 0); });
    const heart = document.createElement("button");
    heart.className = "heart";
    heart.textContent = favoriteIDs.has(item.id) ? "♥" : "♡";
    heart.setAttribute("aria-label", favoriteIDs.has(item.id) ? "Retirer des favoris" : "Ajouter aux favoris");
    heart.setAttribute("aria-pressed", String(favoriteIDs.has(item.id)));
    heart.addEventListener("click", () => toggleFavorite(item.id));
    row.append(open, heart);
    fragment.append(row);
  }
  $("rows").replaceChildren(fragment);
}
$("choose-clean").addEventListener("click", () => enterMode("clean"));
$("choose-spicy").addEventListener("click", () => enterMode("spicy"));
$("change-mode").addEventListener("click", changeMode);
$("next").addEventListener("click", next);
$("favorite").addEventListener("click", () => { if (current) toggleFavorite(current.id); });
$("search").addEventListener("input", renderList);
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => selectTab(button.dataset.tab)));
$("share").addEventListener("click", async () => {
  if (!current) return;
  const text = current.setup + " → " + current.punchline;
  try {
    if (navigator.share) await navigator.share({ text });
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      $("status").textContent = "Calembour copié.";
    } else {
      window.prompt("Copiez ce calembour", text);
    }
  } catch (error) {
    if (error.name !== "AbortError") $("status").textContent = "Le partage est indisponible sur cet appareil.";
  }
});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
