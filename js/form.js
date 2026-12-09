/*
 * Form Buku Tamu: validasi, anti-spam (honeypot + cooldown), layar sukses. Bergantung pada
 * ui.js, format.js, db.js
 */
(function t() {
  const x = wib();
  $("d").textContent = fTgl(x.tanggal);
  $("w").textContent = x.waktu.replace(":", ".") + " WIB";
  setTimeout(t, 15e3)
})();
const COOLDOWN = 10e3, LS_KEY = "bt_last_submit", RESET_SEC = 4;
const IDS = ["nama", "inst", "hp", "kep"];
const clean = v => v.replace(/\s+/g, " ").trim();
const hasLetter = v => /\p{L}/u.test(v);
const RULES = {
  nama: v => !v ? "Nama wajib diisi." : v.length < 2 ? "Nama minimal 2 karakter." : !hasLetter(v)
    ? "Nama harus berisi huruf." : "",
  inst: v => !v ? "Instansi wajib diisi." : v.length < 2 ? "Instansi minimal 2 karakter." : "",
  hp: v => {
    if (!v) return "Nomor HP wajib diisi.";
    if (/\p{L}/u.test(v)) return "Nomor HP tidak boleh berisi huruf.";
    const s = v.replace(/[\s\-.()]/g, "");
    if (!/^\+?\d+$/.test(s)) return "Nomor HP hanya boleh berisi angka.";
    if (!(s[0] === "+" ? /^\+628/ : /^(08|628)/).test(s)) return "Awali dengan 08, 62, atau +62.";
    const n = s.replace(/\D/g, "").length;
    return n < 10 || n > 14 ? "Nomor HP harus 10–14 digit." : ""
  },
  kep: v => !v ? "Keperluan wajib diisi." : v.length < 3 ? "Keperluan minimal 3 karakter."
    : !hasLetter(v) ? "Keperluan harus berisi huruf." : ""};
function setErr(id, msg, shake) {
  const el = $(id), box = $(id + "-e");
  if (!msg) {
    box.textContent = "";
    el.classList.remove("bad", "shake");
    el.removeAttribute("aria-invalid");
    return
  }
  box.textContent = msg;
  el.classList.add("bad");
  el.setAttribute("aria-invalid", "true");
  if (shake) {
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake")
}
}

function check(id, shake) {
  const el = $(id), v = clean(el.value);
  el.value = v;
  const m = RULES[id](v);
  setErr(id, m, shake);
  return m
}

IDS.forEach(id => {
  const el = $(id);
  el.addEventListener("blur", () => check(id, true));
  el.addEventListener("input", () => {
    if (el.classList.contains("bad")) setErr(id, "")
  });
  el.addEventListener("animationend", () => el.classList.remove("shake"))
});
const lastSent = () => {
  try {
    const l = +localStorage.getItem(LS_KEY) || 0;
    return l > Date.now() ? 0 : l
  } catch (e) {
    return 0
}
};
const markSent = () => {
  try {
    localStorage.setItem(LS_KEY, String(Date.now()))
  } catch (e) {}
};
let busy = false, timer = null;
function setLoading(on) {
  const b = $("k");
  b.disabled = on;
  b.classList.toggle("loading", on);
  b.setAttribute("aria-busy", on);
  $("ks").hidden = !on;
  $("kt").textContent = on ? "Mengirim…" : "Kirim"
}

function showFinal() {
  clearInterval(timer);
  timer = null;
  $("f").hidden = true;
  $("s").hidden = true;
  $("z").hidden = false
}

function finish() {
  showFinal();
  try {
    window.close()
  } catch (e) {}
}

/* tab hasil QR umumnya tidak bisa ditutup skrip: layar akhir tetap tampil */
function showSuccess() {
  clearInterval(timer);
  IDS.forEach(id => {
    $(id).value = "";
    setErr(id, "")
  });
  $("web").value = "";
  $("f").hidden = true;
  $("s").hidden = false;
  let n = RESET_SEC;
  $("cd").textContent = n;
  const bar = $("pb");
  bar.style.transition = "none";
  bar.style.width = "100%";
  void bar.offsetWidth;
  bar.style.transition = `width ${RESET_SEC}s linear`;
  bar.style.width = "0%";
  timer = setInterval(() => {
    n--;
    $("cd").textContent = Math.max(n, 0);
    if (n <= 0) finish()
    }, 1e3)
}

async function submit() {
  if (busy) return;
  if ($("web").value) return;
  /* honeypot terisi = bot: berhenti diam-diam */
  let first = null;
  IDS.forEach(id => {
    if (check(id, true) && !first) first = id
  });
  if (first) {
    $(first).focus();
    return
  }
  const left = COOLDOWN -(Date.now() - lastSent());
  if (left > 0) {
    showToast(`Mohon tunggu ${Math.ceil(left/1e3)} detik sebelum mengirim lagi.`, "info");
    return
  }
  busy = true;
  setLoading(true);
  try {
    await DB.add({nama: $("nama").value, instansi: $("inst").value, hp: $("hp").value,
      keperluan: $("kep").value});
    markSent();
    showSuccess()
  } catch (e) {
    showToast("Gagal menyimpan, periksa koneksi lalu coba lagi.", "error")
  }
  finally {
    busy = false;
    setLoading(false)
}
}

$("k").onclick = submit;
$("f").addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.id !== "web") {
    e.preventDefault();
    submit()
}
});
/* Kembali lewat tombol back/bfcache: mulai dari formulir kosong */
addEventListener("pageshow", e => {
  if (e.persisted) location.reload()
});
