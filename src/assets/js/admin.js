/* Vellora admin: sign in with Supabase Auth, then list and update enquiries
   through the admin-only functions in supabase/vellora-admin.sql.
   Enquiry values come from the public form, so they are only ever inserted
   as text (textContent), never as HTML. */
(function () {
  'use strict';

  var CFG = JSON.parse(document.getElementById('admin-config').textContent);
  var STORE = 'vellora-admin-session';
  var STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost', 'spam'];
  var DATE = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function AuthError(msg) { this.message = msg || 'Please sign in again.'; }
  AuthError.prototype = Object.create(Error.prototype);

  /* ------------------------------------------------------------ session */
  var session = (function () {
    try { return JSON.parse(sessionStorage.getItem(STORE)); } catch (e) { return null; }
  })();
  function saveSession(s) {
    session = s;
    if (s) sessionStorage.setItem(STORE, JSON.stringify(s));
    else sessionStorage.removeItem(STORE);
  }

  function authCall(path, body, accessToken) {
    var headers = { 'Content-Type': 'application/json', apikey: CFG.key };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    return fetch(CFG.url + '/auth/v1/' + path, {
      method: 'POST', headers: headers, body: JSON.stringify(body || {}), credentials: 'omit',
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error_description || data.msg || data.message || 'Sign-in failed (' + res.status + ').');
        return data;
      });
    });
  }
  function toSession(d, fallbackEmail) {
    return {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      email: (d.user && d.user.email) || fallbackEmail || '',
    };
  }
  function accessToken() {
    if (!session) return Promise.reject(new AuthError());
    if (session.expires_at - 60 > Date.now() / 1000) return Promise.resolve(session.access_token);
    return authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
      .then(function (d) { saveSession(toSession(d, session.email)); return session.access_token; })
      .catch(function () { saveSession(null); throw new AuthError(); });
  }

  function rpc(fn, args) {
    return accessToken().then(function (token) {
      return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: 'Bearer ' + token },
        body: JSON.stringify(args || {}),
        credentials: 'omit',
      });
    }).then(function (res) {
      if (res.status === 401) { saveSession(null); throw new AuthError(); }
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        if (res.status === 404 && data && data.code === 'PGRST202') {
          throw new Error('The admin functions are not set up in Supabase yet. Run supabase/vellora-admin.sql.');
        }
        if (!res.ok) throw new Error((data && (data.message || data.hint)) || 'Request failed (' + res.status + ').');
        return data;
      });
    });
  }

  /* -------------------------------------------------------------- views */
  function show(name) {
    $$('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== name; });
    if (name === 'login') { var e = $('#email'); if (e && !e.value) e.focus(); }
  }
  function loginError(msg) {
    var p = $('[data-login-error]');
    p.textContent = msg || '';
    p.hidden = !msg;
  }
  function status(msg, kind) {
    var p = $('[data-status]');
    p.textContent = msg || '';
    p.className = 'msg' + (kind ? ' msg--' + kind : '');
  }

  function start() {
    if (!session) { show('login'); return; }
    rpc('vellora_admin_me').then(function (isAdmin) {
      if (!isAdmin) {
        $('[data-denied-email]').textContent = session.email;
        show('denied');
        return;
      }
      $('[data-who]').textContent = session.email;
      show('inbox');
      loadList();
    }).catch(function (err) {
      show('login');
      loginError(err instanceof AuthError ? '' : err.message);
    });
  }

  $('[data-login]').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var form = ev.currentTarget;
    var email = form.email.value.trim();
    var password = form.password.value;
    if (!email || !password) { loginError('Enter your email and password.'); return; }
    var btn = $('button[type="submit"]', form);
    btn.disabled = true;
    loginError('');
    authCall('token?grant_type=password', { email: email, password: password })
      .then(function (d) {
        saveSession(toSession(d, email));
        form.password.value = '';
        start();
      })
      .catch(function (err) { loginError(err.message); })
      .then(function () { btn.disabled = false; });
  });

  $$('[data-signout]').forEach(function (b) {
    b.addEventListener('click', function () {
      var token = session && session.access_token;
      saveSession(null);
      all = [];
      $('[data-list]').textContent = '';
      if (token) authCall('logout', {}, token).catch(function () {});
      show('login');
    });
  });

  /* -------------------------------------------------------------- inbox */
  var all = [];
  var filter = 'all';
  var query = '';

  function loadList() {
    status('Loading enquiries…');
    return rpc('vellora_admin_enquiries', { p_limit: 5000 }).then(function (rows) {
      all = Array.isArray(rows) ? rows : [];
      status('');
      render();
    }).catch(handleError);
  }

  function handleError(err) {
    if (err instanceof AuthError) { show('login'); loginError(err.message); return; }
    status(err.message, 'error');
  }

  function visible() {
    var q = query.toLowerCase();
    return all.filter(function (e) {
      if (filter !== 'all' && e.status !== filter) return false;
      if (!q) return true;
      return [e.name, e.phone, e.email, e.city, e.project, e.message, e.product, e.notes]
        .join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderFilters() {
    var box = $('[data-filters]');
    box.textContent = '';
    ['all'].concat(STATUSES).forEach(function (s) {
      var n = s === 'all' ? all.length : all.filter(function (e) { return e.status === s; }).length;
      var b = el('button', { className: 'chip', type: 'button' }, [cap(s), el('span', {}, [String(n)])]);
      b.setAttribute('aria-pressed', String(filter === s));
      b.addEventListener('click', function () { filter = s; render(); });
      box.appendChild(b);
    });
  }

  function render() {
    renderFilters();
    var list = $('[data-list]');
    list.textContent = '';
    var rows = visible();
    if (!rows.length) {
      list.appendChild(el('p', { className: 'empty' }, [all.length ? 'No enquiries match.' : 'No enquiries yet.']));
      return;
    }
    rows.forEach(function (e) { list.appendChild(card(e)); });
  }

  function card(e) {
    var badge = el('span', { className: 'badge' + (e.status === 'new' ? ' badge--new' : '') }, [e.status]);
    var head = el('div', { className: 'item__head' }, [
      el('h2', { className: 'item__name' }, [e.name || '(no name)']),
      badge,
      el('span', { className: 'item__date' }, [
        formatDate(e.created_at) + ' · ' + (e.topic === 'bespoke' ? 'Bespoke' : 'Consultation') +
          (e.channel ? ' · via ' + (e.channel === 'whatsapp' ? 'WhatsApp' : 'email') : ''),
      ]),
    ]);

    var meta = el('ul', { className: 'meta' });
    var digits = String(e.phone || '').replace(/\D/g, '');
    if (e.phone) {
      meta.appendChild(el('li', {}, [
        el('b', {}, ['Phone']),
        link('tel:' + String(e.phone).replace(/[^+\d]/g, ''), e.phone),
        ' · ',
        link('https://wa.me/' + (digits.length === 10 ? '91' + digits : digits), 'WhatsApp', true),
      ]));
    }
    if (e.email) meta.appendChild(el('li', {}, [el('b', {}, ['Email']), link('mailto:' + e.email, e.email)]));
    if (e.city) meta.appendChild(el('li', {}, [el('b', {}, ['City']), e.city]));
    if (e.project) meta.appendChild(el('li', {}, [el('b', {}, ['Project']), e.project]));
    if (e.product && /^[a-z0-9-]+$/.test(e.product)) {
      meta.appendChild(el('li', {}, [el('b', {}, ['Product']), link('/products/' + e.product, e.product, true)]));
    }
    if (e.page) meta.appendChild(el('li', {}, [el('b', {}, ['Sent from']), e.page]));

    var main = el('div', {}, [head, meta, el('p', { className: 'text' }, [e.message || ''])]);

    var id = 'enq-' + e.id;
    var select = el('select', { id: id + '-status' });
    STATUSES.forEach(function (s) {
      var o = el('option', { value: s }, [cap(s)]);
      if (s === e.status) o.selected = true;
      select.appendChild(o);
    });
    var notes = el('textarea', { id: id + '-notes', placeholder: 'Follow-up notes' });
    notes.value = e.notes || '';
    var saveBtn = el('button', { className: 'btn btn--sm', type: 'button' }, ['Save']);
    var saved = el('p', { className: 'msg', role: 'status' });

    saveBtn.addEventListener('click', function () {
      saveBtn.disabled = true;
      saved.className = 'msg';
      saved.textContent = 'Saving…';
      rpc('vellora_admin_update', { p_id: e.id, p_status: select.value, p_notes: notes.value })
        .then(function () {
          e.status = select.value;
          e.notes = notes.value.trim() || null;
          badge.textContent = e.status;
          badge.className = 'badge' + (e.status === 'new' ? ' badge--new' : '');
          saved.className = 'msg msg--ok';
          saved.textContent = 'Saved.';
          renderFilters();
        })
        .catch(function (err) {
          if (err instanceof AuthError) { handleError(err); return; }
          saved.className = 'msg msg--error';
          saved.textContent = err.message;
        })
        .then(function () { saveBtn.disabled = false; });
    });

    var side = el('div', { className: 'item__side' }, [
      el('label', { htmlFor: id + '-status' }, ['Status']), select,
      el('label', { htmlFor: id + '-notes' }, ['Notes']), notes,
      saveBtn, saved,
    ]);
    return el('article', { className: 'card item' }, [main, side]);
  }

  $('[data-refresh]').addEventListener('click', function () { loadList(); });
  $('[data-search]').addEventListener('input', function (ev) { query = ev.target.value.trim(); render(); });

  /* --------------------------------------------------------- CSV export */
  $('[data-export]').addEventListener('click', function () {
    var rows = visible();
    if (!rows.length) { status('Nothing to export.', 'error'); return; }
    var cols = ['id', 'created_at', 'status', 'topic', 'channel', 'name', 'phone', 'email', 'city', 'project', 'product', 'message', 'notes', 'page'];
    var cell = function (v) {
      var s = v == null ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheets running form input as formulas
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var lines = [cols.join(',')].concat(rows.map(function (e) {
      return cols.map(function (c) { return cell(c === 'created_at' ? formatDate(e.created_at) : e[c]); }).join(',');
    }));
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = el('a', { href: URL.createObjectURL(blob), download: 'vellora-enquiries-' + new Date().toISOString().slice(0, 10) + '.csv' });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    status('Exported ' + rows.length + ' enquir' + (rows.length === 1 ? 'y' : 'ies') + '.', 'ok');
  });

  /* ------------------------------------------------------------ helpers */
  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'role') node.setAttribute('role', props[k]);
      else node[k] = props[k];
    });
    (children || []).forEach(function (c) {
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }
  function link(href, text, external) {
    var a = el('a', { href: href }, [text]);
    if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function formatDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : DATE.format(d);
  }

  /* ---------------------------------------------------- Google sign-in */
  // Supabase OAuth with PKCE: the browser keeps a one-time secret (verifier),
  // Google sends back a short-lived code, and only this tab can swap it for a
  // session. Tokens never appear in the address bar.
  var VERIFIER = 'vellora-admin-pkce';
  var REDIRECT = location.origin + '/admin';

  function b64url(buf) {
    var bytes = new Uint8Array(buf);
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  $('[data-google]').addEventListener('click', function (ev) {
    var btn = ev.currentTarget;
    if (!window.crypto || !crypto.subtle) { loginError('This browser cannot sign in securely. Open the page over https.'); return; }
    btn.disabled = true;
    loginError('');
    var verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    sessionStorage.setItem(VERIFIER, verifier);
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (hash) {
      location.assign(
        CFG.url + '/auth/v1/authorize?provider=google' +
          '&redirect_to=' + encodeURIComponent(REDIRECT) +
          '&code_challenge=' + b64url(hash) + '&code_challenge_method=s256',
      );
    }).catch(function () {
      btn.disabled = false;
      loginError('Could not start Google sign-in. Please try again.');
    });
  });

  // Coming back from Google: swap the code for a session, then clean the URL.
  function finishOAuth() {
    var q = new URLSearchParams(location.search);
    var h = new URLSearchParams(location.hash.replace(/^#/, ''));
    var code = q.get('code');
    var error = q.get('error_description') || h.get('error_description') || q.get('error') || h.get('error');
    if (!code && !error) return false;
    history.replaceState(null, '', location.pathname);
    var verifier = sessionStorage.getItem(VERIFIER);
    sessionStorage.removeItem(VERIFIER);
    show('login');
    if (error) { loginError(error.replace(/\+/g, ' ')); return true; }
    if (!verifier) { loginError('That sign-in link has expired. Please try again.'); return true; }
    loginError('');
    authCall('token?grant_type=pkce', { auth_code: code, code_verifier: verifier })
      .then(function (d) { saveSession(toSession(d)); start(); })
      .catch(function (err) { loginError(err.message); });
    return true;
  }

  if (!finishOAuth()) start();
})();
