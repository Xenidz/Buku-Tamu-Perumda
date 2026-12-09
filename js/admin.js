let mode = "b", rows = [], cur = null, seq = 0;
const today = wib().tanggal;
$("tw").hidden = true;
$("emp").innerHTML = skelTable(6);
$("st").innerHTML = skelStats();
const range = () => {
  const k = $("bln").value;
  return mode === "h" ? [today, today] : mode === "r"
    ? [$("f").value || k + "-01", $("t").value || lastDay(k)] : [k + "-01", lastDay(k)]
};
async function months() {
  const m = await DB.months(), v = $("bln").value;
  $("bln").innerHTML = m.map(([k, n]) => `<option value="${k}">${nmBln(k)} (${n})</option>`)
    .join("");
  const h = location.hash.slice(1), w = v || (/^\d{4}-\d{2}$/.test(h) ? h : today.slice(0, 7));
  $("bln").value = [...$("bln").options].some(o => o.value === w) ? w : today.slice(0, 7)
}

function stat(a) {
  const per = {}, ins = {};
  a.forEach(r => {
    per[r.tanggal] = (per[r.tanggal] || 0) + 1;
    const n = r.instansi.trim();
    (ins[n.toLowerCase()] ??= {n, c: 0}).c++
  });
  const d = Object.entries(per).sort(), mx = Math.max(1, ...d.map(x => x[1])),
    top = Object.values(ins).sort((x, y) => y.c - x.c).slice(0, 3);
  $("st").innerHTML = !a.length
    ? '<div class="sub" style="margin:0">Belum ada data pada rentang ini.</div>'
    : `<div class="kpi">` + `<div>` + `<b>${a.length}</b>` + `<small>Kunjungan</small>` + `</div>` +
    `<div>` + `<b>${d.length}</b>` + `<small>Hari aktif</small>` + `</div>` + `<div>` +
    `<b>${(a.length/d.length).toFixed(1)}</b>` + `<small>Rata-rata/hari</small>` + `</div>` +
    `</div>` +
    `<label>Instansi teratas</label>${top.map(x=>`<div class="bar"><span>${esc(x.n)}</span><i style="width:${x.c/top[0].c*100}%"></i><em>${x.c}</em></div>`).join("")}<label>Per hari</label>` +
    `<div class="days">${d.map(([k,n])=>`<div title="${fTgl(k)}: ${n}" style="height:${n/mx*100}%"></div>`).join("")}</div>`
}

const isFiltered = () => mode !== "b" || $("bln").value !== today.slice(0, 7);
const emptyHtml = () => isFiltered()
? emptyState({kind: "search", title: "Tidak ada hasil",
  desc: "Tidak ada tamu yang cocok dengan filter ini.", actionText: "Reset Filter",
  action: "reset"})
: emptyState({kind: "empty", title: "Belum ada data tamu",
  desc: "Kunjungan yang tercatat akan muncul di sini."});
async function load() {
  const my = ++seq;
  $("tw").hidden = true;
  $("emp").innerHTML = skelTable(6);
  $("st").innerHTML = skelStats();
  try {
    const [f, t] = range(), data = await DB.list(f, t);
    if (my !== seq) return;
    rows = data;
    $("tb").innerHTML = rows.map((r, i) => `<tr>` + `<td data-l="No">${i+1}</td>` +
      `<td data-l="Nama">${esc(r.nama)}</td>` + `<td data-l="Instansi">${esc(r.instansi)}</td>` +
      `<td data-l="Tanggal">${fTgl(r.tanggal)}</td>` +
      `<td data-l="Waktu">${r.waktu.replace(":",".")}</td>` + `<td data-l="HP">${esc(r.hp)}</td>` +
      `<td data-l="Keperluan">${esc(r.keperluan)}</td>` + `<td>` + `<div class="acts">` +
      `<button class="x ed" data-id="${r.id}" title="Ubah keperluan" aria-label="Ubah keperluan">✎</button>` +
      `<button class="x" data-id="${r.id}" title="Hapus" aria-label="Hapus">✕</button>` + `</div>` +
      `</td>` + `</tr>`)
      .join("");
    $("tw").hidden = !rows.length;
    $("emp").innerHTML = rows.length ? "" : emptyHtml();
    $("dlx").firstElementChild.textContent = `Excel (${rows.length})`;
    $("dlp").firstElementChild.textContent = `PDF (${rows.length})`;
    stat(rows)
  }
  catch (e) {
    if (my !== seq) return;
    rows = [];
    $("tw").hidden = true;
    $("st").innerHTML = "";
    $("emp").innerHTML = emptyState({kind: "error", title: "Gagal memuat data",
      desc: "Periksa koneksi internet lalu coba lagi.", actionText: "Coba lagi", action: "retry"});
    showToast("Gagal memuat data.", "error")
}
}

async function resetFilter() {
  mode = "b";
  [...$("seg").children].forEach(x => x.classList.toggle("on", x.dataset.m === "b"));
  $("rg").hidden = true;
  $("f").value = $("t").value = "";
  const k = today.slice(0, 7);
  if ([...$("bln").options].some(o => o.value === k)) $("bln").value = k;
  try {
    await counts()
  } catch (e) {}
  load()
}

$("emp").onclick = e => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  b.dataset.act === "reset" ? resetFilter() : load()
};
async function counts() {
  const k = $("bln").value, a = await DB.list(k + "-01", lastDay(k));
  $("nb").textContent = a.length;
  $("nh").textContent = a.filter(r => r.tanggal === today).length
}

async function start() {
  try {
    await DB.getSet()
  } catch (e) {}
  try {
    await months();
    await counts();
    load()
  } catch (e) {
    $("tw").hidden = true;
    $("st").innerHTML = "";
    $("emp").innerHTML = emptyState({kind: "error", title: "Gagal terhubung",
      desc: "Tidak dapat terhubung ke database.", actionText: "Coba lagi", action: "retry"});
    showToast("Gagal terhubung ke database.", "error")
}
}

$("seg").onclick = e => {
  const b = e.target.closest("button");
  if (!b) return;
  mode = b.dataset.m;
  [...$("seg").children].forEach(x => x.classList.toggle("on", x === b));
  $("rg").hidden = mode !== "r";
  load()
};
$("bln").onchange = async() => {
  try {
    await counts()
  } catch (e) {}
  load()
};
$("f").onchange = $("t").onchange = load;
const need = () => rows.length ? true
  : (showToast("Tidak ada data pada rentang ini.", "info"), false);
$("dlx").onclick = async() => {
  if (!need()) return;
  try {
    await unduh(rows, ...range());
    showDone("Excel berhasil diunduh")
  } catch (e) {
    showToast("Gagal membuat berkas Excel.", "error")
}
};
$("dlp").onclick = () => {
  if (!need()) return;
  try {
    unduhPdf(rows, ...range());
    showDone("PDF berhasil diunduh")
  } catch (e) {
    showToast("Gagal membuat berkas PDF.", "error")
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
$("tb").onclick = async e => {
  const b = e.target.closest("button");
  if (!b) return;
  cur = b.dataset.id;
  if (b.classList.contains("ed")) {
    const r = rows.find(x => x.id == cur);
    $("kep").value = r.keperluan;
    $("edTgl").value = r.tanggal;
    $("edTgl").max = today;
    $("edWkt").value = r.waktu;
    show("dEdit");
    $("kep").focus();
    return
  }
  const id = cur, r = rows.find(x => x.id == id);
  const ok = await showConfirmModal({title: "Hapus data tamu?", message: r
    ? `Data kunjungan ${r.nama} akan dihapus permanen.` : "Data akan dihapus permanen.",
    confirmText: "Hapus", isDanger: true});
  if (!ok) return;
  try {
    await DB.del(id);
    await months();
    await counts();
    showToast("Data tamu dihapus.", "success");
    load()
  } catch (e) {
    showToast("Gagal menghapus data.", "error")
}
};
$("edNo").onclick = () => show("dEdit", false);
$("edOk").onclick = async() => {
  const v = $("kep").value.replace(/\s+/g, " ").trim();
  const tgl = $("edTgl").value, wkt = $("edWkt").value;
  const salah = !v ? ["Keperluan tidak boleh kosong.", "kep"]
    : !tgl ? ["Tanggal wajib diisi.", "edTgl"]
    : tgl > today ? ["Tanggal tidak boleh di masa depan.", "edTgl"]
    : !wkt ? ["Waktu wajib diisi.", "edWkt"] : null;
  if (salah) {
    showToast(salah[0], "error");
    $(salah[1]).focus();
    return
  }
  show("dEdit", false);
  try {
    await DB.edit(cur, v, tgl, wkt);
    await months();
    await counts();
    showToast("Perubahan disimpan.", "success");
    load()
  } catch (e) {
    showToast(e && e.code === "PGRST202"
      ? "Database belum diperbarui. Jalankan schema.sql terbaru di Supabase."
      : "Gagal menyimpan perubahan.", "error")
  }
};
const F = [["kj", "KIRI", "jabatan"], ["kn", "KIRI", "nama"], ["kp", "KIRI", "nipp"],
  ["bj", "KANAN", "jabatan"], ["bn", "KANAN", "nama"], ["bp", "KANAN", "nipp"]];
$("bSet").onclick = () => {
  F.forEach(([i, o, k]) => $(i).value = CFG[o][k]);
  $("pb").value = "";
  $("setE").textContent = "";
  show("dSet")
};
$("setNo").onclick = () => show("dSet", false);
$("setOk").onclick = async() => {
  const pb = $("pb").value.trim();
  if (pb && pb.length < 4) return $("setE").textContent = "PIN minimal 4 karakter.";
  F.forEach(([i, o, k]) => CFG[o][k] = $(i).value.trim());
  try {
    await DB.setSet();
    if (pb) await DB.newPin(pb);
    show("dSet", false);
    showToast("Pengaturan tersimpan.", "success")
  } catch (e) {
    $("setE").textContent = "Gagal menyimpan pengaturan.";
    showToast("Gagal menyimpan pengaturan.", "error")
}
};
const url = location.origin + location.pathname.replace(/[^/]*$/, "");
const q = qrcode(0, "M");
q.addData(url);
q.make();
$("qr").innerHTML = q.createImgTag(8, 0);
$("qd").onclick = () => {
  const a = document.createElement("a");
  a.href = $("qr").firstChild.src;
  a.download = "QR_Buku_Tamu.png";
  a.click()
};
gate(start);
