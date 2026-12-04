/* Customer App - FULL FIXED v4 - 406 FIX + Hamburger + Avatar */
const cfg = window.APP_CONFIG || {};
if (!cfg.SUPABASE_URL) {
  document.body.innerHTML = "<p style='padding:24px'>Missing config</p>";
  throw new Error("no config");
}
const db = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

let categories = [];
let providers = [];
let myBookings = [];
let currentUser = null;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function bootCustomer() {
  const { data: { session } } = await db.auth.getSession();
  currentUser = session?.user || null;
  updateAuthUI();
  await Promise.all([loadCategories(), loadProviders()]);
  loadMyBookings();
  initCustomerProfile();
}

function updateAuthUI() {
  const name = currentUser ? (currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || "User") : "Guest";
  const mail = currentUser ? currentUser.email : "Log in to manage bookings";
  const initials = name.split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase() || "G";
  ['hName','pName','dName'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = name; });
  ['hAv','pAv','dAv'].forEach(id => { const el = document.getElementById(id); if (el && !el.querySelector('img')) el.textContent = initials; });
  const pMail = document.getElementById('pMail');
  if (pMail) pMail.textContent = mail;
  const dSub = document.getElementById('dSub');
  if (dSub) dSub.textContent = currentUser ? mail : "Welcome to Service Buddy AI";
  const logoutBtn = document.getElementById('logout');
  if (logoutBtn) logoutBtn.classList.toggle('hide', !currentUser);
  const pAuth = document.getElementById('pAuth');
  if (pAuth) pAuth.textContent = currentUser ? "Log out" : "Log in / Sign up";
}

async function loadCategories() {
  const { data, error } = await db.from('categories').select('id,name,icon,color,sort').order('sort');
  if (error) { console.error('categories', error); return; }
  categories = data || [];
  const catsEl = document.getElementById('cats');
  const dotsEl = document.getElementById('catDots');
  if (!catsEl) return;
  if (!categories.length) { catsEl.innerHTML = '<div class="empty">No categories</div>'; return; }
  const pages = [];
  for (let i=0;i<categories.length;i+=8) pages.push(categories.slice(i,i+8));
  catsEl.innerHTML = pages.map(page => `
    <div class="cp" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;min-width:100%;scroll-snap-align:start">
      ${page.map(c => `
        <button data-cat="${c.id}" style="background:${esc(c.color||'#ffe4cc')};border-radius:16px;padding:12px 4px;display:flex;flex-direction:column;align-items:center;gap:6px;font-weight:800;font-size:11.5px;border:2.5px solid transparent">
          <span style="font-size:28px">${esc(c.icon||'🛠')}</span>${esc(c.name)}
        </button>
      `).join('')}
    </div>
  `).join('');
  if (dotsEl) {
    dotsEl.innerHTML = pages.map((_,i) => `<button data-page="${i}" style="width:7px;height:7px;border-radius:50%;background:${i===0?'var(--or)':'var(--line)'};border:0"></button>`).join('');
    dotsEl.onclick = e => { const b = e.target.closest('[data-page]'); if (!b) return; catsEl.scrollTo({ left: +b.dataset.page * catsEl.clientWidth, behavior: 'smooth' }); };
  }
  catsEl.querySelectorAll('[data-cat]').forEach(btn => {
    btn.onclick = () => { document.querySelector('[data-go="find"]')?.click(); document.getElementById('q').value = categories.find(c=>c.id===btn.dataset.cat)?.name || ''; filterProviders(); };
  });
}

async function loadProviders() {
  const { data, error } = await db.from('provider_listings').select('*').limit(100);
  if (error) { console.error(error); return; }
  providers = data || [];
  renderRecent();
  renderResults(providers);
}

function renderRecent() {
  const el = document.getElementById('recent');
  if (!el) return;
  const recent = providers.slice(0,5);
  el.innerHTML = recent.length ? recent.map(p => providerCard(p)).join('') : '<div class="empty">No providers yet</div>';
}

function renderResults(list) {
  const el = document.getElementById('results');
  if (!el) return;
  el.innerHTML = list.length ? list.map(p => providerCard(p)).join('') : '<div class="empty">No services found</div>';
  el.querySelectorAll('[data-book]').forEach(b => b.onclick = () => openBook(b.dataset.book));
}

function providerCard(p) {
  const name = p.business_name || p.merchant_name || 'Provider';
  const initials = name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const rate = p.rate_per_hour || p.min_rate || 0;
  const avatar = p.photo_url ? `<img src="${esc(p.photo_url)}" style="width:100%;height:100%;object-fit:cover">` : esc(initials);
  return `
  <article class="pro" style="background:var(--card);border-radius:20px;padding:14px;display:flex;gap:14px;align-items:center;box-shadow:0 4px 14px rgba(15,26,79,.08);margin-bottom:12px">
    <div class="av" style="width:68px;height:68px;border-radius:18px;background:var(--or);display:grid;place-items:center;color:#fff;font-weight:800;font-size:22px;overflow:hidden">${avatar}</div>
    <div class="info" style="flex:1;min-width:0">
      <b style="font-size:16px">${esc(name)}</b>
      <div style="font-weight:700;font-size:13px;margin:2px 0">${esc(p.service_name || p.name || 'Service')}</div>
      <small style="color:var(--muted);font-size:12.5px">${esc(p.service_area || p.category_name || '')}</small>
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;width:118px">
      <div style="width:100%;text-align:center;color:#fff;font-weight:800;font-size:17px;border-radius:10px;padding:8px 4px;background:var(--or)">₱${Number(rate).toLocaleString()}<small style="font-size:12px">/hr</small></div>
      <button data-book="${p.merchant_id || p.id}" style="width:100%;background:var(--navy);color:#fff;font-weight:800;border-radius:99px;padding:6px 10px;font-size:12px">Book</button>
    </div>
  </article>`;
}

function filterProviders() {
  const q = (document.getElementById('q')?.value || '').toLowerCase();
  const filtered = providers.filter(p => {
    const hay = `${p.business_name} ${p.service_name} ${p.category_name} ${p.service_area}`.toLowerCase();
    return !q || hay.includes(q);
  });
  renderResults(filtered);
}

function openBook(merchantId) {
  const provider = providers.find(p => (p.merchant_id || p.id) == merchantId);
  if (!provider) return;
  if (!currentUser) { document.getElementById('auth')?.showModal(); return; }
  const dlg = document.getElementById('book');
  document.getElementById('btitle').textContent = `Book ${provider.business_name || 'Provider'}`;
  document.getElementById('bsub').textContent = `${provider.service_name || 'Service'} · ₱${provider.rate_per_hour || 0}/hr`;
  dlg.dataset.merchant = provider.merchant_id || provider.id;
  dlg.dataset.service = provider.service_id || provider.id;
  dlg.showModal();
}

async function loadMyBookings() {
  if (!currentUser) { const el = document.getElementById('mine'); if (el) el.innerHTML = '<div class="empty">Log in to see bookings</div>'; return; }
  const { data } = await db.from('bookings').select('*, services(name)').eq('customer_id', currentUser.id).order('created_at', { ascending: false });
  myBookings = data || [];
  const el = document.getElementById('mine');
  if (!el) return;
  el.innerHTML = myBookings.length ? myBookings.map(b => `
    <article class="card" style="margin-top:12px"><div class="info"><b>${esc(b.services?.name || 'Service')}</b><small style="display:block;color:var(--muted)">${new Date(b.created_at).toLocaleString()}</small><div style="margin-top:6px"><span class="pill ${b.status}">${esc(b.status)}</span></div></div></article>
  `).join('') : '<div class="empty">No bookings yet</div>';
}

// PROFILE - FIXED 406 with maybeSingle + error handling
async function initCustomerProfile() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  
  // FIXED: Use maybeSingle() instead of single() to avoid 406 when no row exists
  let profile = null;
  try {
    const { data, error } = await db.from('customer_profiles').select('*').eq('id', user.id).maybeSingle();
    if (error && error.code !== 'PGRST116') console.warn('profile fetch', error);
    profile = data || null;
  } catch (e) {
    console.warn('profile fetch exception', e);
  }

  const avatarPath = `${user.id}/avatar.jpg`;
  const { data: urlData } = db.storage.from('avatars').getPublicUrl(avatarPath);
  let avatarUrl = profile?.photo_url || urlData.publicUrl;
  
  function setAvatars(url) {
    ['hAv','pAv','dAv'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:14px" alt="">`;
    });
  }

  // Try to show if exists - with fallback
  if (profile?.photo_url) {
    setAvatars(profile.photo_url + '?t=' + Date.now());
  } else {
    const testImg = new Image();
    testImg.onload = () => setAvatars(avatarUrl + '?t=' + Date.now());
    testImg.onerror = () => {}; // no avatar yet, keep initials
    testImg.src = avatarUrl;
  }

  const avs = [document.getElementById('pAv'), document.getElementById('hAv')].filter(Boolean);
  avs.forEach(av => {
    av.style.cursor = 'pointer';
    av.title = 'Click to change photo';
    av.onclick = () => uploadAvatar(user.id, setAvatars);
  });

  // Extra profile section
  const profileSection = document.querySelector('[data-tab="profile"]');
  if (profileSection && !document.getElementById('extraProfile')) {
    const extra = document.createElement('div');
    extra.id = 'extraProfile';
    extra.className = 'card';
    extra.style.cssText = 'margin-top:12px;padding:16px;background:var(--card);border-radius:16px;';
    extra.innerHTML = `
      <h4 style="margin:0 0 12px;font-weight:800">My Information</h4>
      <label style="display:block;margin:8px 0 4px;font-weight:600;font-size:13px">Phone</label>
      <input id="custPhone" placeholder="09xx xxx xxxx" style="width:100%;padding:10px;border:2px solid var(--line);border-radius:10px">
      <label style="display:block;margin:8px 0 4px;font-weight:600;font-size:13px">Address</label>
      <input id="custAddr" placeholder="Your address" style="width:100%;padding:10px;border:2px solid var(--line);border-radius:10px">
      <label style="display:block;margin:8px 0 4px;font-weight:600;font-size:13px">Bio</label>
      <textarea id="custBio" placeholder="About you..." rows="2" style="width:100%;padding:10px;border:2px solid var(--line);border-radius:10px;resize:none"></textarea>
      <button id="saveCustProfile" class="btn" style="width:100%;margin-top:12px;padding:12px;background:var(--or);color:#fff;border-radius:12px;font-weight:800">Save Profile</button>
      <p id="custMsg" style="font-size:13px;margin:8px 0 0"></p>
    `;
    profileSection.appendChild(extra);
    const p = profile || {};
    document.getElementById('custPhone').value = p.phone || '';
    document.getElementById('custAddr').value = p.address || '';
    document.getElementById('custBio').value = p.bio || '';
    document.getElementById('saveCustProfile').onclick = async () => {
      const btn = document.getElementById('saveCustProfile');
      btn.textContent = 'Saving...'; btn.disabled = true;
      const { error } = await db.from('customer_profiles').upsert({
        id: user.id, phone: document.getElementById('custPhone').value,
        address: document.getElementById('custAddr').value, bio: document.getElementById('custBio').value
      }, { onConflict: 'id' });
      btn.textContent = 'Save Profile'; btn.disabled = false;
      const msg = document.getElementById('custMsg');
      if (error) msg.textContent = error.message; else { msg.textContent = '✓ Saved!'; setTimeout(()=>msg.textContent='',2000); }
    };
  }
}

async function uploadAvatar(userId, onSuccess) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp';
  input.onchange = async () => {
    const file = input.files[0]; if (!file) return;
    if (file.size > 5*1024*1024) return alert('Under 5MB only');
    const path = `${userId}/avatar.jpg`;
    document.querySelectorAll('#pAv,#hAv,#dAv').forEach(el => { if (el) el.style.opacity = '0.5'; });
    const { error } = await db.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
    document.querySelectorAll('#pAv,#hAv,#dAv').forEach(el => { if (el) el.style.opacity = '1'; });
    if (error) return alert('Upload failed: ' + error.message);
    const { data } = db.storage.from('avatars').getPublicUrl(path);
    const url = data.publicUrl;
    await db.from('customer_profiles').upsert({ id: userId, photo_url: url }, { onConflict: 'id' });
    try { await db.from('merchants').update({ photo_url: url }).eq('id', userId); } catch(e){}
    onSuccess(url + '?t=' + Date.now());
    alert('✓ Photo updated!');
  };
  input.click();
}

document.addEventListener('DOMContentLoaded', () => {
  bootCustomer();
  const hq = document.getElementById('hq');
  const q = document.getElementById('q');
  const hsearch = document.getElementById('hsearch');
  const fsearch = document.getElementById('fsearch');
  if (hsearch) hsearch.addEventListener('submit', e => { e.preventDefault(); const v = hq?.value || ''; if (q) q.value = v; document.querySelector('[data-go="find"]')?.click(); filterProviders(); });
  if (fsearch) fsearch.addEventListener('submit', e => { e.preventDefault(); filterProviders(); });
  q?.addEventListener('input', filterProviders);
  
  document.getElementById('bcancel')?.addEventListener('click', () => document.getElementById('book').close());
  document.getElementById('bform')?.addEventListener('submit', async e => {
    e.preventDefault();
    const dlg = document.getElementById('book');
    const btn = document.getElementById('bsend');
    btn.textContent = 'Sending...'; btn.disabled = true;
    const { error } = await db.from('bookings').insert({
      merchant_id: dlg.dataset.merchant,
      service_id: dlg.dataset.service,
      customer_id: currentUser.id,
      customer_name: document.getElementById('bn').value,
      customer_phone: document.getElementById('bp').value,
      scheduled_at: document.getElementById('bd').value,
      address: document.getElementById('ba').value,
      notes: document.getElementById('bo').value,
      status: 'pending'
    });
    btn.textContent = 'Send booking request'; btn.disabled = false;
    if (error) document.getElementById('bmsg').textContent = error.message;
    else { dlg.close(); alert('Booking sent!'); loadMyBookings(); }
  });
  
  document.getElementById('pAuth')?.addEventListener('click', () => {
    if (currentUser) { db.auth.signOut().then(()=>location.reload()); }
    else document.getElementById('auth')?.showModal();
  });
  document.getElementById('logout')?.addEventListener('click', async () => { await db.auth.signOut(); location.reload(); });
  document.getElementById('drawerLogin')?.addEventListener('click', e => { e.preventDefault(); if (currentUser) { db.auth.signOut().then(()=>location.reload()); } else document.getElementById('auth')?.showModal(); });
  document.getElementById('aclose')?.addEventListener('click', () => document.getElementById('auth').close());
  document.getElementById('asignin')?.addEventListener('click', async e => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({ email: document.getElementById('ae').value, password: document.getElementById('ap').value });
    if (error) document.getElementById('amsg').textContent = error.message; else { document.getElementById('auth').close(); bootCustomer(); }
  });
  document.getElementById('asignup')?.addEventListener('click', async e => {
    e.preventDefault();
    const { data, error } = await db.auth.signUp({ email: document.getElementById('ae').value, password: document.getElementById('ap').value, options: { data: { full_name: document.getElementById('an').value } } });
    if (error) document.getElementById('amsg').textContent = error.message; else { if (data.session) { document.getElementById('auth').close(); bootCustomer(); } else document.getElementById('amsg').textContent = "Check email to confirm"; }
  });
});

db.auth.onAuthStateChange(() => { setTimeout(()=>{ bootCustomer(); }, 500); });

function scrollCategories(dir){
  const el=document.getElementById('cats');
  if(!el) return;
  el.scrollBy({left: dir * el.clientWidth * 0.8, behavior:'smooth'});
}
