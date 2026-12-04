const fs = require('fs');
const path = require('path');

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!url || !anon) {
  console.warn('Missing SUPABASE env vars, config.js will be empty');
}

const cfg = `window.APP_CONFIG={SUPABASE_URL:"${url}",SUPABASE_ANON_KEY:"${anon}"};`;
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/config.js', cfg);
console.log('public/config.js written from env');

fs.mkdirSync('public/merchant', { recursive: true });
fs.mkdirSync('public/admin', { recursive: true });

// Ensure .vercel/output for Vercel Build Output API v3
const out = '.vercel/output';
fs.mkdirSync(path.join(out, 'static'), { recursive: true });
fs.mkdirSync(path.join(out, 'config'), { recursive: true });
fs.writeFileSync(path.join(out, 'config.json'), JSON.stringify({ version: 3 }));

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
copyDir('public', path.join(out, 'static'));
console.log('Build Completed in /vercel/output');
