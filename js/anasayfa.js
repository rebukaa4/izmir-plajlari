// Sade ana sayfa: arkada kayan plaj fotoğrafları, önde "Hangi şehirde?" sorusu ve şehir düğmeleri.
// Veri: js/ozet.js (küçük özet) — tüm plaj verisi burada yüklenmez.

dilSeciciOlustur("dil-secici");

const ozet = typeof OZET !== "undefined" ? OZET : { sehirler: [], vitrin: [] };
const ortaYol = typeof ortaFoto === "function" ? ortaFoto : f => f;
const kucukYol = typeof kucukFoto === "function" ? kucukFoto : f => f;

// ---------- Kayan vitrin fotoğrafları ----------
const slaytKutusu = document.getElementById("vitrin-slaytlar");
let aktifSlayt = 0, slaytZamani = null;

ozet.vitrin.forEach((v, i) => {
  const s = document.createElement("div");
  s.className = "vitrin-slayt";
  if (v.konum) s.style.backgroundPosition = v.konum;
  if (v.onizleme) s.style.backgroundImage = `url(${v.onizleme})`;
  const goster = src => { s.style.backgroundImage = `url("${new URL(src, location.href).href}")`; s.classList.add("hazir"); };
  const img = new Image();
  img.decoding = "async";
  img.onload = () => { goster(img.src); if (i === 0) perdeyiKapat(); };
  // Orta boy kopya yoksa (eski önbellek vb.) büyük fotoğrafa düş
  img.onerror = () => { if (!img.dataset.yedek) { img.dataset.yedek = "1"; img.src = v.foto; } };
  if (i === 0) {
    img.fetchPriority = "high";
    img.src = kucukYol(v.foto);                      // ilk kare anında gelsin
    const orta = new Image();
    orta.onload = () => goster(orta.src);
    setTimeout(() => { orta.src = ortaYol(v.foto); }, 900);
  } else {
    setTimeout(() => { img.src = ortaYol(v.foto); }, 1500 + i * 500);
  }
  slaytKutusu.appendChild(s);
});

function slaytGoster(i) {
  aktifSlayt = i;
  slaytKutusu.querySelectorAll(".vitrin-slayt").forEach((s, j) => s.classList.toggle("aktif", j === i));
}

function slaytZamanla() {
  clearInterval(slaytZamani);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  slaytZamani = setInterval(() => slaytGoster((aktifSlayt + 1) % ozet.vitrin.length), 5200);
}

if (ozet.vitrin.length) { slaytGoster(0); slaytZamanla(); }

// ---------- Açılış perdesi: ilk fotoğraf gelince (en geç 1.6 sn) yumuşakça kalkar ----------
const perde = document.getElementById("giris-perde");
let perdeKapandi = false;
function perdeyiKapat() {
  if (perdeKapandi || !perde) return;
  perdeKapandi = true;
  document.body.classList.add("acildi");
  perde.classList.add("kapandi");
  setTimeout(() => perde.remove(), 700);
}
setTimeout(perdeyiKapat, 1600);

// ---------- Şehir düğmeleri ----------
const sehirKutusu = document.getElementById("sehir-dugmeleri");
ozet.sehirler.forEach(({ il, sayi }, i) => {
  const a = document.createElement("a");
  a.className = "sehir-dugme";
  a.style.setProperty("--sira", i);
  a.href = `sehir.html?il=${encodeURIComponent(il)}`;
  a.innerHTML = `<span class="sehir-dugme-ad">${il}</span><span class="sehir-dugme-sayi">${sayi} ${t("beachSuffix")}</span><span class="sehir-dugme-ok" aria-hidden="true">›</span>`;
  sehirKutusu.appendChild(a);
});
