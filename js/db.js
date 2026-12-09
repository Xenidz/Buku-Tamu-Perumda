/*
 * Lapisan data: Supabase (PIN dicek di server), atau localStorage bila config kosong (mode
 * uji)
 */
const sb = CFG.SUPABASE_URL && window.supabase
  ? supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession: false}})
  : null;
const wib = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA",
    {timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
      minute: "2-digit", hourCycle: "h23"})
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return {tanggal: `${p.year}-${p.month}-${p.day}`, waktu: `${p.hour}:${p.minute}`}
};
const LS = "tamu_demo", loc = () => JSON.parse(localStorage[LS] || "[]"),
  saveLoc = a => localStorage[LS] = JSON.stringify(a);
let PIN = sessionStorage.getItem("pin") || "";
const R = async(fn, a = {}) => {
  const {data, error} = await sb.rpc(fn, {p_pin: PIN, ...a});
  if (error) throw error;
  return data
};
const DB = {
  setPin(p) {
    PIN = p;
    sessionStorage.setItem("pin", p)
  },
  async cek() {
    if (sb) {
      try {
        return await R("admin_cek") === true
      } catch (e) {
        return false
      }
    }
    return PIN === (localStorage.tamu_pin || CFG.PIN_DEMO)
  },
  async add(r) {
    if (sb) {
      const {error} = await sb.from("tamu").insert(r);
      if (error) throw error;
      return
    }
    const a = loc();
    a.push({id: Date.now(), ...r, ...wib()});
    saveLoc(a)
  },
  async list(f, t) {
    const a = sb ? await R("admin_list", {p_dari: f, p_sampai: t}) : loc()
      .filter(r => r.tanggal >= f && r.tanggal <= t)
      .sort((x, y) => (x.tanggal + x.waktu).localeCompare(y.tanggal + y.waktu));
    return a.map(r => ({...r, waktu: r.waktu.slice(0, 5)}))
  },
  async months() {
    const m = {};
    if (sb)(await R("admin_bulan")).forEach(x => m[x.bulan] = +x.jumlah);
    else loc().forEach(r => {
      const k = r.tanggal.slice(0, 7);
      m[k] = (m[k] || 0) + 1
    });
    m[wib().tanggal.slice(0, 7)] ??= 0;
    return Object.entries(m).sort().reverse()
  },
  async del(id) {
    if (sb) await R("admin_hapus", {p_id: +id});
    else saveLoc(loc().filter(r => r.id != id))
  },
  /* tgl dan wkt opsional: bila diisi, tanggal dan waktu kunjungan ikut diubah */
  async edit(id, k, tgl, wkt) {
    const waktu = tgl && wkt;
    if (sb) {
      if (waktu) await R("admin_ubah_data", {p_id: +id, p_keperluan: k, p_tanggal: tgl, p_waktu: wkt});
      else await R("admin_ubah", {p_id: +id, p_keperluan: k})
    } else {
      saveLoc(loc().map(r => r.id == id ? {...r, keperluan: k, ...(waktu ? {tanggal: tgl, waktu: wkt} : {})} : r))
    }
  },
  async getSet() {
    const s = (sb ? await R("admin_get_set") : JSON.parse(localStorage.tamu_set || "{}")) || {};
    Object.assign(CFG.KIRI, s.kiri);
    Object.assign(CFG.KANAN, s.kanan)
  },
  async setSet() {
    const d = {kiri: CFG.KIRI, kanan: CFG.KANAN};
    if (sb) await R("admin_set_set", {p_data: d});
    else localStorage.tamu_set = JSON.stringify(d)
  },
  async newPin(n) {
    if (sb) await R("admin_set_pin", {p_baru: n});
    else localStorage.tamu_pin = n;
    DB.setPin(n)
}
};
