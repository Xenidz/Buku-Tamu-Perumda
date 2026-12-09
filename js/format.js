/* Format tanggal Indonesia */
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September",
    "Oktober", "November", "Desember"];
const fTgl = t => {
  const [y, m, d] = t.split("-");
  return `${HARI[new Date(y,m-1,d).getDay()]}, ${d}/${m}/${y.slice(2)}`
};
const lastDay = k => {
  const [y, m] = k.split("-");
  return `${k}-${String(new Date(y,m,0).getDate()).padStart(2,"0")}`
};
const nmBln = k => `${BLN[+k.slice(5)-1].toUpperCase()} ${k.slice(0,4)}`;
