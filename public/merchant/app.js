/* Service Buddy AI – Merchant - FULL FIXED - Real Loading + Avatar */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = n => "₱" + Number(n).toLocaleString("en-PH");
const when = d => d ? new Date(d).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "";

const cfg = window.APP_CONFIG || {};
if (!cfg.SUPABASE_URL) {
  document.body.innerHTML = "<p style='padding:24px'>Missing Supabase configuration.</p>";
  throw new Error("no config");
}
const db = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

let me = null;
let user = null;
let categories = [];
let services = [];
let bookings = [];
let currentView = "home";
let isSubmittingPayment = false;

let tt;
function toast(m) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = m;
  t.classList.remove("ut");
  t.classList.add("show");
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove("show"), 2500);
}

async function boot() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return showAuth();
  user = session.user;
  await enter(user);
}

function showAuth() {
  if ($("#auth-overlay")) return;
  const el = document.createElement("div");
  el.id = "auth-overlay";
  el.style.cssText = "position:fixed;inset:0;background:var(--bg);z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;max-width:440px;margin:0 auto";
  el.innerHTML = `
    <div style="width:100%;max-width:360px">
      <h1 style="font-size:2rem;font-weight:800;margin:0 0 4px">Service Buddy AI</h1>
      <p class="mute" style="margin:0 0 24px">Merchant dashboard</p>
      <input id="em" type="email" placeholder="Email" style="width:100%;margin-bottom:12px;padding:12px;border-radius:12px;border:2px solid var(--line)">
      <input id="pw" type="password" placeholder="Password" style="width:100%;margin-bottom:12px;padding:12px;border-radius:12px;border:2px solid var(--line)">
      <input id="bn" placeholder="Business name (sign up only)" style="width:100%;margin-bottom:16px;padding:12px;border-radius:12px;border:2px solid var(--line)">
      <div style="display:flex;gap:10px">
        <button id="signin" class="cta" style="flex:1">Log in</button>
        <button id="signup" class="up" style="flex:1;background:transparent;border:2px solid var(--line)">Sign up</button>
      </div>
      <p id="amsg" style="color:red;font-size:14px"></p>
    </div>`;
  document.body.appendChild(el);
  $("#signin").onclick = async () => {
    const { error } = await db.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    if (error) return $("#amsg").textContent = error.message;
    el.remove(); boot();
  };
  $("#signup").onclick = async () => {
    if (!$("#bn").value.trim()) return $("#amsg").textContent = "Enter business name";
    const { data, error } = await db.auth.signUp({ email: $("#em").value.trim(), password: $("#pw").value, options: { data: { business_name: $("#bn").value.trim(), role: "merchant" } } });
    if (error) return $("#amsg").textContent = error.message;
    if (data.session) { el.remove(); boot(); } else $("#amsg").textContent = "Check email to confirm, then log in.";
  };
}

async function enter(u) {
  const { data, error } = await db.from("merchants").select("*").eq("id", u.id).single();
  if (error || !data) { showAuth(); toast("Not a merchant account"); return; }
  me = data; user = u;
  if (me.status !== "approved") return showOnboarding();
  $("#auth-overlay")?.remove(); $("#onboard-overlay")?.remove();
  $(".app").style.display = "";
  updateWelcome();
  await Promise.all([loadCategories(), loadServices(), loadBookings()]);
  go("home");
}

function updateWelcome() {
  const name = me.business_name || "Merchant";
  const initials = name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "SB";
  const avs = $$(".hero.wc .av, #v-pf .av, .av");
  avs.forEach(av => {
    if (me.photo_url) {
      av.innerHTML = `<img src="${me.photo_url}?t=${Date.now()}" style="width:100%;height:100%;object-fit:cover;border-radius:18px">`;
    } else {
      av.textContent = initials;
    }
    av.style.cursor = 'pointer';
    av.title = 'Click to change photo';
    av.onclick = uploadMerchantAvatar;
  });
  const h2 = $(".hero.wc h2, .hero h2");
  if (h2) h2.textContent = name + (name.endsWith("!") ? "" : "!");
  const mid = $(".mid");
  if (mid) mid.textContent = "Merchant id : " + (me.merchant_code || "—");
}

async function uploadMerchantAvatar() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'image/*';
  input.onchange = async () => {
    const file = input.files[0]; if (!file) return;
    if (file.size > 5*1024*1024) return toast("Image must be under 5MB");
    const path = `${me.id}/avatar.jpg`;
    const avEls = $$(".hero.wc .av, #v-pf .av");
    avEls.forEach(a => a.style.opacity = '0.5');
    const { error: upErr } = await db.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
    avEls.forEach(a => a.style.opacity = '1');
    if (upErr) return toast('Upload failed: ' + upErr.message);
    const { data } = db.storage.from('avatars').getPublicUrl(path);
    const url = data.publicUrl;
    const { error } = await db.from('merchants').update({ photo_url: url }).eq('id', me.id);
    if (error) return toast(error.message);
    me.photo_url = url;
    updateWelcome();
    toast('✓ Profile photo updated!');
  };
  input.click();
}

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
      <label class="card pkg" style="display:block;margin-bottom:10px;cursor:pointer;padding:14px;background:var(--card);border-radius:12px;border:2px solid var(--line)">
        <input type="radio" name="pkg" value="basic" checked> <b>Basic · ₱199/month</b>
      </label>
      <label class="card pkg" style="display:block;margin-bottom:10px;cursor:pointer;padding:14px;background:var(--card);border-radius:12px;border:2px solid var(--line)">
        <input type="radio" name="pkg" value="premium"> <b>Premium · ₱399/month</b>
      </label>
      <h2 style="font-size:1.1rem;margin:20px 0 10px">2. Pay with GCash</h2>
      <div class="card" id="gc" style="line-height:1.7;padding:14px;background:var(--card);border-radius:12px"></div>
      <h2 style="font-size:1.1rem;margin:20px 0 10px">3. Send proof</h2>
      <input id="gref" placeholder="GCash reference number" maxlength="30" style="width:100%;margin-bottom:10px;padding:12px;border-radius:12px;border:2px solid var(--line)">
      <input id="gshot" type="file" accept="image/png,image/jpeg,image/webp" style="width:100%;margin-bottom:12px">
      <div class="progress" id="progressWrap" style="height:6px;background:#e5e7eb;border-radius:10px;overflow:hidden;margin:10px 0;display:none"><div class="progress-bar" id="progressBar" style="height:100%;width:0%;background:linear-gradient(90deg,#0f1a4f,#f26d1d);transition:width .3s"></div></div>
      <button id="gsend" class="cta btn" style="width:100%;position:relative">Submit for review</button>
      <p id="gmsg" style="margin-top:10px;font-size:14px"></p>
    </div>
    <button id="onlogout" class="up" style="width:100%;margin-top:20px;background:transparent;border:2px solid var(--line);padding:12px;border-radius:12px">Log out</button>`;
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
  $("#gc").innerHTML = s.gcash_number ? `Send exact amount to:<br><b>${esc(s.gcash_name || "")}</b><br><b>${esc(s.gcash_number)}</b>` : "Contact admin for payment details.";
  $("#onform").style.display = waiting ? "none" : "";
  $("#onstate").innerHTML = waiting ? `<div class="card" style="padding:14px;background:var(--card);border-radius:12px"><b>Payment under review</b><p>Ref ${esc(last?.gcash_ref)} · ${peso(last?.amount || 0)}</p><button class="cta" id="onrefresh" style="margin-top:12px">Check status</button></div>` : me.status === "rejected" ? `<div class="card" style="padding:14px"><b>Payment not approved</b><p>${esc(last?.reject_reason || "Could not verify.")}</p></div>` : `<p>Choose package and pay to activate.</p>`;
  if (waiting) $("#onrefresh").onclick = () => enter(user);
}

async function submitPayment() {
  if (isSubmittingPayment) return;
  const refEl = $("#gref"); const fileEl = $("#gshot"); const btn = $("#gsend"); const msg = $("#gmsg");
  const barWrap = $("#progressWrap"); const bar = $("#progressBar");
  const ref = refEl.value.replace(/\s/g, "");
  const f = fileEl.files[0];
  const plan = document.querySelector("input[name=pkg]:checked")?.value || "basic";
  if (!/^[0-9A-Za-z]{8,25}$/.test(ref)) { msg.textContent = "Enter GCash reference number."; return; }
  if (!f) { msg.textContent = "Upload screenshot."; return; }
  isSubmittingPayment = true;
  btn.disabled = true; btn.classList.add('loading');
  barWrap.style.display = 'block'; bar.style.width = '0%'; msg.textContent = "";
  let fakeProgress = 0;
  const timer = setInterval(() => {
    fakeProgress = Math.min(fakeProgress + Math.random() * 14 + 4, 88);
    bar.style.width = fakeProgress + '%';
    btn.textContent = `Uploading... ${Math.round(fakeProgress)}%`;
  }, 350);
  try {
    const path = `${me.id}/${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
    const up = await db.storage.from("payment-proofs").upload(path, f, { contentType: f.type });
    if (up.error) throw up.error;
    clearInterval(timer); bar.style.width = '100%'; btn.textContent = 'Submitting...';
    const { error } = await db.rpc("submit_payment", { p_plan: plan, p_ref: ref, p_proof: path });
    if (error) throw error;
    btn.textContent = '✓ Submitted!'; toast("Payment submitted!"); setTimeout(() => enter(user), 800);
  } catch (e) {
    clearInterval(timer); barWrap.style.display = 'none'; bar.style.width = '0%';
    btn.classList.remove('loading'); btn.disabled = false; isSubmittingPayment = false;
    btn.textContent = 'Submit for review';
    if (e.message?.includes('cannot be submitted')) {
      msg.textContent = "Already submitted. Waiting for admin.";
      $("#onform").style.display = "none";
      $("#onstate").innerHTML = `<div class="card"><b>Under review</b><button class="cta" id="onrefresh2" style="margin-top:12px">Check status</button></div>`;
      $("#onrefresh2")?.addEventListener('click', () => enter(user));
    } else if (e.code === "23505") msg.textContent = "Reference already used.";
    else msg.textContent = e.message;
  }
}

async function loadCategories() {
  const { data } = await db.from("categories").select("id,name,icon,color,sort").order("sort");
  categories = data || []; renderCats();
}
async function loadServices() {
  const { data, error } = await db.from("services").select("*").order("created_at", { ascending: false });
  if (error) { toast(error.message); return; }
  services = data || []; renderServices();
}
async function loadBookings() {
  const { data, error } = await db.from("bookings").select("*, services(name)").order("created_at", { ascending: false });
  if (error) return; bookings = data || []; renderBookings(); updateBadges();
}
function renderCats() {
  const el = $("#cats"); if (!el) return;
  const pages = []; for (let i = 0; i < categories.length; i += 8) pages.push(categories.slice(i, i + 8));
  el.innerHTML = pages.map(page => `<div class="cp">${page.map(c => `<button data-cat="${c.id}" style="background:${esc(c.color || '#ffd3c4')}"><span>${esc(c.icon || "🛠")}</span>${esc(c.name)}</button>`).join("")}</div>`).join("");
  const dots = $("#cdots"); if (dots) {
    dots.innerHTML = pages.map((_, i) => `<button ${i === 0 ? 'aria-current="true"' : ""} data-page="${i}"></button>`).join("");
    dots.onclick = e => { const b = e.target.closest("[data-page]"); if (!b) return; el.scrollTo({ left: +b.dataset.page * el.clientWidth, behavior: "smooth" }); };
  }
  el.onscroll = () => { const page = Math.round(el.scrollLeft / el.clientWidth); $$("#cdots button").forEach((b, i) => b.setAttribute("aria-current", i === page ? "true" : "false")); };
}
function statusPill(status) {
  const map = { pending: ["Pending", "to"], confirmed: ["Confirmed", "ok"], declined: ["Declined", "cx"], completed: ["Completed", "dn"], cancelled: ["Cancelled", "cx"] };
  const [label, cls] = map[status] || [status, ""]; return `<span class="tg ${cls}">${label}</span>`;
}
function renderBookings() {
  const list = $("#list");
  if (list) { const recent = bookings.slice(0, 5); list.innerHTML = recent.length ? recent.map(b => bookingCard(b, false)).join("") : `<div class="empty">No bookings yet.</div>`; }
  const blist = $("#blist");
  if (blist) { blist.innerHTML = bookings.length ? bookings.map(b => bookingCard(b, true)).join("") : `<div class="empty">No bookings yet.</div>`; }
  $$("[data-st]").forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id; const st = btn.dataset.st; btn.disabled = true;
      const { error } = await db.from("bookings").update({ status: st }).eq("id", id);
      btn.disabled = false; if (error) return toast(error.message);
      toast(st === "confirmed" ? "Accepted" : "Declined"); loadBookings();
    };
  });
}
function bookingCard(b, showActions) {
  const name = b.customer_name || "Customer"; const svcName = b.services?.name || "Service";
  const initials = name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const actions = showActions && b.status === "pending" ? `<div class="act"><button class="pri" data-st="confirmed" data-id="${b.id}">Accept</button><button class="gh" data-st="declined" data-id="${b.id}">Decline</button></div>` : "";
  return `<article class="pro bk"><div class="ph"><div class="av" style="background:var(--or)">${esc(initials)}</div></div><div class="info"><b>${esc(name)}</b><div class="rt">${esc(svcName)}</div><small>${b.scheduled_at ? when(b.scheduled_at) : when(b.created_at)}</small></div><div class="rg">${statusPill(b.status)}</div>${actions}</article>`;
}
function renderServices() {
  const slist = $("#slist"); if (!slist) return;
  slist.innerHTML = services.length ? services.map(s => `<article class="pro"><div class="avs" style="background:#fde4d4">🛠</div><div class="info"><b>${esc(s.name)}</b><small>${peso(s.rate_per_hour)}/hour</small></div><div class="rg" style="width:auto"><button class="x" data-del="${s.id}">✕</button></div></article>`).join("") : `<div class="empty">No services yet.</div>`;
  $$("[data-del]").forEach(btn => {
    btn.onclick = async () => {
      if (!confirm("Remove?")) return;
      const { error } = await db.from("services").delete().eq("id", btn.dataset.del);
      if (error) return toast(error.message); toast("Removed"); loadServices();
    };
  });
}
function updateBadges() {
  const pending = bookings.filter(b => b.status === "pending").length;
  const nb = $("#nb"); if (nb) { nb.textContent = pending || ""; nb.style.display = pending ? "grid" : "none"; }
  const dot = $("#dot"); if (dot) dot.style.display = pending ? "" : "none";
}
function go(v) {
  currentView = v;
  ["home", "bk", "sv", "in", "th", "pf", "mk", "rv", "sb", "st", "ca"].forEach(x => { const el = $("#v-" + x); if (el) el.hidden = x !== v; });
  $$("#tabs button, #dnav button").forEach(b => { if (b.dataset.v === v || (v === "th" && b.dataset.v === "in")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  drawer(false); window.scrollTo(0, 0);
  if (v === "sv") renderServices(); if (v === "bk") renderBookings(); if (v === "pf") renderProfile(); if (v === "sb") renderSubscription(); if (v === "mk") renderMarketing(); if (v === "rv") renderReviews();
}
function drawer(open) {
  const d = $("#drawer"); const s = $("#scrim"); if (!d) return;
  d.classList.toggle("open", open); s?.classList.toggle("open", open);
  $("#hb")?.setAttribute("aria-expanded", open);
  if (open) d.removeAttribute("inert"); else { if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur(); d.setAttribute("inert", ""); }
}
function renderProfile() {
  const vh = $("#v-pf .vh h2"); if (vh) vh.textContent = me.business_name || "Merchant";
  const vp = $("#v-pf .vh p"); if (vp) vp.textContent = "Merchant id : " + (me.merchant_code || "—");
  const hpn = $("#hpn"); const hpp = $("#hpp");
  if (hpn) hpn.textContent = me.plan === "premium" ? "Premium" : "Basic";
  if (hpp) hpp.textContent = me.plan === "premium" ? "₱399/month" : "₱199/month";
}
function renderSubscription() {
  const premium = me.plan === "premium";
  const nameEl = $("#sbn") || $("#hpn"); const priceEl = $("#sbp") || $("#hpp");
  if (nameEl) nameEl.textContent = premium ? "Premium" : "Basic";
  if (priceEl) priceEl.textContent = premium ? "₱399/month" : "₱199/month";
  const renew = $("#sbr"); if (renew) renew.textContent = me.plan_renews_on ? "Renews " + new Date(me.plan_renews_on).toLocaleDateString("en-PH", { dateStyle: "long" }) : "";
}
function renderMarketing() {
  const locked = me.plan !== "premium"; const lock = $("#mklock"); const body = $("#mkbody");
  if (lock) lock.hidden = !locked; if (body) body.hidden = locked;
}
async function renderReviews() {
  const { data } = await db.from("reviews").select("rating, comment, created_at").order("created_at", { ascending: false }).limit(20);
  const el = $("#rvl"); if (!el) return;
  if (!data?.length) { el.innerHTML = `<div class="empty">No reviews yet.</div>`; return; }
  el.innerHTML = data.map(r => `<article class="pro" style="display:block"><div style="color:#f6a81a">${"★".repeat(r.rating)}</div><p>${esc(r.comment || "No comment")}</p><small>${when(r.created_at)}</small></article>`).join("");
}
const IC = {
  home: '<path d="M4 17l12-11 12 11v11H19v-7h-6v7H4z" fill="currentColor"/>',
  bk: '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="4" y="7" width="24" height="21" rx="4"/><path d="M10 3v6M22 3v6M4 14h24"/></g>',
  sv: '<path d="M20 5a7 7 0 0 0-6 9L4 24l4 4 10-10a7 7 0 0 0 9-6l-5 3-3-1-1-3z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  in: '<path d="M4 6h24v17H14l-6 5v-5H4z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  pf: '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="13" r="4"/><path d="M8 25c3-6 13-6 16 0"/></g>'
};
const TL = [["home","Home"],["bk","Bookings"],["sv","Services"],["in","Inbox"],["pf","Profile"]];
const DL = [["home","🏠 Home"],["bk","📅 Bookings"],["sv","🛠 Services"],["in","💬 Inbox"],["pf","👤 Profile"],["mk","✨ AI Marketing"],["rv","⭐ Reviews"],["sb","💎 Subscription"],["st","⚙ Settings"],["ca","📩 Contact Admin"]];

document.addEventListener("DOMContentLoaded", () => {
  if ($(".app")) $(".app").style.display = "none";
  const tabs = $("#tabs");
  if (tabs) {
    tabs.innerHTML = TL.map(t => `<button data-v="${t[0]}"><svg viewBox="0 0 32 32">${IC[t[0]]}</svg>${t[1]}</button>`).join("");
    tabs.onclick = e => { const b = e.target.closest("button"); if (b) go(b.dataset.v); };
  }
  const dnav = $("#dnav"); if (dnav) dnav.innerHTML = DL.map(t => `<button data-v="${t[0]}">${t[1]}</button>`).join("");
  $("#hb")?.addEventListener("click", () => drawer(true));
  $("#dx")?.addEventListener("click", () => drawer(false));
  $("#scrim")?.addEventListener("click", () => drawer(false));
  $("#dnav")?.addEventListener("click", e => { const b = e.target.closest("button"); if (b?.dataset.v) { drawer(false); go(b.dataset.v); } });
  $("#dgo")?.addEventListener("click", () => { drawer(false); go("sb"); });
  $("#all")?.addEventListener("click", () => go("bk"));
  $("#addbtn")?.addEventListener("click", () => {
    const p = $("#addp"); if (!p) return;
    const willOpen = p.hidden; p.hidden = !willOpen;
    if (willOpen) {
      const sc = $("#sc");
      if (sc && categories.length) sc.innerHTML = '<option value="">Select category</option>' + categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
      $("#sn")?.focus();
    }
  });
  $("#ssave")?.addEventListener("click", async () => {
    const name = ($("#sn")?.value || "").trim(); const rate = parseFloat($("#sr")?.value);
    if (!name || !(rate >= 0)) return toast("Enter name and rate");
    const cat = $("#sc")?.value || null;
    const { error } = await db.from("services").insert({ merchant_id: me.id, name, rate_per_hour: rate, category_id: cat });
    if (error) return toast(error.message);
    if ($("#sn")) $("#sn").value = ""; if ($("#sr")) $("#sr").value = "";
    toast("Service saved"); $("#addp").hidden = true; loadServices();
  });
  $("#savep")?.addEventListener("click", async () => {
    const { error } = await db.from("merchants").update({ business_name: ($("#pn")?.value || "").trim(), service_area: ($("#pa")?.value || "").trim(), language: $("#pl")?.value || "en" }).eq("id", me.id);
    if (error) return toast(error.message); me.business_name = ($("#pn")?.value || "").trim(); updateWelcome(); toast("Saved");
  });
  $("#cas")?.addEventListener("click", async () => {
    const body = ($("#cam")?.value || "").trim(); if (!body) return toast("Write message");
    const { error } = await db.from("admin_messages").insert({ merchant_id: me.id, plan: me.plan, body });
    if (error) return toast(error.message); if ($("#cam")) $("#cam").value = ""; toast("Sent to admin");
  });
  document.addEventListener("click", async e => {
    const btn = e.target.closest("button"); if (!btn) return;
    if (btn.id === "logout" || (btn.textContent || "").trim() === "Log out") { e.preventDefault(); await db.auth.signOut(); location.reload(); }
  });
  $("#sbtn")?.addEventListener("click", () => { const sb = $("#sb"); if (sb) sb.classList.toggle("on"); });
  $("#bell")?.addEventListener("click", () => go("in"));
  boot();
});
db.auth.onAuthStateChange((_e, session) => { if (!session) { me = null; user = null; showAuth(); } });
