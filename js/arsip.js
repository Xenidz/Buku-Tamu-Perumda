$("list").innerHTML = skelCards(4);
async function start() {
  $("list").innerHTML = skelCards(4);
  try {
    await DB.getSet()
  } catch (e) {}
  try {
    const m = await DB.months(),
      d = await Promise.all(m.map(async([k, n]) => ({k, n, h: n ? new Set((await DB.list(k + "-01", lastDay(k))).map(x => x.tanggal)).size : 0})));
    const total = d.reduce((a, x) => a + x.n, 0);
    $("info").textContent = `${total} tamu · ${d.filter(x=>x.n).length} bulan terisi`;
    if (!total) {
      $("list").innerHTML = emptyState({kind: "empty", title: "Belum ada arsip tamu",
        desc: "Arsip bulanan akan muncul di sini setelah ada tamu tercatat."});
      return
    }
    let y = "", h = "";
    d.forEach(x => {
      const yy = x.k.slice(0, 4);
      if (yy !== y) {
        y = yy;
        h += `<label class="yr">${y}</label>`
      }
      h += (`<div class="mon">` + `<div class="t">` + `<b>${BLN[+x.k.slice(5)-1]}</b>` +
        `<small>${x.n?`${x.n} tamu · ${x.h} hari aktif`:"Belum ada tamu"}</small>` + `</div>` +
        `<div class="b">` + `<a class="btn ghost sm" href="admin.html#${x.k}">Buka</a>` +
        `<button class="btn sm" data-k="${x.k}" data-t="x" ${x.n?"":"disabled"}>Excel<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">` +
        `<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19h14"/>` + `</svg>` + `</button>` +
        `<button class="btn sm" data-k="${x.k}" data-t="p" ${x.n?"":"disabled"}>PDF<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">` +
        `<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19h14"/>` + `</svg>` + `</button>` + `</div>` +
        `</div>`)
    });
    $("list").innerHTML = h
  } catch (e) {
    $("info").textContent = "Gagal memuat";
    $("list").innerHTML = emptyState({kind: "error", title: "Gagal memuat arsip",
      desc: "Periksa koneksi internet lalu coba lagi.", actionText: "Coba lagi", action: "retry"});
    showToast("Gagal memuat arsip.", "error")
}
}

$("list").onclick = async e => {
  const r = e.target.closest("button[data-act=retry]");
  if (r) return start();
  const b = e.target.closest("button[data-k]");
  if (!b) return;
  const k = b.dataset.k, f = k + "-01", t = lastDay(k);
  b.disabled = true;
  try {
    const rows = await DB.list(f, t);
    b.dataset.t === "x" ? await unduh(rows, f, t) : unduhPdf(rows, f, t);
    showDone(`${b.dataset.t==="x"?"Excel":"PDF"} berhasil diunduh`)
  } catch (x) {
    showToast("Gagal mengunduh berkas.", "error")
  } finally {
    b.disabled = false
}
};
$("dla").onclick = async() => {
  const b = $("dla");
  b.disabled = true;
  showToast("Menyiapkan cadangan…", "info", 2000);
  try {
    const n = await cadang();
    n ? showDone(`Cadangan ${n} bulan diunduh`)
      : showToast("Belum ada data untuk dicadangkan.", "info")
  } catch (e) {
    showToast("Gagal membuat cadangan.", "error")
  } finally {
    b.disabled = false
}
};
gate(start);
