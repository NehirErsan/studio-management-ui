import { useEffect, useState } from "react";
import "./App.css";

const salonlar = [
  { ad: "Salon 1", tur: "Reformer", renk: "#6B2D5C" },
  { ad: "Salon 2", tur: "Dans", renk: "#E2725B" },
  { ad: "Salon 3", tur: "Mat & Yoga", renk: "#2F9E8A" },
];

const egitmenler = [
  { ad: "Ece", brans: "Reformer Pilates", ders: 1 },
  { ad: "Deniz", brans: "Hip Hop", ders: 1 },
  { ad: "Mert", brans: "Yoga", ders: 1 },
  { ad: "Selin", brans: "Mat Pilates", ders: 0 },
];

const program = [
  { saat: "17.00", ders: "Reformer", salon: 0, egitmen: "Ece", dolu: 6, kapasite: 8 },
  { saat: "18.00", ders: "Hip Hop", salon: 1, egitmen: "Deniz", dolu: 12, kapasite: 16 },
  { saat: "19.00", ders: "Yoga", salon: 2, egitmen: "Mert", dolu: 9, kapasite: 14 },
];

const haftalik = [
  { g: "Pzt", v: 62 }, { g: "Sal", v: 71 }, { g: "Çar", v: 58 },
  { g: "Per", v: 74 }, { g: "Cum", v: 88 }, { g: "Cmt", v: 93 }, { g: "Paz", v: 41 },
];

const uyeSayisi = 12;

const menu = [
  { ad: "Genel Bakış", d: "M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" },
  { ad: "Ders Programı", d: "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" },
  { ad: "Üyeler", d: "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20c0-3.3 3.6-5 8-5s8 1.7 8 5" },
  { ad: "Eğitmenler", d: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" },
  { ad: "Salonlar", d: "M4 20V8l8-5 8 5v12M9 20v-6h6v6" },
];

const dk = (s) => { const [h, m] = s.split(".").map(Number); return h * 60 + m; };

function durum(saat, an) {
  const b = dk(saat);
  if (an >= b + 60) return { etiket: "Tamamlandı", sinif: "bitti" };
  if (an >= b) return { etiket: "Devam ediyor", sinif: "aktif" };
  return { etiket: "Sırada", sinif: "sirada" };
}

function Spark({ pts }) {
  const w = 120, h = 36, max = Math.max(...pts), min = Math.min(...pts);
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, h - 4 - ((p - min) / (max - min || 1)) * (h - 8)]);
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={`${line} L${w} ${h} L0 ${h}Z`} className="spark-area" />
      <path d={line} className="spark-line" />
    </svg>
  );
}

export default function App() {
  const [simdi, setSimdi] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setSimdi(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const an = simdi.getHours() * 60 + simdi.getMinutes();
  const tarih = simdi.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
  const toplamDolu = program.reduce((t, p) => t + p.dolu, 0);
  const toplamKap = program.reduce((t, p) => t + p.kapasite, 0);
  const doluluk = Math.round((toplamDolu / toplamKap) * 100);
  const aktif = program.find((p) => durum(p.saat, an).sinif === "aktif");
  const sonraki = program.find((p) => durum(p.saat, an).sinif === "sirada");
  const odak = aktif || sonraki;
  const odakDurum = aktif ? "Şu an derste" : "Sıradaki ders";
  const kalan = sonraki && !aktif ? dk(sonraki.saat) - an : null;
  const bugun = (simdi.getDay() + 6) % 7;
  const saat = simdi.getHours();
  const selam = saat < 12 ? "Günaydın" : saat < 18 ? "İyi günler" : "İyi akşamlar";

  const ozet = [
    { deger: salonlar.length, etiket: "Salon", not: "Üçü de bugün kullanımda", pts: [3, 3, 3, 3, 3, 3, 3] },
    { deger: uyeSayisi, etiket: "Aktif üye", not: "Geçen haftaya göre +2", pts: [7, 8, 8, 9, 10, 11, 12] },
    { deger: egitmenler.length, etiket: "Eğitmen", not: "Bugün 3'ü derste", pts: [3, 4, 4, 3, 4, 4, 4] },
  ];

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <circle cx="12" cy="20" r="3.6" />
              <path d="M17.7 14.3A8 8 0 0 1 17.7 25.7" />
              <path d="M21.9 10.1A14 14 0 0 1 21.9 29.9" />
              <path d="M26.1 5.9A20 20 0 0 1 26.1 34.1" />
            </svg>
          </span>
          <strong>Yankı</strong>
        </div>
        <nav aria-label="Ana menü">
          {menu.map((m, i) => (
            <a key={m.ad} href="#" className={i === 0 ? "on" : ""} aria-current={i === 0 ? "page" : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.d} /></svg>
              {m.ad}
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <span className="dot" />
          <div><b>Sistem aktif</b><small>Tüm servisler çalışıyor</small></div>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <p className="date">{tarih}</p>
          <div className="user"><span>Yönetici</span><i className="avatar me">Y</i></div>
        </header>

        <section className="hero">
          <div className="hero-text">
            <h1>Her ders bir hikâye. Hepsi sizin sahnenizde.</h1>
            <p>{selam}. Salonlarınızı, üyelerinizi ve eğitmen kadronuzu tek ekrandan yönetin.</p>
            {odak ? (
              <div className="now">
                <span className="now-tag">{odakDurum}</span>
                <div className="now-main">
                  <time>{odak.saat}</time>
                  <div>
                    <strong>{odak.ders}</strong>
                    <span>{salonlar[odak.salon].ad} · {odak.egitmen}{kalan !== null ? ` · ${kalan} dk sonra` : ""}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="now"><span className="now-tag">Bugünkü dersler tamamlandı</span></div>
            )}
          </div>
          <div className="gauge" role="img" aria-label={`Bugünkü doluluk yüzde ${doluluk}`}>
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" className="g-bg" />
              <circle cx="18" cy="18" r="15.9" className="g-fg" strokeDasharray={`${doluluk} 100`} />
            </svg>
            <div><b>%{doluluk}</b><span>Bugünkü doluluk</span></div>
          </div>
        </section>

        <section className="stats">
          {ozet.map((o) => (
            <article key={o.etiket} className="stat">
              <div>
                <span className="stat-label">{o.etiket}</span>
                <span className="stat-value">{o.deger}</span>
                <span className="stat-note">{o.not}</span>
              </div>
              <Spark pts={o.pts} />
            </article>
          ))}
        </section>

        <div className="grid">
          <section className="panel">
            <div className="panel-head">
              <h2>Bugünün ders programı</h2>
              <span className="count">{program.length} ders</span>
            </div>
            <div className="table" role="table">
              <div className="thead" role="row">
                <span>Saat</span><span>Ders</span><span>Eğitmen</span><span>Doluluk</span><span>Durum</span>
              </div>
              {program.map((p) => {
                const d = durum(p.saat, an);
                const s = salonlar[p.salon];
                return (
                  <div key={p.saat} className={`tr ${d.sinif}`} role="row">
                    <time>{p.saat}</time>
                    <div className="ders">
                      <i style={{ background: s.renk }} />
                      <div><strong>{p.ders}</strong><span>{s.ad}</span></div>
                    </div>
                    <span className="egt">{p.egitmen}</span>
                    <div className="fill" title={`${p.dolu}/${p.kapasite} kişi`}>
                      <em style={{ width: `${(p.dolu / p.kapasite) * 100}%`, background: s.renk }} />
                      <small>{p.dolu}/{p.kapasite}</small>
                    </div>
                    <span className={`badge ${d.sinif}`}>{d.etiket}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="stack">
            <section className="panel">
              <div className="panel-head"><h2>Haftalık doluluk</h2></div>
              <div className="bars">
                {haftalik.map((h, i) => (
                  <div key={h.g} className={`bar ${i === bugun ? "today" : ""}`}>
                    <span className="bar-v">{h.v}</span>
                    <i style={{ height: `${h.v}%` }} />
                    <small>{h.g}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head"><h2>Eğitmenler</h2></div>
              <ul className="people">
                {egitmenler.map((e) => (
                  <li key={e.ad}>
                    <i className="avatar">{e.ad[0]}</i>
                    <div><strong>{e.ad}</strong><span>{e.brans}</span></div>
                    <small className={e.ders ? "on" : ""}>{e.ders ? "Derste" : "Boşta"}</small>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}