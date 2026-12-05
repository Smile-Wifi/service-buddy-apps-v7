const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = n => "₱" + Number(n).toLocaleString("en-PH");
const say = (id, t, ok) => { $(id).textContent = t; $(id).className = "msg " + (t ? (ok ? "ok" : "err") : ""); };
const cfg = window.APP_CONFIG || {};
if (!cfg.SUPABASE_URL) { document.body.innerHTML = "<p style='padding:24px'>Missing Supabase configuration. See README.</p>"; throw new Error("no config"); }
const db = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
let user = null, cats = [], catFilter = null, picked = null;

/* ---------- Navigation (event delegation so dynamic buttons work) ---------- */
function go(tab) {
  document.querySelectorAll("[data-tab]").forEach(s => s.classList.toggle("hide", s.dataset.tab !== tab));
  document.querySelectorAll("[data-go]").forEach(b => b.setAttribute("aria-current", b.dataset.go === tab));
  if (tab === "bookings") loadMine();
  window.scrollTo(0, 0);
}

// Event delegation for all [data-go] buttons (including ones created later)
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-go]");
  if (btn) {
    e.preventDefault();
    go(btn.dataset.go);
  }
});

/* ---------- Categories ---------- */
async function loadCats() {
  const { data } = await db.from("categories").select("*").order("sort");
  cats = data || [];
  $("cats").innerHTML = cats.length
    ? cats.map((c, i) => `<button class="tile c${i % 4}" data-cat="${c.id}"><span class="ico" aria-hidden="true">${window.sbIcon(c.name, c.icon)}</span>${esc(c.name)}</button>`).join("")
    : `<div class="empty-state" style="grid-column:1/-1">
         <div class="empty-icon">📂</div>
         <h3>No categories yet</h3>
         <p>Categories will appear here once they are added.</p>
       </div>`;
  document.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
    catFilter = b.dataset.cat;
    $("q").value = "";
    go("find");
    search();
  });
}

/* ---------- Search / Providers ---------- */
async function search() {
  const q = $("q").value.trim().replace(/[,()%*]/g, " ");
  let req = db.from("provider_listings").select("*").order("avg_rating", { ascending: false, nullsFirst: false }).limit(50);
  if (catFilter) req = req.eq("category_id", catFilter);
  if (q) req = req.or(`service_name.ilike.%${q}%,business_name.ilike.%${q}%`);
  const { data, error } = await req;

  const chip = $("chip"), cat = cats.find(c => c.id === catFilter);
  chip.classList.toggle("hide", !cat);
  if (cat) {
    chip.innerHTML = `${esc(cat.icon)} ${esc(cat.name)} <button aria-label="Clear category">✕</button>`;
    chip.querySelector("button").onclick = () => { catFilter = null; search(); };
  }

  if (error) {
    $("results").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Could not load providers</h3>
        <p>Check your connection and try again.</p>
        <button class="btn sm" id="retrySearch">Retry</button>
      </div>`;
    $("retrySearch").onclick = () => search();
    return;
  }

  if (data.length) {
    $("results").innerHTML = data.map(p => `
      <div class="card">
        <div class="row">
          <div>
            <b>${esc(p.service_name)}</b>
            <div class="mute">${esc(p.business_name)}${p.service_area ? " · " + esc(p.service_area) : ""}</div>
            <div class="mute">${p.avg_rating ? "★ " + p.avg_rating + " (" + p.review_count + ")" : "New provider"}</div>
          </div>
          <div style="text-align:right">
            <div class="rate">${peso(p.rate_per_hour)}/hr</div>
            <button class="btn sm" style="margin-top:6px" data-book="${p.service_id}">Book</button>
          </div>
        </div>
      </div>`).join("");
    window.__listings = data;
    document.querySelectorAll("[data-book]").forEach(b => {
      b.onclick = () => startBooking(window.__listings.find(p => p.service_id === b.dataset.book));
    });
  } else {
    $("results").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>No providers found yet</h3>
        <p>We’re still building our network of trusted pros${cat ? " in this category" : ""}.</p>
        <div class="empty-actions">
          <button class="btn sm" id="trySearch">Try another search</button>
          <button class="btn ghost sm" data-go="home">Browse categories</button>
        </div>
        <p class="empty-tip">Are you a service provider? <a href="/merchant/">Join as a merchant</a></p>
      </div>`;
    $("trySearch").onclick = () => {
      catFilter = null;
      $("q").value = "";
      $("q").focus();
      search();
    };
  }
}

$("hsearch").onsubmit = e => {
  e.preventDefault();
  catFilter = null;
  $("q").value = $("hq").value;
  go("find");
  search();
};
$("fsearch").onsubmit = e => {
  e.preventDefault();
  search();
};

/* ---------- Booking ---------- */
function startBooking(p) {
  picked = p;
  if (!user) return $("auth").showModal();
  $("btitle").textContent = "Book " + p.service_name;
  $("bsub").textContent = p.business_name + " · " + peso(p.rate_per_hour) + "/hr";
  $("bn").value = $("bn").value || user.user_metadata?.full_name || "";
  const t = new Date(Date.now() + 36e5 - new Date().getTimezoneOffset() * 6e4);
  $("bd").min = t.toISOString().slice(0, 16);
  say("bmsg", "");
  $("book").showModal();
}
$("bcancel").onclick = () => $("book").close();
$("bform").onsubmit = async e => {
  e.preventDefault();
  $("bsend").disabled = true;
  say("bmsg", "");
  const { error } = await db.from("bookings").insert({
    merchant_id: picked.merchant_id,
    service_id: picked.service_id,
    customer_id: user.id,
    customer_name: $("bn").value.trim(),
    customer_phone: $("bp").value.trim(),
    address: $("ba").value.trim(),
    notes: $("bo").value.trim() || null,
    scheduled_at: new Date($("bd").value).toISOString()
  });
  $("bsend").disabled = false;
  if (error) return say("bmsg", "Could not send your request: " + error.message);
  $("book").close();
  $("bo").value = "";
  go("bookings");
};

/* ---------- My Bookings ---------- */
const label = {
  pending: "Waiting for provider",
  confirmed: "Confirmed",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled"
};

async function loadMine() {
  $("logout").classList.toggle("hide", !user);

  if (!user) {
    $("mine").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔒</div>
        <h3>Log in to see your bookings</h3>
        <p>Sign in to view and manage your service requests.</p>
        <button class="btn" id="li">Log in</button>
      </div>`;
    $("li").onclick = () => { picked = null; $("auth").showModal(); };
    return;
  }

  const { data, error } = await db.from("bookings").select("*").eq("customer_id", user.id).order("created_at", { ascending: false });

  if (error) {
    $("mine").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Could not load bookings</h3>
        <p>Please check your connection and try again.</p>
        <button class="btn sm" id="retryMine">Retry</button>
      </div>`;
    $("retryMine").onclick = () => loadMine();
    return;
  }

  if (!data.length) {
    $("mine").innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📅</div>
        <h3>No bookings yet</h3>
        <p>Book your first service and it will appear here.</p>
        <button class="btn" data-go="find">Find a pro</button>
      </div>`;
    return;
  }

  const { data: info } = await db.from("provider_listings")
    .select("service_id,service_name,business_name")
    .in("service_id", data.map(b => b.service_id).filter(Boolean));

  const map = Object.fromEntries((info || []).map(i => [i.service_id, i]));

  $("mine").innerHTML = data.map(b => {
    const i = map[b.service_id];
    return `
      <div class="card">
        <div class="row">
          <div>
            <b>${esc(i?.service_name || "Service no longer listed")}</b>
            <div class="mute">${esc(i?.business_name || "")}</div>
            <div class="mute">${b.scheduled_at ? new Date(b.scheduled_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : ""}</div>
          </div>
          <span class="pill ${b.status}">${label[b.status] || b.status}</span>
        </div>
        ${b.status === "pending" ? `<button class="btn ghost sm" style="margin-top:10px" data-cancel="${b.id}">Cancel request</button>` : ""}
      </div>`;
  }).join("");

  document.querySelectorAll("[data-cancel]").forEach(b => {
    b.onclick = async () => {
      await db.from("bookings").update({ status: "cancelled" }).eq("id", b.dataset.cancel);
      loadMine();
    };
  });
}

/* ---------- Auth ---------- */
async function auth(mode) {
  say("amsg", "");
  const email = $("ae").value.trim(), password = $("ap").value;
  if (!email || password.length < 8) return say("amsg", "Enter your email and a password of at least 8 characters.");
  const res = mode === "up"
    ? await db.auth.signUp({ email, password, options: { data: { full_name: $("an").value.trim() } } })
    : await db.auth.signInWithPassword({ email, password });
  if (res.error) return say("amsg", res.error.message);
  if (!res.data.session) return say("amsg", "Check your email to confirm your account, then log in.", true);
  $("auth").close();
}
$("asignin").onclick = e => { e.preventDefault(); auth("in"); };
$("asignup").onclick = () => auth("up");
$("aclose").onclick = () => $("auth").close();
$("aform").onsubmit = e => e.preventDefault();
$("logout").onclick = () => db.auth.signOut();

db.auth.onAuthStateChange((_e, session) => {
  const was = user;
  user = session?.user || null;
  if (user && !was && picked) startBooking(picked);
  if (document.querySelector('[data-tab="bookings"]:not(.hide)')) loadMine();
});

/* ---------- PWA Install ---------- */
let deferred = null;
addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferred = e;
  $("install").classList.remove("hide");
});
$("install").onclick = async () => {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice;
  deferred = null;
  $("install").classList.add("hide");
};

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

/* ---------- Init ---------- */
db.auth.getSession().then(({ data }) => { user = data.session?.user || null; });
loadCats();
search();

/* ---------- Category slider ---------- */
function scrollCategories(dir) {
  const el = document.getElementById("cats");
  if (!el) return;
  el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
}
function updateCatDots() {
  const el = document.getElementById("cats");
  const dots = document.getElementById("catDots");
  if (!el || !dots) return;
  const pages = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth));
  const cur = Math.round(el.scrollLeft / el.clientWidth);
  dots.innerHTML = Array.from({ length: pages }, (_, i) =>
    `<button type="button" class="${i === cur ? "active" : ""}" aria-label="Go to page ${i + 1}"></button>`
  ).join("");
  dots.querySelectorAll("button").forEach((b, i) => {
    b.onclick = () => el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  });
}
document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("cats");
  if (el) {
    el.addEventListener("scroll", updateCatDots, { passive: true });
    window.addEventListener("resize", updateCatDots);
    setTimeout(updateCatDots, 300);
    setTimeout(updateCatDots, 1000);
  }
});

/* ---------- Identity + Recent Bookings + Profile ---------- */
const initials = n => String(n || "G").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "G";

function renderIdentity() {
  const name = user ? (user.user_metadata?.full_name || user.email.split("@")[0]) : "Guest";
  const pic = user?.user_metadata?.avatar_url;
  window.sbUser = user;
  ["hAv", "pAv", "dAv"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.style.backgroundImage = pic ? `url("${pic.replace(/"/g, "")}")` : "";
    el.textContent = pic ? "" : initials(name);
  });
  if ($("hName")) $("hName").textContent = name;
  if ($("dName")) $("dName").textContent = name;
  if ($("pName")) $("pName").textContent = name;
  if ($("dSub")) $("dSub").textContent = user ? user.email : "Welcome to Service Buddy AI";
  if ($("pMail")) $("pMail").textContent = user ? user.email : "Log in to manage your bookings";
  if ($("pAuth")) $("pAuth").textContent = user ? "Log out" : "Log in / Sign up";
  if ($("drawerLoginTxt")) $("drawerLoginTxt").textContent = user ? "Log out" : "Log in / Sign up";
}
$("pAuth").onclick = () => user ? db.auth.signOut() : $("auth").showModal();

async function loadRecent() {
  const box = $("recent");
  if (!box) return;

  if (!user) {
    box.innerHTML = `
      <div class="card">
        <div class="empty-state compact">
          <div class="empty-icon">🔒</div>
          <p>Log in to see your recent bookings</p>
          <button class="btn sm" id="rli">Log in</button>
        </div>
      </div>`;
    $("rli").onclick = () => $("auth").showModal();
    return;
  }

  const { data } = await db.from("bookings")
    .select("*")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (!data || !data.length) {
    box.innerHTML = `
      <div class="card">
        <div class="empty-state compact">
          <div class="empty-icon">📅</div>
          <p>No recent bookings</p>
          <button class="btn sm" data-go="find">Find a pro</button>
        </div>
      </div>`;
    return;
  }

  const b = data[0];
  const { data: info } = await db.from("provider_listings")
    .select("service_name,business_name,service_area")
    .eq("service_id", b.service_id)
    .limit(1);
  const i = (info && info[0]) || {};
  const when = b.scheduled_at
    ? new Date(b.scheduled_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })
    : "";

  box.innerHTML = `
    <article class="book">
      <div class="row">
        <span class="av sq" aria-hidden="true">${esc(initials(i.business_name || "S"))}</span>
        <div class="info">
          <b>${esc(i.service_name || "Service no longer listed")}</b>
          <small>${esc(i.business_name || "")}${i.service_area ? " • " + esc(i.service_area) : ""}</small>
        </div>
        <div class="status">
          <span class="pill ${esc(b.status)}">${esc(label[b.status] || b.status)}</span>
          <small>${esc(when)}</small>
        </div>
      </div>
      <div class="btns">
        <button class="btn-ok" id="rDetails">View details</button>
        ${b.status === "pending"
          ? '<button class="btn-no" id="rCancel">Cancel</button>'
          : '<button class="btn-no" id="rAgain">Book again</button>'}
      </div>
    </article>`;

  $("rDetails").onclick = () => go("bookings");
  if ($("rCancel")) {
    $("rCancel").onclick = async () => {
      await db.from("bookings").update({ status: "cancelled" }).eq("id", b.id);
      loadRecent();
    };
  }
  if ($("rAgain")) $("rAgain").onclick = () => go("find");
}

/* Wrap go so home always refreshes recent bookings */
const _go = go;
go = tab => {
  _go(tab);
  if (tab === "home") loadRecent();
};

db.auth.onAuthStateChange((_e, session) => {
  user = session?.user || null;
  renderIdentity();
  loadRecent();
});

db.auth.getSession().then(({ data }) => {
  user = data.session?.user || null;
  renderIdentity();
  loadRecent();
});

renderIdentity();