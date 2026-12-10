/* LIMIT — Layanan Informasi Mata Kuliah Terkini */
const API = { rooms: "api/ruangan.php", auth: "api/auth.php", schedules: "api/jadwal.php" };
const DOMAIN = /@([a-z0-9-]+\.)*politala\.ac\.id$/i;
const FLOOR = 3, PER_PAGE = 8;
let rooms = [], bookings = [], me = null, mode = "login", table = null, toastTimer;

/* ---------- Utilitas ---------- */
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
const fmtDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const currentRoom = () => rooms.find((r) => "#room=" + r.code === location.hash);

async function api(url, body) {
  const res = await fetch(url, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : {});
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    // Sesi habis: kembali ke halaman masuk
    if (res.status === 401 && me) { me = null; view(); }
    throw new Error(json.message || "Server tidak merespons dengan benar.");
  }
  return json.data;
}

function toast(message, type = "success") {
  const el = $("toast");
  el.className = `alert alert-${type} position-fixed bottom-0 start-50 translate-middle-x shadow`;
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("d-none"), 4000);
}

/* ---------- Tabel: cari, urutkan, halaman ---------- */
function makeTable(el, showRoom) {
  const cols = [
    ...(showRoom ? [["room", "Ruangan"]] : []),
    ["cls", "Kelas"], ["when", "Waktu"], ["byName", "Pemesan"]
  ];
  const s = { q: "", key: "when", dir: 1, page: 1 };
  el.innerHTML = `<input type="search" class="form-control mb-3" placeholder="Cari kelas, pemesan, atau tanggal" aria-label="Cari jadwal"><div></div>`;
  const [input, out] = el.children;

  function draw() {
    const rows = bookings
      .filter((b) => showRoom || b.code === currentRoom()?.code)
      .filter((b) => `${b.room} ${b.cls} ${b.byName} ${fmtDate(b.date)}`.toLowerCase().includes(s.q))
      .sort((a, b) => s.dir * a[s.key].localeCompare(b[s.key]));
    const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    s.page = Math.min(s.page, pages);
    const cell = {
      room: (b) => esc(b.room),
      cls: (b) => esc(b.cls),
      when: (b) => `${fmtDate(b.date)}<div class="small text-secondary">${b.start}–${b.end}</div>`,
      byName: (b) => esc(b.byName) + (b.role === "dosen" ? ' <span class="badge text-bg-info">Dosen</span>' : "")
    };
    const head = cols.map(([k, label]) =>
      `<th aria-sort="${s.key !== k ? "none" : s.dir > 0 ? "ascending" : "descending"}"><button data-sort="${k}">${label} ${s.key !== k ? "↕" : s.dir > 0 ? "↑" : "↓"}</button></th>`).join("");
    const body = rows.slice((s.page - 1) * PER_PAGE, s.page * PER_PAGE).map((b) =>
      `<tr>${cols.map(([k]) => `<td>${cell[k](b)}</td>`).join("")}<td class="text-end">${b.canCancel ? `<button class="btn btn-sm btn-outline-danger" data-cancel="${b.id}">Batalkan</button>` : ""}</td></tr>`).join("");
    out.innerHTML = `<div class="table-responsive"><table class="table table-hover align-middle"><thead class="table-light"><tr>${head}<th><span class="visually-hidden">Aksi</span></th></tr></thead>
      <tbody>${body || `<tr><td colspan="${cols.length + 1}" class="text-center text-secondary py-4">${s.q ? "Tidak ada jadwal yang cocok." : "Belum ada jadwal."}</td></tr>`}</tbody></table></div>
      <div class="d-flex justify-content-between align-items-center small"><span>${rows.length} jadwal, halaman ${s.page} dari ${pages}</span>
      <div class="btn-group"><button class="btn btn-sm btn-outline-secondary" data-page="-1" ${s.page === 1 ? "disabled" : ""}>Sebelumnya</button><button class="btn btn-sm btn-outline-secondary" data-page="1" ${s.page === pages ? "disabled" : ""}>Berikutnya</button></div></div>`;
  }

  input.oninput = () => { s.q = input.value.trim().toLowerCase(); s.page = 1; draw(); };
  out.onclick = (e) => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.cancel) return cancelBooking(d.cancel);
    if (d.sort) { s.dir = s.key === d.sort ? -s.dir : 1; s.key = d.sort; }
    if (d.page) s.page += Number(d.page);
    draw();
  };
  return { draw };
}

/* ---------- Halaman ---------- */
const brand = `<span class="navbar-brand d-flex align-items-center gap-2 fw-bold"><img src="LIMIT.svg" class="logo bg-white rounded p-1" alt="">LIMIT</span>`;
const navbar = () => `<nav class="navbar bg-navy" data-bs-theme="dark"><div class="container">${brand}
  ${me ? `<div class="d-flex align-items-center gap-3 text-white"><span class="d-none d-sm-inline">${esc(me.name)} (${me.role === "dosen" ? "Dosen" : "Mahasiswa"})</span><button class="btn btn-sm btn-outline-light" onclick="logout()">Keluar</button></div>` : ""}</div></nav>`;
const card = (inner) => `<section class="card mb-4"><div class="card-body">${inner}</div></section>`;
const input = (id, label, attrs) => `<div class="mb-3"><label class="form-label" for="${id}">${label}</label><input class="form-control" id="${id}" ${attrs} required></div>`;

function authPage() {
  const signup = mode === "signup", room = currentRoom();
  const tab = (m, label) => `<li class="nav-item"><button type="button" class="nav-link ${mode === m ? "active" : ""}" onclick="mode='${m}';authPage()">${label}</button></li>`;
  $("app").innerHTML = navbar() + `<main class="container py-4" style="max-width:480px">
    <h1 class="h3">Layanan informasi mata kuliah terkini</h1><p class="text-secondary">Cek ruangan GTI yang kosong untuk kelas atau kerja kelompok.</p>
    ${card(`<ul class="nav nav-pills nav-fill mb-3">${tab("login", "Masuk")}${tab("signup", "Daftar")}</ul>
    <form onsubmit="submitAuth(event)">
      ${signup ? input("name", "Nama lengkap", 'maxlength="100" autocomplete="name"') : ""}
      ${input("email", "Email Politala", 'type="email" autocomplete="email" placeholder="nama@politala.ac.id"')}
      ${input("password", "Kata sandi", `type="password" minlength="6" autocomplete="${signup ? "new" : "current"}-password"`)}
      <p id="err" class="text-danger small" role="alert"></p>
      <button class="btn btn-primary w-100">${signup ? "Buat akun" : "Masuk"}</button>
    </form>${room ? `<div class="alert alert-info mt-3 mb-0">Setelah masuk, formulir ${esc(room.name)} langsung terbuka.</div>` : ""}`)}</main>`;
}

function homePage() {
  $("app").innerHTML = navbar() + `<main class="container py-4">
    <div class="row g-3 mb-4" id="stats"></div>
    <div class="d-flex justify-content-between align-items-center mb-3"><h1 class="h4 m-0">Daftar ruangan</h1><button class="btn btn-outline-primary" onclick="showQR()">Lihat QR Code</button></div>
    <div class="row g-3 mb-4" id="rooms"></div>
    ${card('<h2 class="h5">Jadwal penggunaan</h2><div id="table"></div>')}</main>`;
  table = makeTable($("table"), true);
}

function roomPage(r) {
  const start = Math.min(Math.ceil(nowMin() / 30) * 30, 22 * 60);
  $("app").innerHTML = navbar() + `<main class="container narrow py-4"><a href="#" class="d-inline-block mb-3">Kembali ke semua ruangan</a>
    ${card(`<div class="d-flex justify-content-between gap-2"><h1 class="h4">${esc(r.name)}</h1><span id="badge"></span></div>
    <p class="text-secondary">Lantai ${FLOOR}. <span id="detail"></span></p>
    <form onsubmit="addBooking(event)">
      ${input("date", "Tanggal", `type="date" min="${today()}" value="${today()}"`)}
      ${input("cls", "Kelas yang memakai", 'maxlength="50" placeholder="Contoh: 3B TRKJ"')}
      <div class="row"><div class="col-sm-6">${input("start", "Jam mulai", `type="time" value="${hm(start)}"`)}</div>
      <div class="col-sm-6">${input("end", "Jam selesai", `type="time" value="${hm(Math.min(start + 90, 1439))}"`)}</div></div>
      <p id="err" class="text-danger small" role="alert"></p>
      <button class="btn btn-primary">Simpan penggunaan</button>
      <button type="button" class="btn btn-outline-secondary" onclick="showQR('${esc(r.code)}')">QR Code</button>
    </form>`)}
    ${card('<h2 class="h5">Jadwal ruangan ini</h2><p class="small text-secondary">Mahasiswa hanya bisa membatalkan jadwalnya sendiri. Dosen bisa membatalkan semua jadwal.</p><div id="table"></div>')}</main>`;
  table = makeTable($("table"), false);
}

function roomState(code) {
  const now = hm(nowMin());
  const list = bookings.filter((b) => b.code === code && b.date === today());
  const active = list.find((b) => b.start <= now && now < b.end);
  if (active) return { color: "danger", label: "Digunakan", detail: `${active.cls}, ${active.start}–${active.end}` };
  const next = list.filter((b) => b.start > now).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) return { color: "warning", label: "Terjadwal", detail: `Berikutnya ${next.cls}, ${next.start}–${next.end}` };
  return { color: "success", label: "Kosong", detail: "Tidak ada penggunaan saat ini" };
}
const badge = (s) => `<span class="badge text-bg-${s.color}">${s.label}</span>`;

function render() {
  const r = currentRoom();
  if (r) {
    const s = roomState(r.code);
    $("badge").innerHTML = badge(s);
    $("detail").textContent = s.detail;
  } else {
    const states = rooms.map((x) => roomState(x.code));
    const used = states.filter((s) => s.label === "Digunakan").length;
    $("stats").innerHTML = [["Total ruangan", rooms.length], ["Sedang digunakan", used], ["Kosong sekarang", rooms.length - used]]
      .map(([l, v]) => `<div class="col-4"><div class="card h-100"><div class="card-body"><div class="small text-secondary">${l}</div><div class="fs-3 fw-bold">${v}</div></div></div></div>`).join("");
    $("rooms").innerHTML = rooms.map((x, i) =>
      `<div class="col-sm-6 col-lg-3"><a class="card room h-100 text-decoration-none" href="#room=${esc(x.code)}"><div class="card-body">${badge(states[i])}<h2 class="h6 mt-2">${esc(x.name)}</h2><div class="small text-secondary">${esc(states[i].detail)}</div></div></a></div>`).join("");
  }
  table.draw();
}

/* ---------- Aksi ---------- */
async function refresh() {
  if (!me) return;
  try {
    const data = await api(API.schedules);
    bookings = data.map((b) => {
      const code = String(b.kode), start = b.jam_mulai.slice(0, 5);
      return {
        id: String(b.id), code, start, end: b.jam_selesai.slice(0, 5), date: b.tanggal,
        when: `${b.tanggal} ${start}`, cls: b.nama_kelas, byName: b.pembuat_nama || "",
        role: b.pembuat_role, canCancel: b.bisa_batal,
        room: rooms.find((r) => r.code === code)?.name || code
      };
    });
    if (me) render();
  } catch (error) {
    toast("Jadwal gagal dimuat: " + error.message, "danger");
  }
}

async function submitAuth(e) {
  e.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  if (!DOMAIN.test(email)) return ($("err").textContent = "Gunakan email Politala (...@politala.ac.id).");
  try {
    me = await api(API.auth, {
      action: mode === "signup" ? "register" : "login",
      name: $("name")?.value.trim(), email, password: $("password").value
    });
    view();
  } catch (error) {
    $("err").textContent = error.message;
  }
}

async function logout() {
  try {
    await api(API.auth, { action: "logout" });
    me = null; bookings = [];
    view();
  } catch (error) { toast(error.message, "danger"); }
}

async function addBooking(e) {
  e.preventDefault();
  const button = e.submitter;
  const [date, cls, start, end] = ["date", "cls", "start", "end"].map((id) => $(id).value.trim());
  const error = !cls ? "Isi nama kelas." : end <= start ? "Jam selesai harus setelah jam mulai." : "";
  $("err").textContent = error;
  if (error) return;
  button.disabled = true; // cegah klik ganda
  try {
    await api(API.schedules, { ruangan_id: currentRoom().id, nama_kelas: cls, tanggal: date, jam_mulai: start, jam_selesai: end });
    $("cls").value = "";
    toast("Jadwal berhasil disimpan.");
    await refresh();
  } catch (err) {
    if ($("err")) $("err").textContent = err.message;
  } finally {
    button.disabled = false;
  }
}

async function cancelBooking(id) {
  const b = bookings.find((x) => x.id === id);
  if (!b || !confirm(`Batalkan penggunaan ${b.cls} (${b.start}–${b.end})?`)) return;
  try {
    await api(API.schedules, { action: "cancel", id });
    toast("Jadwal berhasil dibatalkan.");
    await refresh();
  } catch (error) { toast(error.message, "danger"); }
}

/* ---------- QR ---------- */
function showQR(code) {
  const list = code ? rooms.filter((r) => r.code === code) : rooms;
  $("qrBody").innerHTML = list.map((r) => `<div class="col-6 text-center qr"><div></div><b>${esc(r.name)}</b></div>`).join("")
    + `<p class="small text-secondary">Cetak setelah website di-hosting agar bisa dibuka dari ponsel mana pun.</p>`;
  document.querySelectorAll(".qr > div").forEach((el, i) => window.QRCode &&
    new QRCode(el, { text: location.href.split("#")[0] + "#room=" + list[i].code, width: 180, height: 180 }));
  bootstrap.Modal.getOrCreateInstance($("qrModal")).show();
}

function printQR() {
  const items = [...document.querySelectorAll(".qr")].map((box) => {
    const src = box.querySelector("canvas")?.toDataURL();
    return src ? `<div style="display:inline-block;width:260px;margin:14px;break-inside:avoid"><h3>${box.querySelector("b").innerHTML}</h3><img src="${src}" width="220"><p>Scan untuk mengisi penggunaan ruangan</p></div>` : "";
  }).join("");
  const w = items && window.open("", "_blank");
  if (!w) return toast("QR tidak bisa dicetak. Cek koneksi internet dan izin pop-up.", "danger");
  w.document.write(`<title>QR LIMIT</title><body style="font-family:Arial;text-align:center">${items}</body>`);
  w.document.close();
  w.onload = () => w.print();
  if (w.document.readyState === "complete") { w.onload = null; w.print(); }
}

/* ---------- Router & mulai ---------- */
function view() {
  bootstrap.Modal.getInstance($("qrModal"))?.hide();
  if (!me) return authPage();
  const r = currentRoom();
  r ? roomPage(r) : homePage();
  render();
  refresh();
  window.scrollTo(0, 0);
}

async function init() {
  try {
    rooms = (await api(API.rooms)).map((r) => ({ id: Number(r.id), code: String(r.kode), name: r.nama_ruangan }));
  } catch (error) {
    $("app").innerHTML = `<main class="container narrow py-5"><div class="alert alert-danger">Gagal memuat ruangan: ${esc(error.message)}</div><button class="btn btn-primary" onclick="location.reload()">Coba lagi</button></main>`;
    return;
  }
  me = await api(API.auth + "?action=me").catch(() => null);
  addEventListener("hashchange", view);
  setInterval(refresh, 30000);
  view();
}
init();
