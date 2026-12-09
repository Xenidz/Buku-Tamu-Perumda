/* Ekspor: Excel (ExcelJS), PDF (jsPDF), cadangan semua bulan (ZIP) */
const esc = s => String(s)
  .replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const sig = o => [o.label, o.jabatan, o.nama, "NIPP. " + o.nipp];
function jdl(f, t) {
  const full = f.slice(0, 7) === t.slice(0, 7) && f.endsWith("-01") && t === lastDay(f.slice(0, 7));
  return {full, judul: full ? `BULAN ${nmBln(f.slice(0,7))}`
    : `PERIODE ${f.split("-").reverse().join("/")} - ${t.split("-").reverse().join("/")}`,
    nama: `Rekap_Tamu_${full?nmBln(f.slice(0,7)).replace(" ","_"):f+"_sd_"+t}`}
}

const tgl = () => {
  const [y, m, d] = wib().tanggal.split("-");
  return `${CFG.KOTA}, ${+d} ${BLN[+m-1]} ${y}`
};
const simpan = (blob, nama) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4e3)
};
async function xlsxBuf(rows, f, t) {
  const {full, judul} = jdl(f, t), wb = new ExcelJS.Workbook(),
    ws = wb.addWorksheet(full ? `Tamu ${BLN[+f.slice(5,7)-1].slice(0,3)} ${f.slice(0,4)}`
      : "Rekap Tamu");
  ws.columns = [8, 25, 33.5, 23, 10.5, 21.5, 43].map(width => ({width}));
  const T = (r, v) => {
    ws.mergeCells(r, 1, r, 7);
    const c = ws.getCell(r, 1);
    c.value = v;
    c.font = {name: "Arial", size: 16, bold: true};
    c.alignment = {horizontal: "center"}
  };
  T(1, `REKAPITULASI DATA KUNJUNGAN TAMU ${judul}`);
  T(2, CFG.INSTANSI);
  const bd = {style: "thin"}, B = {top: bd, left: bd, bottom: bd, right: bd};
  ws.getRow(4).values = ["No", "Nama", "Instansi", "Hari / Tanggal", "Waktu", "Nomor HP",
    "Keperluan"];
  ws.getRow(4).eachCell(c => {
    c.font = {name: "Arial Narrow", size: 14, bold: true};
    c.fill = {type: "pattern", pattern: "solid", fgColor:{argb: "FF808080"}};
    c.alignment = {horizontal: "center", vertical: "middle"};
    c.border = B
  });
  rows.forEach((r, i) => {
    const x = ws.getRow(5 + i);
    x.values = [i + 1 + ".", r.nama, r.instansi, fTgl(r.tanggal), r.waktu.replace(":", "."), r.hp,
      r.keperluan];
    x.eachCell((c, n) => {
      c.font = {name: "Arial Narrow", size: 12};
      c.border = B;
      c.alignment = {horizontal: n === 1 || n === 5 ? "center" : "left", vertical: "middle"}
    });
    ws.getCell(5 + i, 6).numFmt = "@"
  });
  const r = 5 + rows.length + 2;
  ws.mergeCells(r, 6, r, 7);
  ws.getCell(r, 6).value = tgl();
  [CFG.KIRI, CFG.KANAN].forEach((o, i) => sig(o).forEach((s, j) => {
    const c = ws.getCell(r + 1 +(j > 1 ? j + 3 : j), i ? 6 : 2);
    c.value = s;
    c.font = {name: "Arial", size: 12, bold: j === 2, underline: j === 2 ? "single" : false}
  }));
  return {buf: await wb.xlsx.writeBuffer(), nama: jdl(f, t).nama + ".xlsx"}
}

async function unduh(rows, f, t) {
  const x = await xlsxBuf(rows, f, t);
  simpan(new Blob([x.buf]), x.nama)
}

function unduhPdf(rows, f, t) {
  const {judul, nama} = jdl(f, t), d = new jspdf.jsPDF({orientation: "landscape", format: "a4"}),
    W = d.internal.pageSize.getWidth();
  d.setFont("helvetica", "bold");
  d.setFontSize(13);
  d.text(`REKAPITULASI DATA KUNJUNGAN TAMU ${judul}`, W / 2, 14, {align: "center"});
  d.text(CFG.INSTANSI, W / 2, 20, {align: "center"});
  d.autoTable({startY: 26,
    head:[["No", "Nama", "Instansi", "Hari / Tanggal", "Waktu", "Nomor HP", "Keperluan"]],
    body: rows.map((r, i) => [i + 1 + ".", r.nama, r.instansi, fTgl(r.tanggal),
      r.waktu.replace(":", "."), r.hp, r.keperluan]),
    styles:{fontSize: 9, lineColor: 0, lineWidth: .1, textColor: 0},
      headStyles:{fillColor:[128, 128, 128], textColor: 255, halign: "center"},
      columnStyles:{0:{halign: "center", cellWidth: 12}, 4:{halign: "center"}}});
  let y = d.lastAutoTable.finalY + 10;
  if (y > 160) {
    d.addPage();
    y = 20
  }
  d.setFontSize(10);
  d.setFont("helvetica", "normal");
  d.text(tgl(), W - 90, y);
  [[CFG.KIRI, 20], [CFG.KANAN, W - 90]].forEach(([o, x]) => {
    const s = sig(o);
    d.setFont("helvetica", "normal");
    d.text(s[0], x, y + 6);
    d.text(d.splitTextToSize(s[1], 80), x, y + 11);
    d.setFont("helvetica", "bold");
    d.text(s[2], x, y + 30);
    d.line(x, y + 31, x + d.getTextWidth(s[2]), y + 31);
    d.setFont("helvetica", "normal");
    d.text(s[3], x, y + 35)
  });
  d.save(nama + ".pdf")
}

async function cadang() {
  const z = new JSZip();
  let n = 0;
  for (const [k, c] of await DB.months()) {
    if (!c) continue;
    const x = await xlsxBuf(await DB.list(k + "-01", lastDay(k)), k + "-01", lastDay(k));
    z.file(x.nama, x.buf);
    n++
  }
  if (n) simpan(await z.generateAsync({type: "blob"}), `Backup_Buku_Tamu_${wib().tanggal}.zip`);
  return n
}

