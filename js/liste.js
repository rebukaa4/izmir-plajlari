// Plaj listesi: şehir sayfasından il/ilçe ve "Nasıl bir plaj?" filtreleriyle gelinir.
// Üstte seçili filtre rozetleri + ilçe çipleri, altta fotoğraflı plaj kartları.
const listeEl = document.getElementById("plaj-liste");
const sonucSayisiEl = document.getElementById("sonuc-sayisi");
const filtrelerEl = document.getElementById("filtreler");

dilSeciciOlustur("dil-secici");
applyI18n();

const urlParams = new URLSearchParams(window.location.search);
const secili = { il: urlParams.get("il") || "", ilce: urlParams.get("ilce") || "" };
// Seçilen özellikler (liste.html?ozellik=kumlu,sig,...) — tanımlar js/filtreler.js'de
let ozellikler = filtreParametresiOku(urlParams);

function parkRozetMetni(park) {
  if (park === "ucretsiz") return t("parkFree");
  if (park === "kismi") return t("parkPartial");
  if (park === "ucretli") return t("parkPaid");
  if (park === "bilinmiyor") return t("parkUnknown");
  return t("parkNone");
}

function kartRozetAdaylari(p) {
  const adaylar = [];
  if (p.derinlik && p.derinlik !== "Bilinmiyor") adaylar.push([IKON.dalga, trValue("derinlik", p.derinlik)]);
  if (p.zemin && p.zemin !== "Bilinmiyor") adaylar.push([IKON.zemin, trValue("zemin", p.zemin)]);
  if (p.dus === true) adaylar.push([IKON.dus, t("showerYes")]);
  if (p.tuvalet === true) adaylar.push([IKON.tuvalet, t("toiletYes")]);
  if (p.park === "ucretsiz") adaylar.push([IKON.park, parkRozetMetni(p.park)]);
  return adaylar.slice(0, 2);
}

function kartOlustur(p) {
  const a = document.createElement("a");
  a.href = `plaj.html?id=${p.id}`;
  a.className = "plaj-kart-foto";
  const kapakFoto = p.fotograflar && p.fotograflar.length ? p.fotograflar[0] : null;
  const onizleme = kapakFoto && typeof KAPAK_ONIZLEME !== "undefined" && KAPAK_ONIZLEME[kapakFoto];
  if (onizleme) a.style.backgroundImage = `url(${onizleme})`;
  const kucuk = kapakFoto && typeof kucukFoto === "function" ? kucukFoto(kapakFoto) : kapakFoto;
  const rozetler = kartRozetAdaylari(p);
  a.innerHTML = `
    ${kapakFoto ? `<img class="plaj-kart-img" src="${kucuk}" alt="${p.isim}" loading="lazy" decoding="async"
      onload="this.classList.add('yuklendi')" onerror="this.onerror=null;this.src='${kapakFoto}'">` : ""}
    <div class="plaj-kart-scrim"></div>
    <div class="plaj-kart-puan">${IKON.yildiz}${plajYildizHesapla(p)}</div>
    <div class="plaj-kart-icerik">
      <div class="plaj-kart-konum">${p.ilce.toUpperCase()} &middot; ${p.il.toUpperCase()}</div>
      <h2>${p.isim}</h2>
      <div class="plaj-kart-rozetler">
        ${rozetler.map(([ikon, metin]) => `<span class="plaj-kart-rozet">${ikon}${metin}</span>`).join("")}
      </div>
    </div>
  `;
  return a;
}

function eslesenler(ilceFiltresi) {
  return PLAJLAR.filter(p => {
    if (!plajFiltreyeUyar(p, ozellikler)) return false;
    if (secili.il && p.il !== secili.il) return false;
    if (ilceFiltresi && p.ilce !== ilceFiltresi) return false;
    return true;
  });
}

function adresiGuncelle() {
  const u = new URL(location.href);
  secili.ilce ? u.searchParams.set("ilce", secili.ilce) : u.searchParams.delete("ilce");
  ozellikler.length ? u.searchParams.set("ozellik", ozellikler.join(",")) : u.searchParams.delete("ozellik");
  history.replaceState(null, "", u);
}

function filtreleriCiz() {
  filtrelerEl.innerHTML = "";

  // Seçili özellikler: dokununca kaldırılır
  if (ozellikler.length) {
    const satir = document.createElement("div");
    satir.className = "ozellik-satir";
    ozellikler.forEach(anahtar => {
      const o = filtreBul(anahtar);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ozellik-aktif";
      b.innerHTML = `<span>${o.ikon} ${t(o.etiket)}</span><span class="ozellik-kapat" aria-label="${t("clearQuick")}">✕</span>`;
      b.addEventListener("click", () => { ozellikler = ozellikler.filter(a => a !== anahtar); adresiGuncelle(); filtreleVeCiz(); });
      satir.appendChild(b);
    });
    filtrelerEl.appendChild(satir);
  }

  // İlçe çipleri (yalnızca seçili özelliklere uyan plajı olan ilçeler)
  const ilceler = [];
  eslesenler(null).forEach(p => { if (!ilceler.includes(p.ilce)) ilceler.push(p.ilce); });
  ilceler.sort((a, b) => a.localeCompare(b, "tr"));
  if (secili.ilce && !ilceler.includes(secili.ilce)) secili.ilce = "";

  const grup = document.createElement("div");
  grup.className = "filtre-grup";
  const tumu = document.createElement("button");
  tumu.type = "button";
  tumu.className = "chip" + (secili.ilce ? "" : " secili");
  tumu.textContent = t("allDistricts");
  tumu.addEventListener("click", () => { secili.ilce = ""; adresiGuncelle(); filtreleVeCiz(); });
  grup.appendChild(tumu);
  ilceler.forEach(ilce => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (secili.ilce === ilce ? " secili" : "");
    chip.textContent = ilce;
    chip.addEventListener("click", () => { secili.ilce = secili.ilce === ilce ? "" : ilce; adresiGuncelle(); filtreleVeCiz(); });
    grup.appendChild(chip);
  });
  filtrelerEl.appendChild(grup);
}

function filtreleVeCiz() {
  filtreleriCiz();
  const sonuclar = eslesenler(secili.ilce)
    .sort((a, b) => plajYildizHesapla(b) - plajYildizHesapla(a) || a.isim.localeCompare(b.isim, "tr"));
  listeEl.innerHTML = "";
  if (sonuclar.length === 0) listeEl.innerHTML = `<div class="bos-durum">${t("noMatch")}</div>`;
  else sonuclar.forEach(p => listeEl.appendChild(kartOlustur(p)));
  sonucSayisiEl.textContent = t("resultsCount", sonuclar.length);
}

// Başlık: ilçe / şehir adı; geri düğmesi şehir sayfasına (filtreler korunarak) döner
const h1 = document.querySelector("header.app-header h1");
const alt = document.querySelector("header.app-header p");
const geri = document.querySelector(".geri-link");
if (secili.il) {
  if (h1) { h1.removeAttribute("data-i18n"); h1.textContent = secili.ilce || secili.il; }
  if (alt) { alt.removeAttribute("data-i18n"); alt.textContent = secili.ilce ? secili.il : t("listSubtitle"); }
  if (geri) {
    geri.href = `sehir.html?il=${encodeURIComponent(secili.il)}${ozellikler.length ? "&ozellik=" + ozellikler.join(",") : ""}`;
    geri.removeAttribute("data-i18n");
    geri.textContent = `← ${secili.il}`;
  }
}

filtreleVeCiz();
