/* Service Buddy AI – Merchant (exact UI from design, live Supabase) */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = n => "₱" + Number(n).toLocaleString("en-PH");
const when = d => d ? new Date(d).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "";

const cfg = window.APP_CONFIG || {};
if (!cfg.SUPABASE_URL) {
  document.body.innerHTML = "<p style='padding:24px'>Missing Supabase configuration. See README.</p>";
  throw new Error("no config");
}
const db = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

let me = null;          // merchants row
let user = null;        // auth user
let categories = [];
let services = [];
let bookings = [];
let currentView = "home";

// ---------- Toast ----------
let tt;
function toast(m) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = m;
  t.classList.remove("ut");
  t.classList.add("show");
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- Auth / Boot ----------
async function boot() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return showAuth();
  user = session.user;
  await enter(user);
}

function showAuth() {
  // Simple auth overlay using the same visual language
  if ($("#auth-overlay")) return;
  const el = document.createElement("div");
  el.id = "auth-overlay";
  el.style.cssText = "position:fixed;inset:0;background:var(--bg);z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;max-width:440px;margin:0 auto";
  el.innerHTML = `
    <div style="width:100%;max-width:360px">
      <h1 style="font-size:2rem;font-weight:800;margin:0 0 4px;letter-spacing:-.03em">Service Buddy AI</h1>
      <p class="mute" style="margin:0 0 24px">Merchant dashboard · Find. Book. Grow.</p>
      <label for="em">Email</label>
      <input id="em" type="email" autocomplete="email" style="width:100%;margin-bottom:12px">
      <label for="pw">Password</label>
      <input id="pw" type="password" autocomplete="current-password" minlength="8" style="width:100%;margin-bottom:12px">
      <label for="bn">Business name (sign up only)</label>
      <input id="bn" autocomplete="organization" style="width:100%;margin-bottom:16px">
      <div style="display:flex;gap:10px;margin-bottom:12px">
        <button id="signin" class="cta" style="flex:1">Log in</button>
        <button id="signup" class="up" style="flex:1;background:transparent;border:2px solid var(--line);color:var(--ink)">Create account</button>
      </div>
      <p id="amsg" class="msg" role="status"></p>
    </div>`;
  document.body.appendChild(el);

  $("#signin").onclick = async () => {
    $("#amsg").textContent = "";
    const { error } = await db.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    if (error) return $("#amsg").textContent = error.message;
    el.remove();
    boot();
  };
  $("#signup").onclick = async () => {
    $("#amsg").textContent = "";
    if (!$("#bn").value.trim()) return $("#amsg").textContent = "Enter your business name to create an account.";
    const { data, error } = await db.auth.signUp({
      email: $("#em").value.trim(),
      password: $("#pw").value,
      options: { data: { business_name: $("#bn").value.trim(), role: "merchant" } }
    });
    if (error) return $("#amsg").textContent = error.message;
    if (data.session) { el.remove(); boot(); }
    else $("#amsg").textContent = "Check your email to confirm your account, then log in.";
  };
}

async function enter(u) {
  const { data, error } = await db.from("merchants").select("*").eq("id", u.id).single();
  if (error || !data) {
    showAuth();
    toast("This account is not a merchant account.");
    return;
  }
  me = data;
  user = u;

  if (me.status !== "approved") {
    return showOnboarding();
  }

  // Approved → show main app
  $("#auth-overlay")?.remove();
  $("#onboard-overlay")?.remove();
  $(".app").style.display = "";

  // Populate header / welcome
  updateWelcome();
  await Promise.all([loadCategories(), loadServices(), loadBookings()]);
  go("home");
}

function updateWelcome() {
  const name = me.business_name || "Merchant";
  const initials = name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "SB";
  const av = $(".hero.wc .av, .hero .av");
  if (av) {
    av.textContent = initials;
    av.dataset.key = "me";
  }
  const h2 = $(".hero.wc h2, .hero h2");
  if (h2) h2.textContent = name + (name.endsWith("!") ? "" : "!");
  const mid = $(".mid");
  if (mid) mid.textContent = "Merchant id : " + (me.merchant_code || "—");
}

// ---------- Onboarding (GCash payment) ----------
function showOnboarding() {
  $(".app").style.display = "none";
  if ($("#onboard-overlay")) return;
  const el = document.createElement("div");
  el.id = "onboard-overlay";
  el.style.cssText = "position:fixed;inset:0;background:var(--bg);z-index:90;overflow:auto;padding:24px 16px;max-width:440px;margin:0 auto";
  el.innerHTML = `
    <h1 style="font-size:1.6rem;font-weight:800;margin:0 0 8px">Finish signing up</h1>
    <div id="onstate"></div>
    <div id="onform">
      <h2 style="font-size:1.1rem;margin:20px 0 10px">1. Choose a package</h2>
      <label class="card pkg" style="display:block;margin-bottom:10px;cursor:pointer">
        <input type="radio" name="pkg" value="basic" checked> <b>Basic · ₱199/month</b>
        <div class="mute">Customer matching, booking management, basic AI chat</div>
      </label>
      <label class="card pkg" style="display:block;margin-bottom:10px;cursor:pointer">
        <input type="radio" name="pkg" value="premium"> <b>Premium · ₱399/month</b>
        <div class="mute">Everything in Basic + AI videos, posters, captions & automated follow-ups</div>
      </label>
      <h2 style="font-size:1.1rem;margin:20px 0 10px">2. Pay with GCash</h2>
      <div class="card" id="gc" style="line-height:1.7"></div>
      <h2 style="font-size:1.1rem;margin:20px 0 10px">3. Send proof of payment</h2>
      <label for="gref">GCash reference number</label>
      <input id="gref" maxlength="30" inputmode="numeric" style="width:100%;margin-bottom:10px">
      <label for="gshot">Screenshot of your payment</label>
      <input id="gshot" type="file" accept="image/png,image/jpeg,image/webp" style="width:100%;margin-bottom:16px">
      <button id="gsend" class="cta" style="width:100%">Submit for review</button>
      <p id="gmsg" class="msg" role="status"></p>
    </div>
    <button id="onlogout" class="up" style="width:100%;margin-top:20px;background:transparent;border:2px solid var(--line);color:var(--ink)">Log out</button>`;
  document.body.appendChild(el);

  loadOnboardingState();
  $("#onlogout").onclick = async () => { await db.auth.signOut(); location.reload(); };
  $("#gsend").onclick = submitPayment;
}

async function loadOnboardingState() {
  const [{ data: st }, { data: pays }] = await Promise.all([
    db.from("app_settings").select("key,value"),
    db.from("payments").select("*").order("created_at", { ascending: false }).limit(1)
  ]);
  const s = Object.fromEntries((st || []).map(r => [r.key, r.value]));
  const last = pays?.[0];
  const waiting = me.status === "pending_review";

  $("#gc").innerHTML = s.gcash_number
    ? `Send the exact package amount to:<br><b>${esc(s.gcash_name || "")}</b><br><b>${esc(s.gcash_number)}</b>`
    : "Payment details are not available yet. Please contact the admin.";

  $("#onform").style.display = waiting ? "none" : "";
  $("#onstate").innerHTML = waiting
    ? `<div class="card"><b>Payment under review</b><p class="mute">Reference ${esc(last?.gcash_ref)} · ${peso(last?.amount || 0)} (${esc(last?.plan)}). The admin will verify your payment and approve your account.</p>
       <button class="cta" id="onrefresh" style="margin-top:12px">Check status</button></div>`
    : me.status === "rejected"
      ? `<div class="card"><b>Payment not approved</b><p class="mute">${esc(last?.reject_reason || "The admin could not verify your payment.")} Please submit again.</p></div>`
      : `<p class="mute">Your account is created. Choose a package and pay to activate it.</p>`;

  if (waiting) $("#onrefresh").onclick = () => enter(user);
}

async function submitPayment() {
  const ref = $("#gref").value.replace(/\s/g, "");
  const f = $("#gshot").files[0];
  const plan = document.querySelector("input[name=pkg]:checked").value;
  if (!/^[0-9A-Za-z]{8,25}$/.test(ref)) return $("#gmsg").textContent = "Enter the reference number from your GCash receipt.";
  if (!f) return $("#gmsg").textContent = "Upload a screenshot of your payment.";
  if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 5 * 1024 * 1024) return $("#gmsg").textContent = "Use a PNG, JPG or WebP image under 5 MB.";
  $("#gsend").disabled = true;
  $("#gmsg").textContent = "Uploading…";
  const path = `${me.id}/${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
  const up = await db.storage.from("payment-proofs").upload(path, f, { contentType: f.type });
  if (up.error) {
    $("#gsend").disabled = false;
    return $("#gmsg").textContent = "Upload failed: " + up.error.message;
  }
  const { error } = await db.rpc("submit_payment", { p_plan: plan, p_ref: ref, p_proof: path });
  $("#gsend").disabled = false;
  if (error) return $("#gmsg").textContent = error.code === "23505" ? "This reference number was already used." : error.message;
  await enter(user);
}

// ---------- Data loaders ----------
async function loadCategories() {
  const { data } = await db.from("categories").select("id,name,icon,color,sort").order("sort");
  categories = data || [];
  renderCats();
}

async function loadServices() {
  const { data, error } = await db.from("services").select("*").order("created_at", { ascending: false });
  if (error) return;
  services = data || [];
  renderServices();
}

async function loadBookings() {
  const { data, error } = await db.from("bookings")
    .select("*, services(name)")
    .order("created_at", { ascending: false });
  if (error) return;
  bookings = data || [];
  renderBookings();
  renderHomeStats();
  updateBadges();
}

// ---------- Render helpers ----------
function renderCats() {
  const el = $("#cats");
  if (!el) return;
  // 4-column pages like the design
  const pages = [];
  for (let i = 0; i < categories.length; i += 8) {
    pages.push(categories.slice(i, i + 8));
  }
  el.innerHTML = pages.map(page => `
    <div class="cp">
      ${page.map(c => `
        <button data-cat="${c.id}" style="background:${esc(c.color || '#ffd3c4')}">
          <span>${esc(c.icon || "🛠️")}</span>${esc(c.name)}
        </button>`).join("")}
    </div>`).join("");

  const dots = $("#cdots");
  if (dots) {
    dots.innerHTML = pages.map((_, i) => `<button ${i === 0 ? 'aria-current="true"' : ""} data-page="${i}"></button>`).join("");
    dots.onclick = e => {
      const b = e.target.closest("[data-page]");
      if (!b) return;
      el.scrollTo({ left: +b.dataset.page * el.clientWidth, behavior: "smooth" });
    };
  }
  el.onscroll = () => {
    const page = Math.round(el.scrollLeft / el.clientWidth);
    $$("#cdots button").forEach((b, i) => b.setAttribute("aria-current", i === page ? "true" : "false"));
  };
}

function statusPill(status) {
  const map = {
    pending: ["Pending", "to"],
    confirmed: ["Confirmed", "ok"],
    declined: ["Declined", "cx"],
    completed: ["Completed", "dn"],
    cancelled: ["Cancelled", "cx"]
  };
  const [label, cls] = map[status] || [status, ""];
  return `<span class="tg ${cls}">${label}</span>`;
}

function renderBookings() {
  // Home recent list
  const list = $("#list");
  if (list) {
    const recent = bookings.slice(0, 5);
    list.innerHTML = recent.length
      ? recent.map(b => bookingCard(b, false)).join("")
      : `<div class="empty">No bookings yet. They appear here when customers book you.</div>`;
  }

  // Full bookings view
  const blist = $("#blist");
  if (blist) {
    blist.innerHTML = bookings.length
      ? bookings.map(b => bookingCard(b, true)).join("")
      : `<div class="empty">No bookings yet.</div>`;
  }

  // Accept / Decline
  $$("[data-st]").forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      const st = btn.dataset.st;
      const { error } = await db.from("bookings").update({ status: st }).eq("id", id);
      if (error) return toast(error.message);
      toast(st === "confirmed" ? "Booking accepted" : "Booking declined");
      loadBookings();
    };
  });
}

function bookingCard(b, showActions) {
  const name = b.customer_name || "Customer";
  const svcName = b.services?.name || "Service";
  const initials = name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const actions = showActions && b.status === "pending"
    ? `<div class="act">
         <button class="pri" data-st="confirmed" data-id="${b.id}">Accept</button>
         <button class="gh" data-st="declined" data-id="${b.id}">Decline</button>
       </div>`
    : "";
  return `
    <article class="pro bk">
      <div class="ph"><div class="av" style="background:var(--or)">${esc(initials)}</div></div>
      <div class="info">
        <b>${esc(name)}</b>
        <div class="rt">${esc(svcName)}</div>
        <small>${b.scheduled_at ? when(b.scheduled_at) : when(b.created_at)}</small>
      </div>
      <div class="rg">
        ${statusPill(b.status)}
        ${b.customer_phone ? `<span class="when">${esc(b.customer_phone)}</span>` : ""}
      </div>
      ${actions}
    </article>`;
}

function renderHomeStats() {
  // Optional: if the design has stats on home we can fill them later
}

function renderServices() {
  const slist = $("#slist");
  if (!slist) return;
  slist.innerHTML = services.length
    ? services.map(s => `
        <article class="pro">
          <div class="avs" style="background:#fde4d4;font-size:26px">🛠️</div>
          <div class="info">
            <b style="font-size:16px">${esc(s.name)}</b>
            <small style="font-size:13px">${peso(s.rate_per_hour)}/hour</small>
          </div>
          <div class="rg" style="width:auto;flex-direction:row;gap:8px">
            <button class="x" data-del="${s.id}" aria-label="Remove ${esc(s.name)}">✕</button>
          </div>
        </article>`).join("")
    : `<div class="empty">No services yet. Add your first one below.</div>`;

  $$("[data-del]").forEach(btn => {
    btn.onclick = async () => {
      if (!confirm("Remove this service?")) return;
      await db.from("services").delete().eq("id", btn.dataset.del);
      toast("Service removed");
      loadServices();
    };
  });
}

function updateBadges() {
  const pending = bookings.filter(b => b.status === "pending").length;
  const nb = $("#nb");
  if (nb) {
    nb.textContent = pending || "";
    nb.style.display = pending ? "grid" : "none";
  }
  const dot = $("#dot");
  if (dot) dot.style.display = pending ? "" : "none";
}

// ---------- Navigation ----------
function go(v) {
  currentView = v;
  ["home", "bk", "sv", "in", "th", "pf", "mk", "rv", "sb", "st", "ca"].forEach(x => {
    const el = $("#v-" + x);
    if (el) el.hidden = x !== v;
  });
  $$("#tabs button, #dnav button").forEach(b => {
    if (b.dataset.v === v || (v === "th" && b.dataset.v === "in")) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  // Close drawer
  drawer(false);
  window.scrollTo(0, 0);

  if (v === "sv") renderServices();
  if (v === "bk") renderBookings();
  if (v === "pf") renderProfile();
  if (v === "sb") renderSubscription();
  if (v === "st") renderSettings();
  if (v === "ca") renderContactAdmin();
  if (v === "mk") renderMarketing();
  if (v === "rv") renderReviews();
}

// Drawer
function drawer(open) {
  const d = $("#drawer");
  const s = $("#scrim");
  if (!d) return;
  d.classList.toggle("open", open);
  s?.classList.toggle("open", open);
  $("#hb")?.setAttribute("aria-expanded", open);
  // FIX: aria-hidden on drawer while a child button has focus = browser blocks it.
  // inert both hides from AT and prevents focus, with no warning.
  if (open) d.removeAttribute("inert"); else { if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur(); d.setAttribute("inert", ""); }
}

// ---------- Profile ----------
function renderProfile() {
  // Header name + merchant code
  const vh = $("#v-pf .vh h2");
  if (vh) vh.textContent = me.business_name || "Merchant";
  const vp = $("#v-pf .vh p");
  if (vp) vp.textContent = "Merchant id : " + (me.merchant_code || "—");

  // Stats
  const start = new Date();
  start.setDate(1); start.setHours(0, 0, 0, 0);
  const month = bookings.filter(b => new Date(b.created_at) >= start);
  const ms = $("#v-pf .ms");
  if (ms) {
    const cells = ms.querySelectorAll("div");
    if (cells[0]) cells[0].querySelector("b").textContent = month.length;
    if (cells[1]) cells[1].querySelector("b").textContent = new Set(month.map(b => (b.customer_name || "").toLowerCase())).size;
  }

  // Plan banner
  const premium = me.plan === "premium";
  const hpn = $("#hpn");
  const hpp = $("#hpp");
  if (hpn) hpn.textContent = premium ? "Premium" : "Basic";
  if (hpp) hpp.textContent = premium ? "₱399/month" : "₱199/month";
}

// ---------- Subscription ----------
function renderSubscription() {
  const premium = me.plan === "premium";
  const nameEl = $("#sbn") || $("#hpn");
  const priceEl = $("#sbp") || $("#hpp");
  if (nameEl) nameEl.textContent = premium ? "Premium" : "Basic";
  if (priceEl) priceEl.textContent = premium ? "₱399/month" : "₱199/month";
  const renew = $("#sbr");
  if (renew) {
    renew.textContent = me.plan_renews_on
      ? "Renews " + new Date(me.plan_renews_on).toLocaleDateString("en-PH", { dateStyle: "long" })
      : "Renewal date not set";
  }
}

// ---------- Settings ----------
function renderSettings() {
  // Dark mode toggle etc. can be wired later; keep local for now
}

// ---------- Contact Admin ----------
function renderContactAdmin() {
  // Simple form already in markup
}

// ---------- AI Marketing (Premium) ----------
function renderMarketing() {
  const locked = me.plan !== "premium";
  const lock = $("#mklock");
  const body = $("#mkbody");
  if (lock) lock.hidden = !locked;
  if (body) body.hidden = locked;
}

// ---------- Reviews ----------
async function renderReviews() {
  const { data } = await db.from("reviews").select("rating, comment, created_at").order("created_at", { ascending: false }).limit(20);
  const el = $("#rvl");
  if (!el) return;
  if (!data?.length) {
    el.innerHTML = `<div class="empty">No reviews yet.</div>`;
    return;
  }
  const avg = (data.reduce((a, r) => a + r.rating, 0) / data.length).toFixed(1);
  const sRate = $("#s-rate");
  const sRevs = $("#s-revs");
  if (sRate) sRate.textContent = avg;
  if (sRevs) sRevs.textContent = data.length + (data.length === 1 ? " review" : " reviews");

  el.innerHTML = data.map(r => `
    <article class="pro" style="display:block">
      <div style="color:#f6a81a;letter-spacing:1px">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
      <p style="margin:6px 0;font-weight:500">${esc(r.comment || "No comment")}</p>
      <small style="color:var(--mute)">${when(r.created_at)}</small>
    </article>`).join("");
}

// ---------- Navigation icons (exact match to design) ----------
const IC = {
  home: '<path d="M4 17l12-11 12 11v11H19v-7h-6v7H4z" fill="currentColor"/>',
  bk: '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="4" y="7" width="24" height="21" rx="4"/><path d="M10 3v6M22 3v6M4 14h24"/></g>',
  sv: '<path d="M20 5a7 7 0 0 0-6 9L4 24l4 4 10-10a7 7 0 0 0 9-6l-5 3-3-1-1-3z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  in: '<path d="M4 6h24v17H14l-6 5v-5H4z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  pf: '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="13" r="4"/><path d="M8 25c3-6 13-6 16 0"/></g>'
};
const TL = [["home","Home"],["bk","Bookings"],["sv","Services"],["in","Inbox"],["pf","Profile"]];
const DL = [
  ["home","🏠 Home"],["bk","📅 Bookings"],["sv","🛠️ Services"],["in","💬 Inbox"],
  ["pf","👤 Profile"],["mk","✨ AI Marketing"],["rv","⭐ Reviews"],["sb","💎 Subscription"],
  ["st","⚙️ Settings"],["ca","📩 Contact Admin"]
];

// ---------- Event wiring ----------
document.addEventListener("DOMContentLoaded", () => {
  // Hide app until authenticated
  if ($(".app")) $(".app").style.display = "none";

  // Build bottom tabs (exact design)
  const tabs = $("#tabs");
  if (tabs) {
    tabs.innerHTML = TL.map(t =>
      `<button data-v="${t[0]}"><svg viewBox="0 0 32 32">${IC[t[0]]}</svg>${t[1]}${t[0]==="in"?'<span class="nb" id="inb" hidden></span>':""}</button>`
    ).join("");
    tabs.onclick = e => {
      const b = e.target.closest("button");
      if (b) go(b.dataset.v);
    };
  }

  // Build drawer nav
  const dnav = $("#dnav");
  if (dnav) {
    dnav.innerHTML = DL.map(t => `<button data-v="${t[0]}">${t[1]}</button>`).join("");
  }

  // Drawer open/close
  $("#hb")?.addEventListener("click", () => drawer(true));
  $("#dx")?.addEventListener("click", () => drawer(false));
  $("#scrim")?.addEventListener("click", () => drawer(false));
  $("#dnav")?.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b?.dataset.v) { drawer(false); go(b.dataset.v); }
  });
  $("#dgo")?.addEventListener("click", () => { drawer(false); go("sb"); });

  // See all bookings
  $("#all")?.addEventListener("click", () => go("bk"));

  // Add service - toggle the form. THIS WAS MISSING: #addbtn had no listener,
  // so #addp stayed hidden and Save could never be reached.
  $("#addbtn")?.addEventListener("click", () => {
    const p = $("#addp");
    if (!p) return;
    const willOpen = p.hidden;
    p.hidden = !willOpen;
    $("#addbtn")?.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) {
      // Fill category dropdown from loaded categories
      const sc = $("#sc");
      if (sc && categories.length) {
        sc.innerHTML = '<option value="">Select category (optional)</option>' +
          categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
      }
      // Fill suggestion chips
      const sugg = $("#sugg");
      if (sugg && categories.length) {
        sugg.innerHTML = categories.slice(0, 8).map(c =>
          `<button type="button" data-sugg="${esc(c.name)}">${esc(c.name)}</button>`).join("");
        sugg.querySelectorAll("[data-sugg]").forEach(b => {
          b.onclick = () => { const sn = $("#sn"); if (sn) sn.value = b.dataset.sugg; sn?.focus(); };
        });
      }
      $("#sn")?.focus();
      p.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  // Add service
  $("#ssave")?.addEventListener("click", async () => {
    const name = ($("#sn")?.value || "").trim();
    const rate = parseFloat($("#sr")?.value);
    if (!name || !(rate >= 0)) return toast("Enter a service name and hourly rate");
    const cat = $("#sc")?.value || null;
    const { error } = await db.from("services").insert({
      merchant_id: me.id,
      name,
      rate_per_hour: rate,
      category_id: cat
    });
    if (error) return toast(error.message);
    if ($("#sn")) $("#sn").value = "";
    if ($("#sr")) $("#sr").value = "";
    toast("Service saved");
    const p2 = $("#addp"); if (p2) p2.hidden = true;
    $("#addbtn")?.setAttribute("aria-expanded", "false");
    loadServices();
  });

  // Save profile
  $("#savep")?.addEventListener("click", async () => {
    const { error } = await db.from("merchants").update({
      business_name: ($("#pn")?.value || "").trim(),
      service_area: ($("#pa")?.value || "").trim(),
      language: $("#pl")?.value || "en"
    }).eq("id", me.id);
    if (error) return toast(error.message);
    me.business_name = ($("#pn")?.value || "").trim();
    me.service_area = ($("#pa")?.value || "").trim();
    me.language = $("#pl")?.value || "en";
    updateWelcome();
    toast("Settings saved");
  });

  // Contact admin
  $("#cas")?.addEventListener("click", async () => {
    const body = ($("#cam")?.value || "").trim();
    if (!body) return toast("Write a message first");
    const { error } = await db.from("admin_messages").insert({
      merchant_id: me.id,
      plan: me.plan,
      body
    });
    if (error) return toast(error.message);
    if ($("#cam")) $("#cam").value = "";
    toast("Message sent to admin");
  });

  // Logout (handles both #logout and design buttons that say "Log out")
  document.addEventListener("click", async e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.id === "logout" || (btn.textContent || "").trim() === "Log out") {
      e.preventDefault();
      await db.auth.signOut();
      location.reload();
    }
    // Manage Plan button on profile
    if (btn.dataset.v === "sb") {
      go("sb");
    }
  });

  // Search toggle
  $("#sbtn")?.addEventListener("click", () => {
    const sb = $("#sb");
    if (sb) sb.classList.toggle("on");
  });

  // Bell → Inbox
  $("#bell")?.addEventListener("click", () => go("in"));

  boot();
});

// Auth state change
db.auth.onAuthStateChange((_e, session) => {
  if (!session) {
    me = null;
    user = null;
    showAuth();
  }
});
