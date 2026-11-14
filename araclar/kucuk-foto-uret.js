// Fotoğraf türevlerini ve ana sayfa özetini üretir. Kullanım: node araclar/kucuk-foto-uret.js  (ffmpeg gerekir)
//  - images/<plaj>/k/<ad>.webp  : küçük kopya (720 px) — liste kartları, galeri şeridi, ilçe kartları
//  - images/<plaj>/o/<ad>.webp  : orta kopya (1280 px) — ana sayfa vitrini, plaj/şehir başlık fotoğrafı
//  - js/kapaklar.js             : kapak fotoğraflarının bulanık önizlemesi + kucukFoto/ortaFoto yardımcıları
//  - js/ozet.js                 : ana sayfanın ihtiyaç duyduğu küçük özet (şehir sayıları + vitrin fotoğrafları)
// Var olan dosyaları atlar; yeni fotoğraf eklenince yeniden çalıştırmak yeterli.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const KOK = path.join(__dirname, "..");
const kaynak = fs.readFileSync(path.join(KOK, "js/data.js"), "utf8").replace(/^const PLAJLAR/m, "var PLAJLAR");
const PLAJLAR = new Function(kaynak + "; return PLAJLAR;")();

// Ana sayfa vitrini: elle seçilmiş manzara kareleri [plaj id, fotoğraf sırası, kadraj]
const VITRIN_SECIMI = [[34, 0], [55, 0], [55, 0], [74, 0], [43, 0, "center 88%"], [2, 0], [51, 5], [70, 4]]
  .filter((v, i, a) => a.findIndex(x => x[0] === v[0] && x[1] === v[1]) === i);
const SEHIR_SIRASI = ["İzmir", "Aydın", "Muğla", "Antalya"];

const kucukYol = f => f.replace(/^images\/([^/]+)\/(.+)\.\w+$/, "images/$1/k/$2.webp");
const ortaYol = f => f.replace(/^images\/([^/]+)\/(.+)\.\w+$/, "images/$1/o/$2.webp");
const ff = (girdi, cikti, genislik, kalite) =>
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", girdi, "-vf", `scale='min(${genislik},iw)':-2`, "-q:v", String(kalite), cikti]);
const uret = (giris, cikis, genislik, kalite) => {
  if (fs.existsSync(cikis)) return 0;
  fs.mkdirSync(path.dirname(cikis), { recursive: true });
  ff(giris, cikis, genislik, kalite);
  return 1;
};

let kucuk = 0, orta = 0;
const kapaklar = {};
const vitrinFotolari = new Set(VITRIN_SECIMI.map(([id, i]) => { const p = PLAJLAR.find(x => x.id === id); return p && p.fotograflar[i]; }).filter(Boolean));

for (const p of PLAJLAR) {
  (p.fotograflar || []).forEach((f, i) => {
    const giris = path.join(KOK, f);
    if (!fs.existsSync(giris)) return console.warn("Eksik foto:", f);
    kucuk += uret(giris, path.join(KOK, kucukYol(f)), 720, 72);
    if (i === 0 || vitrinFotolari.has(f)) {
      orta += uret(giris, path.join(KOK, ortaYol(f)), 1280, 78);
      const tmp = path.join(require("os").tmpdir(), "lqip.webp");
      ff(giris, tmp, 24, 50);
      kapaklar[f] = "data:image/webp;base64," + fs.readFileSync(tmp).toString("base64");
    }
  });
}

const yardimcilar =
  String.raw`function kucukFoto(f) { return f.replace(/^images\/([^/]+)\/(.+)\.\w+$/, "images/$1/k/$2.webp"); }` + "\n" +
  String.raw`function ortaFoto(f) { return f.replace(/^images\/([^/]+)\/(.+)\.\w+$/, "images/$1/o/$2.webp"); }` + "\n";

fs.writeFileSync(path.join(KOK, "js/kapaklar.js"),
  "// Otomatik üretildi (araclar/kucuk-foto-uret.js) — elle düzenlemeyin\nconst KAPAK_ONIZLEME = " + JSON.stringify(kapaklar) + ";\n" + yardimcilar);

// Ana sayfa özeti: data.js'i (yarım MB) yüklemeden çalışsın
const vitrin = VITRIN_SECIMI.map(([id, i, konum]) => {
  const p = PLAJLAR.find(x => x.id === id);
  if (!p || !p.fotograflar[i]) return null;
  return { foto: p.fotograflar[i], konum: konum || "", onizleme: kapaklar[p.fotograflar[i]] };
}).filter(Boolean);
const sehirler = SEHIR_SIRASI.filter(il => PLAJLAR.some(p => p.il === il))
  .concat([...new Set(PLAJLAR.map(p => p.il))].filter(il => !SEHIR_SIRASI.includes(il)))
  .map(il => ({ il, sayi: PLAJLAR.filter(p => p.il === il).length }));
fs.writeFileSync(path.join(KOK, "js/ozet.js"),
  "// Otomatik üretildi (araclar/kucuk-foto-uret.js) — elle düzenlemeyin\nconst OZET = " + JSON.stringify({ toplam: PLAJLAR.length, sehirler, vitrin }) + ";\n" + yardimcilar);

console.log("Üretilen küçük:", kucuk, "| orta:", orta, "| önizleme:", Object.keys(kapaklar).length, "| ozet.js şehir:", sehirler.length, "vitrin:", vitrin.length);
