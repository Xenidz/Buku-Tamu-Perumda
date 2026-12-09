/*
 * Util UI bersama: gerbang PIN, toast, modal konfirmasi, empty state, skeleton (dipakai
 * index, admin, arsip)
 */
const $ = i => document.getElementById(i), show = (i, on = true) => $(i).classList.toggle("on", on);
const escU = s => String(s)
  .replace(/[&<>"']/g,
    c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
/* ---------- Toast ---------- */
const TOAST_ICON = {
  success: ('<svg viewBox="0 0 24 24" aria-hidden="true">' + '<circle cx="12" cy="12" r="9"/>' +
    '<path class="draw" pathLength="1" d="M8 12.5l3 3 5-6"/>' + '</svg>'),
  error: ('<svg viewBox="0 0 24 24" aria-hidden="true">' + '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M12 7.5v5.5M12 16.5v.01"/>' + '</svg>'),
  info: ('<svg viewBox="0 0 24 24" aria-hidden="true">' + '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M12 11v5M12 7.5v.01"/>' + '</svg>')};
function showToast(message, type = "info", duration) {
  if (!TOAST_ICON[type]) type = "info";
  let box = document.getElementById("toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    document.body.appendChild(box)
  }
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.setAttribute("role", type === "error" ? "alert" : "status");
  t.innerHTML = TOAST_ICON[type] +
    ('<div class="tx">' + '</div>' +
      '<button type="button" class="tc" aria-label="Tutup notifikasi">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + '<path d="M7 7l10 10M17 7L7 17"/>' +
      '</svg>' + '</button>');
  t.querySelector(".tx").textContent = message;
  let gone = false, timer;
  const close = () => {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    t.classList.remove("in");
    t.classList.add("out");
    setTimeout(() => t.remove(), 260)
  };
  t.querySelector(".tc").onclick = close;
  t.addEventListener("mouseenter", () => clearTimeout(timer));
  t.addEventListener("mouseleave", () => {
    if (!gone) timer = setTimeout(close, 1500)
  });
  box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("in")));
  timer = setTimeout(close, duration || (type === "error" ? 4000 : 3500));
  return close
}

/* ---------- Modal konfirmasi (Promise<boolean>) ---------- */
let _cf = 0;
function showConfirmModal({title = "Konfirmasi", message = "", confirmText = "Ya",
  cancelText = "Batal", isDanger = false} = {}) {
  return new Promise(resolve => {
    const id = ++_cf, prev = document.activeElement, d = document.createElement("div");
    d.className = "dlg confirm";
    const ic = isDanger ? '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/>'
      : '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>';
    d.innerHTML = `<div role="alertdialog" aria-modal="true" aria-labelledby="cfT${id}" aria-describedby="cfM${id}">` +
      `<div class="cf-ic${isDanger?" danger":""}">` +
      `<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>` + `</div>` + `<h2 id="cfT${id}">` +
      `</h2>` + `<p id="cfM${id}">` + `</p>` + `<div class="btns">` +
      `<button type="button" class="btn ghost" data-r="0">` + `</button>` +
      `<button type="button" class="btn ${isDanger?"danger":"main"}" data-r="1">` + `</button>` +
      `</div>` + `</div>`;
    d.querySelector("h2").textContent = title;
    d.querySelector("p").textContent = message;
    const [no, yes] = d.querySelectorAll("button");
    no.textContent = cancelText;
    yes.textContent = confirmText;
    let done = false;
    const finish = v => {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", onKey, true);
      d.classList.remove("on");
      setTimeout(() => d.remove(), 240);
      try {
        prev && prev.focus && prev.focus()
      } catch (e) {}
      resolve(v)
    };
    const onKey = e => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        finish(false)
      }
      else if (e.key === "Tab") {
        const a = document.activeElement;
        if (e.shiftKey && a === no) {
          e.preventDefault();
          yes.focus()
        } else if (!e.shiftKey && a === yes) {
          e.preventDefault();
          no.focus()
    }
    }
    };
    let dn = null;
    d.addEventListener("pointerdown", e => dn = e.target);
    d.addEventListener("click", e => {
      if (e.target === d && dn === d) return finish(false);
      const b = e.target.closest("button[data-r]");
      if (b) finish(b.dataset.r === "1")
    });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(d);
    requestAnimationFrame(() => {
      d.classList.add("on");
      (isDanger ? no : yes).focus()
})
})
}

/*
 * Modal biasa (.dlg): tutup dengan Escape atau klik backdrop, kecuali gerbang PIN dan
 * modal konfirmasi
 */
let _dn = null;
document.addEventListener("pointerdown", e => _dn = e.target, true);
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const o = [...document.querySelectorAll(".dlg.on:not(#dPin):not(.confirm)")].pop();
  if (o) o.classList.remove("on")
});
document.addEventListener("click", e => {
  const d = e.target;
  if (d.classList && d.classList.contains("dlg") && d.classList.contains("on") && d.id !== "dPin" &&
    !d.classList.contains("confirm") && _dn === d) d.classList.remove("on")
});
/* ---------- Layar loading awal + animasi masuk halaman ---------- */
(function() {
  const html = document.documentElement, s = document.getElementById("splash"),
    t0 = performance.now();
  let ran = false;
  const go = () => {
    if (ran) return;
    ran = true;
    const wait = s && !html.classList.contains("seen")
      ? Math.max(0, (+s.dataset.min || 650) -(performance.now() - t0)) : 0;
    setTimeout(() => {
      if (s) s.classList.add("out");
      html.classList.remove("pre");
      html.classList.add("go");
      try {
        sessionStorage.setItem("bt_seen", "1")
      } catch (e) {}
      if (s) setTimeout(() => s.remove(), 500)
      }, wait)
  };
  document.readyState === "complete" ? go() : addEventListener("load", go);
  setTimeout(go, 6000)
})();
/* ---------- Animasi sukses (unduhan berhasil) ---------- */
function showDone(message) {
  const old = document.getElementById("donepop");
  if (old) old.remove();
  const d = document.createElement("div");
  d.id = "donepop";
  d.className = "donepop";
  d.setAttribute("role", "status");
  d.innerHTML = '<div>' + '<svg viewBox="0 0 52 52" aria-hidden="true">' +
    '<circle class="draw" pathLength="1" cx="26" cy="26" r="22"/>' +
    '<path class="draw" pathLength="1" style="animation-delay:.4s" d="M16 27l7 7 13-14"/>' +
    '</svg>' + '<b>' + '</b>' + '</div>';
  d.querySelector("b").textContent = message;
  document.body.appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("in")));
  setTimeout(() => {
    d.classList.remove("in");
    setTimeout(() => d.remove(), 260)
    }, 1900)
}

/* ---------- Empty state ---------- */
const EMPTY_ICON = {
  empty: ('<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>' +
    '<path d="M4 13h4.5l1 2h5l1-2H20"/>' + '</svg>'),
  search: ('<svg viewBox="0 0 24 24" aria-hidden="true">' + '<circle cx="11" cy="11" r="6"/>' +
    '<path d="M20 20l-4.5-4.5M9 11h4"/>' + '</svg>'),
  error: ('<svg viewBox="0 0 24 24" aria-hidden="true">' + '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M12 7.5v5.5M12 16.5v.01"/>' + '</svg>')};
/*
 * kind: "empty" (belum ada data) | "search" (filter tanpa hasil) | "error" (gagal memuat).
 * action = nilai data-act untuk tombol
 */
function emptyState({kind = "empty", title = "", desc = "", actionText = "", action = ""} = {}) {
  return `<div class="empty" role="status">` +
    `<div class="empty-ic">${EMPTY_ICON[kind]||EMPTY_ICON.empty}</div>` +
    `<h2>${escU(title)}</h2>` +
    `<p>${escU(desc)}</p>${actionText?`<button type="button" class="btn ghost sm" data-act="${escU(action)}">${escU(actionText)}</button>`:""}</div>`
}

/* ---------- Skeleton loading ---------- */
const sk = (w, h = 14, x = "") => `<span class="sk" style="width:${w};height:${h}px;${x}"></span>`;
function skelTable(n = 5) {
  const W = ["22px", "75%", "85%", "70%", "50%", "70%", "90%"];
  return `<div class="tw sklt" aria-hidden="true">${Array.from({length:n},()=>`<div class="skrow">${W.map(w=>sk(w)).join("")}</div>`).join("")}</div>`
}

function skelStats() {
  return `<div aria-hidden="true">` +
    `<div class="kpi">${[0,1,2].map(()=>`<div>${sk("38px",22,"margin-bottom:6px")}${sk("70px",11)}</div>`).join("")}</div>` +
    `<div style="margin-top:16px">${sk("90px",11,"margin-bottom:8px")}${[88,62,40].map(w=>sk(w+"%",28,"margin-bottom:5px;border-radius:10px")).join("")}</div>` +
    `</div>`
}

function skelCards(n = 4) {
  return `<div aria-hidden="true">${Array.from({length:n},()=>`<div class="mon"><div class="t">${sk("90px",16)}<br>${sk("150px",12,"margin-top:8px")}</div><div class="b">${sk("62px",34,"border-radius:12px")}${sk("62px",34,"border-radius:12px")}${sk("62px",34,"border-radius:12px")}</div></div>`).join("")}</div>`
}

/* ---------- Gerbang PIN ---------- */
function gate(ok) {
  document.body.insertAdjacentHTML("beforeend", '<div class="dlg form" id="dPin">' +
    '<div style="max-width:300px">' + '<h2>Masukkan PIN</h2>' +
    '<div class="sub" style="margin-bottom:0">Halaman ini khusus admin.</div>' +
    '<input id="pin" type="password" inputmode="numeric" autocomplete="off" style="margin-top:12px;text-align:center;letter-spacing:.3em">' +
    '<div class="err" id="pinE">' + '</div>' +
    '<button class="btn main" id="pinGo" style="margin-top:4px">Masuk</button>' + '</div>' +
    '</div>');
  const go = async() => {
    DB.setPin($("pin").value.trim());
    $("pinE").textContent = "";
    if (await DB.cek()) {
      $("pin").value = "";
      show("dPin", false);
      replay();
      ok()
    } else {
      DB.setPin("");
      $("pinE").textContent = "PIN salah atau koneksi bermasalah."
  }
  };
  $("pinGo").onclick = go;
  $("pin").addEventListener("keydown", e => {
    if (e.key === "Enter") go()
  });
  (async() => {
    if (await DB.cek()) ok();
    else {
      DB.setPin("");
      show("dPin");
      $("pin").focus()
  }
  })()
}

/* putar ulang animasi masuk konten setelah PIN benar */
function replay() {
  const h = document.documentElement;
  h.classList.remove("go");
  void h.offsetWidth;
  h.classList.add("go")
}

