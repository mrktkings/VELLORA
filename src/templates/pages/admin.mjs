// /admin: sign-in and enquiry inbox for the site admin. A standalone page (no
// shop header, footer or catalogue), hidden from search engines. All data
// access is checked in Supabase (supabase/vellora-admin.sql); this page holds
// no secrets.
import { esc } from '../lib.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500&family=Jost:wght@400;500&display=swap';

export function adminPage(ctx, { version }) {
  const { site, supabase } = ctx;
  const config = JSON.stringify({ url: supabase.url, key: supabase.key, site: site.url }).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>Admin | ${esc(site.name)}</title>
  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}">
  <style>
    :root { --bg:#f6f1e9; --surface:#fffdf9; --line:#dccfbb; --text:#1f1a15; --muted:#5e5348; --accent:#7a5a30; --error:#9c3b2e; --ok:#4f5640;
      --display:'Cormorant Garamond',Georgia,serif; --body:'Jost','Helvetica Neue',Arial,sans-serif; }
    * { box-sizing:border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 var(--body); }
    [hidden] { display:none !important; }
    a { color:var(--accent); }
    .wrap { max-width:1100px; margin:0 auto; padding:24px 20px 64px; }
    .brand { display:flex; align-items:center; gap:12px; font:500 26px/1 var(--display); letter-spacing:.02em; margin:0; }
    .brand img { height:44px; width:auto; }
    .brand small { display:block; font:500 11px/1 var(--body); letter-spacing:.18em; text-transform:uppercase; color:var(--muted); margin-top:6px; }
    .card { background:var(--surface); border:1px solid var(--line); border-radius:12px; padding:20px; }
    .login { max-width:380px; margin:12vh auto 0; }
    .login h1 { font:500 30px/1.1 var(--display); margin:18px 0 18px; }
    label { display:block; font-size:13px; font-weight:500; margin:14px 0 6px; }
    input, select, textarea { width:100%; font:inherit; color:inherit; background:#fff; border:1px solid var(--line); border-radius:8px; padding:10px 12px; }
    textarea { min-height:70px; resize:vertical; }
    input:focus, select:focus, textarea:focus, button:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
    .btn { display:inline-flex; align-items:center; gap:6px; font:500 14px/1 var(--body); border-radius:999px; padding:11px 18px; border:1px solid var(--text); background:var(--text); color:#fff; cursor:pointer; text-decoration:none; }
    .btn--ghost { background:transparent; color:var(--text); }
    .btn--sm { padding:8px 14px; font-size:13px; }
    .btn:disabled { opacity:.5; cursor:default; }
    .login .btn { width:100%; justify-content:center; margin-top:20px; }
    .login .btn--google { margin-top:0; background:#fff; color:var(--text); border-color:var(--line); gap:10px; }
    .or { display:flex; align-items:center; gap:10px; margin:20px 0 4px; font-size:12px; color:var(--muted); }
    .or::before, .or::after { content:""; flex:1; height:1px; background:var(--line); }
    .msg { margin:12px 0 0; font-size:14px; }
    .msg--error { color:var(--error); }
    .msg--ok { color:var(--ok); }
    .top { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; margin-bottom:20px; }
    .top__actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
    .who { font-size:13px; color:var(--muted); }
    .bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:16px; }
    .chip { font:500 13px/1 var(--body); padding:8px 12px; border-radius:999px; border:1px solid var(--line); background:var(--surface); color:var(--text); cursor:pointer; }
    .chip[aria-pressed="true"] { background:var(--text); border-color:var(--text); color:#fff; }
    .chip span { opacity:.7; margin-left:4px; }
    .search { flex:1 1 220px; max-width:320px; margin-left:auto; }
    .list { display:grid; gap:12px; }
    .item { display:grid; grid-template-columns:1fr 260px; gap:20px; }
    .item__head { display:flex; flex-wrap:wrap; align-items:baseline; gap:6px 12px; margin-bottom:6px; }
    .item__name { font:500 22px/1.15 var(--display); margin:0; }
    .item__date { font-size:13px; color:var(--muted); }
    .badge { font:500 11px/1 var(--body); letter-spacing:.08em; text-transform:uppercase; padding:5px 8px; border-radius:999px; background:#ede5d8; }
    .badge--new { background:var(--accent); color:#fff; }
    .meta { display:flex; flex-wrap:wrap; gap:4px 16px; font-size:14px; margin:0 0 10px; padding:0; list-style:none; }
    .meta b { font-weight:500; color:var(--muted); margin-right:4px; }
    .text { white-space:pre-wrap; word-break:break-word; margin:0; padding:12px; background:var(--bg); border-radius:8px; }
    .item__side label:first-child { margin-top:0; }
    .item__side .btn { margin-top:10px; }
    .empty { text-align:center; color:var(--muted); padding:48px 0; }
    @media (max-width:760px) { .item { grid-template-columns:1fr; } .search { max-width:none; margin-left:0; } }
  </style>
</head>
<body>
  <script type="application/json" id="admin-config">${config}</script>

  <div class="wrap">
    <section class="card login" data-view="login" hidden>
      <p class="brand"><img src="/assets/img/logo-mark.png" width="143" height="192" alt=""><span>Vellora<small>Admin</small></span></p>
      <h1>Sign in</h1>
      <button class="btn btn--google" type="button" data-google>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continue with Google
      </button>
      <p class="or"><span>or with a password</span></p>
      <form data-login novalidate>
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required>
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>
        <button class="btn" type="submit">Sign in</button>
      </form>
      <p class="msg msg--error" data-login-error role="alert" hidden></p>
    </section>

    <section class="card login" data-view="denied" hidden>
      <p class="brand"><img src="/assets/img/logo-mark.png" width="143" height="192" alt=""><span>Vellora<small>Admin</small></span></p>
      <h1>No access</h1>
      <p>You are signed in as <strong data-denied-email></strong>, but this account is not an admin.</p>
      <button class="btn btn--ghost" type="button" data-signout>Sign out</button>
    </section>

    <section data-view="inbox" hidden>
      <div class="top">
        <p class="brand"><img src="/assets/img/logo-mark.png" width="143" height="192" alt=""><span>Vellora<small>Enquiries</small></span></p>
        <div class="top__actions">
          <span class="who" data-who></span>
          <button class="btn btn--ghost btn--sm" type="button" data-refresh>Refresh</button>
          <button class="btn btn--ghost btn--sm" type="button" data-export>Export CSV</button>
          <button class="btn btn--sm" type="button" data-signout>Sign out</button>
        </div>
      </div>
      <div class="bar">
        <div data-filters style="display:flex;flex-wrap:wrap;gap:8px"></div>
        <input class="search" type="search" placeholder="Search name, phone, city, message" aria-label="Search enquiries" data-search>
      </div>
      <p class="msg" data-status role="status"></p>
      <div class="list" data-list></div>
    </section>
  </div>

  <script src="/assets/js/admin.js?v=${version}" defer></script>
</body>
</html>
`;
  return { path: 'admin.html', html };
}
