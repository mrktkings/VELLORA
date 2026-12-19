/* Vellora Luxury Living — site interactions. Plain JavaScript, no dependencies. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ helpers */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var BASE = document.body.getAttribute('data-base') || '';
  var CATALOG = window.VELLORA || { site: {}, categories: {}, products: [] };
  var SITE = CATALOG.site || {};
  var BY_SLUG = {};
  CATALOG.products.forEach(function (p) { BY_SLUG[p.s] = p; });
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 1024px)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  var money = function (n) { return inr.format(n); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var imgUrl = function (file) { return BASE + 'assets/images/' + file; };
  var productUrl = function (slug) { return BASE + 'products/' + slug + '.html'; };
  var waUrl = function (text) { return 'https://wa.me/' + SITE.whatsapp + '?text=' + encodeURIComponent(text); };
  var behavior = reduceMotion ? 'auto' : 'smooth';
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  }
  function rafThrottle(fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  }

  // localStorage can be unavailable (privacy modes, file://). Fall back to memory.
  var memory = {};
  var store = {
    get: function (key, fallback) {
      try {
        var v = window.localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) {
        return memory[key] || fallback;
      }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { memory[key] = value; }
    },
  };

  var SVG = {
    heart: '<svg class="icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    trash: '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>',
    close: '<svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    arrow: '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  };

  /* ------------------------------------------------------------- toasts */
  var toastRegion = $('[data-toasts]');
  function toast(message, action) {
    if (!toastRegion) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + esc(message) + '</span>';
    if (action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast__action';
      b.textContent = action.label;
      b.addEventListener('click', function () { action.onClick(); dismiss(); });
      el.appendChild(b);
    }
    toastRegion.appendChild(el);
    var timer = setTimeout(dismiss, 5000);
    el.addEventListener('mouseenter', function () { clearTimeout(timer); });
    el.addEventListener('mouseleave', function () { timer = setTimeout(dismiss, 2500); });
    function dismiss() {
      clearTimeout(timer);
      el.classList.add('is-leaving');
      setTimeout(function () { el.remove(); }, reduceMotion ? 0 : 320);
    }
  }

  /* ------------------------------------------------------------- header */
  var header = $('[data-header]');
  var mega = $('[data-mega]');
  var megaBtn = $('[data-mega-toggle]');
  var megaOpen = false;
  var megaTimer;

  function setMega(open, focusButton) {
    if (!mega || !megaBtn || open === megaOpen) return;
    megaOpen = open;
    mega.hidden = !open;
    megaBtn.setAttribute('aria-expanded', String(open));
    header.classList.toggle('is-open', open);
    if (!open && focusButton) megaBtn.focus();
  }

  if (header) {
    var lastY = window.scrollY;
    var onScroll = rafThrottle(function () {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      if (Math.abs(y - lastY) < 8) return;
      var down = y > lastY;
      var keep = megaOpen || header.contains(document.activeElement) || document.querySelector('dialog[open]');
      header.classList.toggle('is-hidden', down && y > 360 && !keep);
      lastY = y;
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  }

  if (mega && megaBtn) {
    megaBtn.addEventListener('click', function () { setMega(!megaOpen); });
    var shopItem = megaBtn.parentElement;
    var openSoon = function () {
      if (!finePointer.matches || !desktop.matches) return;
      clearTimeout(megaTimer);
      megaTimer = setTimeout(function () { setMega(true); }, 90);
    };
    var closeSoon = function () {
      if (!finePointer.matches) return;
      clearTimeout(megaTimer);
      megaTimer = setTimeout(function () { setMega(false); }, 260);
    };
    shopItem.addEventListener('mouseenter', openSoon);
    shopItem.addEventListener('mouseleave', closeSoon);
    mega.addEventListener('mouseenter', function () { clearTimeout(megaTimer); });
    mega.addEventListener('mouseleave', closeSoon);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && megaOpen) setMega(false, true);
    });
    document.addEventListener('click', function (e) {
      if (megaOpen && !mega.contains(e.target) && !megaBtn.contains(e.target)) setMega(false);
    });
    header.addEventListener('focusout', function (e) {
      if (megaOpen && e.relatedTarget && !header.contains(e.relatedTarget)) setMega(false);
    });
    desktop.addEventListener('change', function () { setMega(false); });
  }

  /* ------------------------------------------------------------ dialogs */
  function openDialog(dialog, opener) {
    if (!dialog || dialog.open) return;
    setMega(false);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (opener) {
      opener.setAttribute('aria-expanded', 'true');
      dialog._opener = opener;
    }
  }
  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
  $$('dialog').forEach(function (dialog) {
    dialog.addEventListener('close', function () {
      if (dialog._opener) {
        dialog._opener.setAttribute('aria-expanded', 'false');
        if (document.activeElement === document.body || !document.activeElement) dialog._opener.focus();
      }
    });
    // Click on the backdrop (the dialog element itself) closes it.
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeDialog(dialog);
    });
  });
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-drawer-open]');
    if (opener) {
      e.preventDefault();
      openDialog(document.getElementById(opener.getAttribute('data-drawer-open')), opener);
      return;
    }
    var closer = e.target.closest('[data-drawer-close]');
    if (closer) closeDialog(closer.closest('dialog'));
  });
  desktop.addEventListener('change', function (e) {
    if (e.matches) closeDialog(document.getElementById('mobile-menu'));
  });

  /* ------------------------------------------------------------- search */
  var search = $('[data-search]');
  if (search) {
    var input = $('[data-search-input]', search);
    var results = $('[data-search-results]', search);
    var suggest = $('[data-search-suggest]', search);
    var status = $('[data-search-status]', search);
    var openSearch = function (opener) {
      openDialog(search, opener);
      setTimeout(function () { input.focus(); input.select(); }, 30);
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-search-open]');
      if (b) { e.preventDefault(); openSearch(b); }
      if (e.target.closest('[data-search-close]')) closeDialog(search);
    });
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (e.key === '/' && !typing && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        openSearch(null);
      }
    });
    var render = function () {
      var raw = input.value.trim();
      var q = raw.toLowerCase();
      if (!q) {
        results.innerHTML = '';
        suggest.hidden = false;
        status.textContent = '';
        return;
      }
      suggest.hidden = true;
      var tokens = q.split(/\s+/).filter(Boolean);
      var found = CATALOG.products.filter(function (p) {
        return tokens.every(function (t) { return p.k.indexOf(t) !== -1; });
      });
      found.sort(function (a, b) {
        var an = a.n.toLowerCase(), bn = b.n.toLowerCase();
        var ar = an.indexOf(q) === 0 ? 0 : an.indexOf(q) !== -1 ? 1 : 2;
        var br = bn.indexOf(q) === 0 ? 0 : bn.indexOf(q) !== -1 ? 1 : 2;
        return ar - br || b.f - a.f;
      });
      var cats = Object.keys(CATALOG.categories).filter(function (slug) {
        var n = CATALOG.categories[slug].toLowerCase();
        return tokens.every(function (t) { return n.indexOf(t) !== -1; });
      });
      var html = '';
      if (cats.length) {
        html += '<div class="search__cats">' + cats.map(function (slug) {
          return '<a class="chip" href="' + BASE + 'collections/' + slug + '.html">' + esc(CATALOG.categories[slug]) + ' ' + SVG.arrow + '</a>';
        }).join('') + '</div>';
      }
      if (found.length) {
        html += '<div class="search__grid">' + found.slice(0, 8).map(function (p) {
          return '<a class="search-result" href="' + productUrl(p.s) + '"><img src="' + imgUrl(p.i) + '" alt="" width="72" height="72" loading="lazy">' +
            '<span><span class="search-result__name">' + esc(p.n) + ' ' + esc(p.t) + '</span><span class="search-result__meta">' +
            esc(CATALOG.categories[p.c]) + (SITE.showPrices ? ' · ' + money(p.p) : '') + '</span></span></a>';
        }).join('') + '</div>';
        html += '<a class="btn btn--outline search__all" href="' + BASE + 'shop.html?q=' + encodeURIComponent(raw) + '">See all ' + found.length + ' ' + (found.length === 1 ? 'result' : 'results') + '</a>';
      } else if (!cats.length) {
        html = '<p class="search__empty">No pieces found for “' + esc(raw) + '”. Try “sofa”, “swing” or “lantern” — or <a class="link-underline" href="' + BASE + 'shop.html">browse the collection</a>.</p>';
      }
      results.innerHTML = html;
      status.textContent = found.length + (found.length === 1 ? ' piece' : ' pieces') + ' found';
    };
    input.addEventListener('input', debounce(render, 120));
  }

  /* ---------------------------------------------------------- selection */
  var SEL_KEY = 'vellora:selection';
  var selection = store.get(SEL_KEY, []).filter(function (it) { return it && BY_SLUG[it.s]; });
  var selList = $('[data-selection-list]');
  var selFoot = $('[data-selection-foot]');

  function isSaved(slug) { return selection.some(function (it) { return it.s === slug; }); }
  function currentFinish() {
    var checked = $('[data-finish-picker] input:checked');
    return checked ? checked.value : '';
  }
  function saveSelection() { store.set(SEL_KEY, selection); }

  function selectionMessage() {
    var lines = ['Hello Vellora, I would like a quote for my selection:', ''];
    var total = 0;
    selection.forEach(function (it, i) {
      var p = BY_SLUG[it.s];
      total += p.p;
      lines.push((i + 1) + '. ' + p.n + ' ' + p.t + (it.f ? ' (' + it.f + ')' : '') + (SITE.showPrices ? ' — ' + money(p.p) : ''));
      lines.push('   ' + SITE.url + '/products/' + p.s + '.html');
    });
    if (SITE.showPrices) lines.push('', 'Indicative total: ' + money(total));
    lines.push('', 'Could you share availability, delivery and customisation options?');
    return lines.join('\n');
  }

  function renderSelection() {
    var n = selection.length;
    $$('[data-selection-count]').forEach(function (el) {
      el.textContent = n;
      el.hidden = n === 0;
    });
    $$('[data-save]').forEach(function (btn) {
      var slug = btn.getAttribute('data-save');
      var on = isSaved(slug);
      btn.setAttribute('aria-pressed', String(on));
      var label = $('[data-save-label]', btn);
      if (label) label.textContent = on ? 'Saved to your selection' : 'Add to selection';
    });
    if (!selList) return;
    if (!n) {
      selList.innerHTML = '<div class="selection-empty">' + SVG.heart + '<p class="selection-empty__title">Your selection is empty</p>' +
        '<p>Tap the heart on any piece to save it here, then send us the list for a personalised quote.</p>' +
        '<a class="btn btn--outline" href="' + BASE + 'shop.html">Explore the collection</a></div>';
      selFoot.hidden = true;
      return;
    }
    var total = 0;
    selList.innerHTML = selection.map(function (it) {
      var p = BY_SLUG[it.s];
      total += p.p;
      return '<div class="selection-item">' +
        '<a class="selection-item__media" href="' + productUrl(p.s) + '" tabindex="-1" aria-hidden="true"><img src="' + imgUrl(p.i) + '" alt="" width="84" height="84" loading="lazy"></a>' +
        '<div><a class="selection-item__name" href="' + productUrl(p.s) + '">' + esc(p.n) + ' ' + esc(p.t) + '</a>' +
        (it.f ? '<span class="selection-item__meta">Finish: ' + esc(it.f) + '</span>' : '<span class="selection-item__meta">' + esc(CATALOG.categories[p.c]) + '</span>') +
        (SITE.showPrices ? '<span class="selection-item__price">' + money(p.p) + '</span>' : '') + '</div>' +
        '<button class="icon-btn" type="button" aria-label="Remove ' + esc(p.n + ' ' + p.t) + ' from your selection" data-remove-slug="' + p.s + '">' + SVG.trash + '</button>' +
        '</div>';
    }).join('');
    selFoot.hidden = false;
    var totalEl = $('[data-selection-total]');
    if (totalEl) {
      totalEl.textContent = SITE.showPrices ? money(total) : n + (n === 1 ? ' piece' : ' pieces');
      totalEl.previousElementSibling.textContent = SITE.showPrices ? 'Indicative total' : 'Your selection';
    }
    var msg = selectionMessage();
    var wa = $('[data-selection-whatsapp]');
    if (wa) wa.href = waUrl(msg);
    var em = $('[data-selection-email]');
    if (em) em.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Quote request — my Vellora selection') + '&body=' + encodeURIComponent(msg);
  }

  function toggleSaved(slug, finish) {
    var p = BY_SLUG[slug];
    if (!p) return;
    if (isSaved(slug)) {
      selection = selection.filter(function (it) { return it.s !== slug; });
      toast('Removed ' + p.n + ' ' + p.t + ' from your selection');
    } else {
      selection.push({ s: slug, f: finish || '' });
      toast('Saved ' + p.n + ' ' + p.t + ' to your selection', {
        label: 'View',
        onClick: function () { openDialog(document.getElementById('selection-drawer'), null); },
      });
      $$('[data-selection-count]').forEach(function (el) {
        el.classList.remove('is-bump');
        void el.offsetWidth;
        el.classList.add('is-bump');
      });
    }
    saveSelection();
    renderSelection();
  }

  document.addEventListener('click', function (e) {
    var save = e.target.closest('[data-save]');
    if (save) {
      e.preventDefault();
      var slug = save.getAttribute('data-save');
      toggleSaved(slug, document.querySelector('[data-product="' + slug + '"]') ? currentFinish() : '');
      return;
    }
    var remove = e.target.closest('[data-remove-slug]');
    if (remove) {
      var items = $$('[data-remove-slug]');
      var idx = items.indexOf(remove);
      selection = selection.filter(function (it) { return it.s !== remove.getAttribute('data-remove-slug'); });
      saveSelection();
      renderSelection();
      var next = $$('[data-remove-slug]')[Math.min(idx, selection.length - 1)];
      (next || $('#selection-drawer [data-drawer-close]')).focus();
    }
    if (e.target.closest('[data-selection-clear]')) {
      selection = [];
      saveSelection();
      renderSelection();
      var close = $('#selection-drawer [data-drawer-close]');
      if (close) close.focus();
    }
  });
  window.addEventListener('storage', function (e) {
    if (e.key === SEL_KEY) {
      selection = store.get(SEL_KEY, []).filter(function (it) { return it && BY_SLUG[it.s]; });
      renderSelection();
    }
  });
  renderSelection();

  /* ------------------------------------------------------------ reveals */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && reveals.length && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
    document.documentElement.classList.add('reveal-ready');
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* --------------------------------------------------------------- hero */
  $$('[data-hero]').forEach(function (hero) {
    var slides = $$('[data-slide]', hero);
    var dots = $$('[data-slide-to]', hero);
    var toggle = $('[data-hero-toggle]', hero);
    var index = 0;
    var userPaused = false;
    var focusPaused = false;
    var n = slides.length;
    if (reduceMotion || n < 2) hero.classList.add('is-static');

    function go(i) {
      if (i === index) return;
      slides[index].classList.remove('is-active');
      slides[index].inert = true;
      dots[index].removeAttribute('aria-current');
      index = (i + n) % n;
      slides[index].classList.add('is-active');
      slides[index].inert = false;
      dots[index].setAttribute('aria-current', 'true');
    }
    function update() {
      hero.classList.toggle('is-paused', userPaused || focusPaused);
      if (toggle) toggle.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
    hero.addEventListener('animationend', function (e) {
      if (e.animationName === 'progress' && !hero.classList.contains('is-static')) go(index + 1);
    });
    if (toggle) toggle.addEventListener('click', function () { userPaused = !userPaused; update(); });
    hero.addEventListener('focusin', function (e) {
      if (e.target.matches && e.target.matches(':focus-visible')) { focusPaused = true; update(); }
    });
    hero.addEventListener('focusout', function (e) {
      if (!hero.contains(e.relatedTarget)) { focusPaused = false; update(); }
    });
    // Swipe on touch screens.
    var sx = 0, sy = 0, tracking = false;
    hero.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  });

  /* -------------------------------------------------------------- rails */
  function initRail(rail) {
    var track = $('[data-rail-track]', rail);
    var prev = $('[data-rail-prev]', rail);
    var next = $('[data-rail-next]', rail);
    if (!track) return;
    var update = function () {
      var max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
    };
    var step = function () {
      var card = track.firstElementChild;
      if (!card) return track.clientWidth;
      var w = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      return Math.max(w, Math.floor(track.clientWidth / w) * w);
    };
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: behavior }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: behavior }); });
    track.addEventListener('scroll', rafThrottle(update), { passive: true });
    window.addEventListener('resize', debounce(update, 150));
    rail._update = update;
    update();
  }
  $$('[data-rail]').forEach(initRail);

  /* --------------------------------------------------------------- tabs */
  $$('[data-tabs]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) $$('[data-rail]', panel).forEach(function (r) { if (r._update) r._update(); });
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });

  /* --------------------------------------------------------- colourways */
  $$('[data-colourway]').forEach(function (root) {
    var imgs = $$('[data-colourway-img]', root);
    var current = $('[data-colourway-current]', root);
    $$('input[type="radio"]', root).forEach(function (input) {
      input.addEventListener('change', function () {
        var i = Number(input.value);
        imgs.forEach(function (img, k) {
          var on = k === i;
          img.classList.toggle('is-active', on);
          if (on) { img.alt = input.getAttribute('data-alt'); img.removeAttribute('aria-hidden'); }
          else { img.alt = ''; img.setAttribute('aria-hidden', 'true'); }
        });
        if (current) current.textContent = input.parentElement.querySelector('.swatch-option__label').textContent;
      });
    });
  });

  /* ----------------------------------------------------------- lightbox */
  var lb = $('[data-lightbox]');
  if (lb) {
    var lbImg = $('[data-lightbox-img]', lb);
    var lbCaption = $('[data-lightbox-caption]', lb);
    var lbLink = $('[data-lightbox-link]', lb);
    var lbCounter = $('[data-lightbox-counter]', lb);
    var lbPrev = $('[data-lightbox-prev]', lb);
    var lbNext = $('[data-lightbox-next]', lb);
    var lbItems = [];
    var lbIndex = 0;
    var showItem = function (i) {
      lbIndex = (i + lbItems.length) % lbItems.length;
      var it = lbItems[lbIndex];
      lbImg.src = it.src;
      lbImg.alt = it.alt;
      lbCaption.textContent = it.caption;
      if (it.link) {
        lbLink.hidden = false;
        lbLink.href = it.link;
        lbLink.setAttribute('aria-label', 'View the ' + it.linkLabel);
      } else {
        lbLink.hidden = true;
      }
      lbCounter.textContent = lbItems.length > 1 ? (lbIndex + 1) + ' / ' + lbItems.length : '';
      lbPrev.hidden = lbNext.hidden = lbItems.length < 2;
      // Preload neighbours.
      [lbIndex + 1, lbIndex - 1].forEach(function (k) {
        var nb = lbItems[(k + lbItems.length) % lbItems.length];
        if (nb) { var im = new Image(); im.src = nb.src; }
      });
    };
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lightbox-index]');
      if (!btn) return;
      var group = btn.closest('[data-lightbox-group], [data-gallery]') || document;
      var btns = $$('[data-lightbox-index]', group).filter(function (b) { return !b.closest('[hidden]'); });
      lbItems = btns.map(function (b) {
        var im = $('img', b);
        return {
          src: b.getAttribute('data-full') || im.getAttribute('data-full') || im.currentSrc || im.src,
          alt: im.alt,
          caption: b.getAttribute('data-caption') || im.alt,
          link: b.getAttribute('data-link'),
          linkLabel: b.getAttribute('data-link-label') || '',
        };
      });
      showItem(btns.indexOf(btn));
      openDialog(lb, btn);
    });
    lbPrev.addEventListener('click', function () { showItem(lbIndex - 1); });
    lbNext.addEventListener('click', function () { showItem(lbIndex + 1); });
    $('[data-lightbox-close]', lb).addEventListener('click', function () { closeDialog(lb); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); showItem(lbIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); showItem(lbIndex - 1); }
    });
    lb.addEventListener('click', function (e) {
      if (e.target.classList.contains('lightbox__figure')) closeDialog(lb);
    });
    var lx = 0;
    lb.addEventListener('touchstart', function (e) { lx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - lx;
      if (Math.abs(dx) > 50 && lbItems.length > 1) showItem(lbIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
    lb.addEventListener('close', function () { lbImg.removeAttribute('src'); });
  }

  /* --------------------------------------------------- product gallery */
  $$('[data-gallery]').forEach(function (g) {
    var track = $('[data-gallery-track]', g);
    var slides = $$('[data-gallery-slide]', g);
    var thumbs = $$('[data-gallery-to]', g);
    var prev = $('[data-gallery-prev]', g);
    var next = $('[data-gallery-next]', g);
    var cur = $('[data-gallery-current]', g);
    var index = 0;
    var goTo = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: behavior });
    };
    var update = function () {
      thumbs.forEach(function (t, k) {
        if (k === index) t.setAttribute('aria-current', 'true');
        else t.removeAttribute('aria-current');
      });
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === slides.length - 1;
      if (cur) cur.textContent = index + 1;
    };
    track.addEventListener('scroll', rafThrottle(function () {
      var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i !== index) { index = i; update(); }
    }), { passive: true });
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { goTo(k); }); });
    if (prev) prev.addEventListener('click', function () { goTo(index - 1); });
    if (next) next.addEventListener('click', function () { goTo(index + 1); });
    g.addEventListener('keydown', function (e) {
      if (!e.target.closest('.gallery__viewport')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    });
    window.addEventListener('resize', debounce(function () { track.scrollLeft = index * track.clientWidth; }, 120));
    update();
  });

  /* ------------------------------------------------------ product page */
  var product = $('[data-product]');
  if (product) {
    var slug = product.getAttribute('data-product');
    var waBase = product.getAttribute('data-wa-base');
    var waTemplate = product.getAttribute('data-wa-template');
    var finishLabel = $('[data-finish-label]', product);
    $$('[data-finish-picker] input', product).forEach(function (input) {
      input.addEventListener('change', function () {
        if (finishLabel) finishLabel.textContent = input.value;
        var href = waBase + encodeURIComponent(waTemplate.replace('{finish}', input.value));
        $$('[data-enquire]').forEach(function (a) { a.href = href; });
        selection.forEach(function (it) { if (it.s === slug) it.f = input.value; });
        saveSelection();
        renderSelection();
      });
    });

    // Sticky enquiry bar on small screens once the main buttons scroll away.
    var sticky = $('[data-sticky-cta]');
    var actions = $('[data-primary-actions]', product);
    if (sticky && actions && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var en = entries[0];
        var show = !en.isIntersecting && en.boundingClientRect.top < 0 && !desktop.matches;
        sticky.classList.toggle('is-visible', show);
        document.body.classList.toggle('has-sticky-cta', show);
      }).observe(actions);
    }

    // Recently viewed.
    var RECENT_KEY = 'vellora:recent';
    var recent = store.get(RECENT_KEY, []).filter(function (s) { return BY_SLUG[s] && s !== slug; });
    store.set(RECENT_KEY, [slug].concat(recent).slice(0, 12));
    var recentWrap = $('[data-recent]');
    var recentList = $('[data-recent-list]');
    if (recentWrap && recentList && recent.length) {
      recentList.innerHTML = recent.slice(0, 6).map(function (s) {
        var p = BY_SLUG[s];
        return '<a class="mini-card" href="' + productUrl(s) + '"><span class="mini-card__media"><img src="' + imgUrl(p.i) + '" alt="" width="480" height="480" loading="lazy"></span>' +
          '<span><span class="mini-card__name">' + esc(p.n) + '</span><span class="mini-card__type">' + esc(p.t) + (SITE.showPrices ? ' · ' + money(p.p) : '') + '</span></span></a>';
      }).join('');
      recentWrap.hidden = false;
    }
  }

  /* --------------------------------------------------------------- shop */
  var shop = $('[data-shop]');
  if (shop) (function () {
    var form = $('[data-filters]', shop);
    var home = $('[data-filter-home]', shop);
    var drawer = $('[data-filter-drawer]');
    var slot = drawer && $('[data-filter-slot]', drawer);
    var openBtn = $('[data-filter-open]', shop);
    var grid = $('[data-grid]', shop);
    var sortSel = $('[data-sort]', shop);
    var countEl = $('[data-result-count]', shop);
    var activeEl = $('[data-active-filters]', shop);
    var emptyEl = $('[data-empty]', shop);
    var moreWrap = $('[data-more-wrap]', shop);
    var moreBtn = $('[data-more]', shop);
    var progress = $('[data-progress]', shop);
    var bar = $('[data-progress-bar]', shop);
    var filterCount = $('[data-filter-count]', shop);
    var applyBtn = drawer && $('[data-filter-apply]', drawer);
    var PAGE = 24;
    var shown = PAGE;
    var query = '';
    var GROUPS = ['category', 'space', 'material', 'seats', 'price'];
    var SEATS = {
      '1-2': function (n) { return n >= 1 && n <= 2; },
      '3-4': function (n) { return n >= 3 && n <= 4; },
      '5-6': function (n) { return n >= 5 && n <= 6; },
      '7-plus': function (n) { return n >= 7; },
    };
    var PRICES = {
      'under-25k': function (n) { return n < 25000; },
      '25k-50k': function (n) { return n >= 25000 && n < 50000; },
      '50k-1l': function (n) { return n >= 50000 && n < 100000; },
      'over-1l': function (n) { return n >= 100000; },
    };
    var data = $$('[data-product-card]', grid).map(function (el) {
      return {
        el: el,
        category: el.getAttribute('data-category'),
        price: Number(el.getAttribute('data-price')),
        material: el.getAttribute('data-material'),
        seats: Number(el.getAttribute('data-seats')) || 0,
        spaces: (el.getAttribute('data-spaces') || '').split(' '),
        text: el.getAttribute('data-name') || '',
        order: Number(el.getAttribute('data-order')),
        name: ($('.card__link', el) || el).textContent.trim().toLowerCase(),
      };
    });

    var inputs = function (g) { return form ? $$('input[name="' + g + '"]', form) : []; };
    var selected = function () {
      var s = {};
      GROUPS.forEach(function (g) {
        s[g] = inputs(g).filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      });
      return s;
    };
    var inGroup = function (d, g, values) {
      if (!values.length) return true;
      switch (g) {
        case 'category': return values.indexOf(d.category) !== -1;
        case 'space': return values.some(function (v) { return d.spaces.indexOf(v) !== -1; });
        case 'material': return values.indexOf(d.material) !== -1;
        case 'seats': return d.seats > 0 && values.some(function (v) { return SEATS[v] && SEATS[v](d.seats); });
        case 'price': return values.some(function (v) { return PRICES[v] && PRICES[v](d.price); });
      }
      return true;
    };
    var matchesQuery = function (d) {
      if (!query) return true;
      return query.toLowerCase().split(/\s+/).filter(Boolean).every(function (t) { return d.text.indexOf(t) !== -1; });
    };
    var matches = function (d, s, except) {
      return matchesQuery(d) && GROUPS.every(function (g) { return g === except || inGroup(d, g, s[g]); });
    };
    var labelFor = function (input) { return $('.check__label', input.closest('.check')).textContent; };

    function apply(opts) {
      opts = opts || {};
      if (!opts.keepPage) shown = PAGE;
      var s = selected();
      var list = data.filter(function (d) { return matches(d, s); });
      var sort = sortSel ? sortSel.value : 'featured';
      list.sort(function (a, b) {
        if (sort === 'price-asc') return a.price - b.price || a.order - b.order;
        if (sort === 'price-desc') return b.price - a.price || a.order - b.order;
        if (sort === 'name') return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
        return a.order - b.order;
      });
      var visible = new Set(list);
      var frag = document.createDocumentFragment();
      list.forEach(function (d) { frag.appendChild(d.el); });
      data.forEach(function (d) { if (!visible.has(d)) frag.appendChild(d.el); });
      grid.appendChild(frag);
      data.forEach(function (d) { d.el.hidden = !visible.has(d); });
      list.forEach(function (d, i) { d.el.hidden = i >= shown; });

      // Faceted counts: how many results each option would give.
      GROUPS.forEach(function (g) {
        inputs(g).forEach(function (input) {
          var n = data.filter(function (d) { return matches(d, s, g) && inGroup(d, g, [input.value]); }).length;
          var c = $('[data-count]', input.closest('.check'));
          if (c) c.textContent = n;
          input.disabled = n === 0 && !input.checked;
        });
      });

      var total = list.length;
      countEl.innerHTML = '<strong>' + total + '</strong> ' + (total === 1 ? 'piece' : 'pieces') + (query ? ' for “' + esc(query) + '”' : '');
      emptyEl.hidden = total > 0;
      moreWrap.hidden = total <= shown;
      if (total > shown) {
        progress.textContent = 'Showing ' + shown + ' of ' + total + ' pieces';
        bar.style.setProperty('--p', Math.round((shown / total) * 100) + '%');
      }
      if (applyBtn) applyBtn.textContent = total ? 'Show ' + total + (total === 1 ? ' piece' : ' pieces') : 'No matches';

      // Active filter chips.
      var chips = [];
      GROUPS.forEach(function (g) {
        inputs(g).forEach(function (input) {
          if (input.checked) chips.push('<button class="active-chip" type="button" data-remove-filter="' + g + ':' + esc(input.value) + '" aria-label="Remove filter: ' + esc(labelFor(input)) + '">' + esc(labelFor(input)) + SVG.close + '</button>');
        });
      });
      if (query) chips.unshift('<button class="active-chip" type="button" data-remove-filter="q" aria-label="Remove search: ' + esc(query) + '">Search: “' + esc(query) + '”' + SVG.close + '</button>');
      var nActive = chips.length;
      activeEl.innerHTML = chips.join('') + (nActive > 1 ? '<button class="active-clear" type="button" data-filters-clear>Clear all</button>' : '');
      activeEl.hidden = nActive === 0;
      if (filterCount) {
        var nChecked = form ? $$('input:checked', form).length : 0;
        filterCount.textContent = nChecked;
        filterCount.hidden = nChecked === 0;
      }

      if (!opts.skipUrl) {
        var params = new URLSearchParams();
        GROUPS.forEach(function (g) { if (s[g].length) params.set(g, s[g].join(',')); });
        if (sort !== 'featured') params.set('sort', sort);
        if (query) params.set('q', query);
        var qs = params.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
      }
    }

    // Initial state from the URL (e.g. shop.html?space=poolside or ?q=swing).
    var params = new URLSearchParams(location.search);
    GROUPS.forEach(function (g) {
      var v = params.get(g);
      if (!v) return;
      var values = v.split(',');
      inputs(g).forEach(function (i) { if (values.indexOf(i.value) !== -1) i.checked = true; });
    });
    if (params.get('sort') && sortSel && $('option[value="' + params.get('sort') + '"]', sortSel)) sortSel.value = params.get('sort');
    query = (params.get('q') || '').trim().slice(0, 80);
    apply({ skipUrl: true });

    if (form) {
      form.addEventListener('change', function () { apply(); });
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      form.addEventListener('reset', function () { query = ''; setTimeout(function () { apply(); }, 0); });
    }
    if (sortSel) sortSel.addEventListener('change', function () { apply(); });
    if (moreBtn) moreBtn.addEventListener('click', function () { shown += PAGE; apply({ keepPage: true, skipUrl: true }); });
    document.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-remove-filter]');
      if (rm) {
        var key = rm.getAttribute('data-remove-filter');
        if (key === 'q') query = '';
        else {
          var parts = key.split(':');
          inputs(parts[0]).forEach(function (i) { if (i.value === parts[1]) i.checked = false; });
        }
        apply();
        // Keep keyboard focus nearby: the next chip, else the filters themselves.
        var first = $('[data-remove-filter]', activeEl);
        var fallback = desktop.matches ? form && $('input:not(:disabled)', form) : openBtn;
        var target = first || fallback || sortSel;
        if (target) target.focus();
        return;
      }
      if (e.target.closest('[data-filters-clear]') && !(e.target.type === 'reset')) {
        if (form) form.reset();
        query = '';
        apply();
      }
    });
    if (openBtn && drawer && slot && form) {
      openBtn.addEventListener('click', function () {
        slot.appendChild(form);
        openDialog(drawer, openBtn);
      });
      drawer.addEventListener('close', function () { home.appendChild(form); });
      desktop.addEventListener('change', function (e) { if (e.matches) closeDialog(drawer); });
    }
  })();

  /* -------------------------------------------------------- inspiration */
  $$('[data-inspo]').forEach(function (root) {
    var btns = $$('[data-inspo-filter]', root);
    var items = $$('.masonry__item', root);
    var status = $('[data-inspo-status]', root);
    function set(space, push) {
      var n = 0;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-inspo-filter') === space)); });
      items.forEach(function (it) {
        var show = space === 'all' || it.getAttribute('data-space') === space;
        it.hidden = !show;
        if (show) { n++; it.classList.add('is-in'); }
      });
      status.textContent = 'Showing ' + n + (n === 1 ? ' image' : ' images');
      if (push) history.replaceState(null, '', location.pathname + (space === 'all' ? '' : '?space=' + space));
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-inspo-filter'), true); }); });
    var initial = new URLSearchParams(location.search).get('space');
    if (initial && btns.some(function (b) { return b.getAttribute('data-inspo-filter') === initial; })) set(initial, false);
  });

  /* ---------------------------------------------------- saved enquiries */
  // When Supabase is set up (site.json → supabase), each form enquiry is also
  // stored in the project's vellora.enquiries table through one insert-only
  // function. WhatsApp and email work the same whether or not this succeeds.
  function saveEnquiry(data) {
    var sb = SITE.supabase;
    if (!sb || !sb.url || !sb.key || !window.fetch) return;
    var headers = { 'Content-Type': 'application/json', apikey: sb.key };
    if (sb.key.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + sb.key; // legacy anon key (a JWT)
    var body = JSON.stringify(data);
    var send = function (keepalive) {
      return fetch(sb.url + '/rest/v1/rpc/vellora_submit_enquiry', {
        method: 'POST', headers: headers, body: body, credentials: 'omit', keepalive: keepalive,
      });
    };
    // keepalive lets the request finish if the page is left; retry without it where it isn't supported.
    send(true)
      .catch(function () { return send(false); })
      .then(function (res) {
        if (res && !res.ok && window.console) console.warn('Vellora: the enquiry copy was not saved (' + res.status + ').');
      })
      .catch(function () {});
  }

  /* -------------------------------------------------------------- forms */
  $$('[data-enquiry]').forEach(function (form) {
    var summary = $('[data-error-summary]', form);
    var topic = form.getAttribute('data-topic') === 'bespoke' ? 'Bespoke enquiry' : 'Enquiry';
    var field = function (name) { return form.elements[name]; };
    var slug = new URLSearchParams(location.search).get('product');
    var ta = $('[data-prefill-message]', form);
    if (slug && BY_SLUG[slug] && ta && !ta.value) ta.value = 'I am interested in the ' + BY_SLUG[slug].n + ' ' + BY_SLUG[slug].t + '. ';

    var rules = {
      name: function (v) { return v.trim() ? '' : 'Enter your name'; },
      phone: function (v) { return v.replace(/\D/g, '').length >= 7 ? '' : 'Enter a phone or WhatsApp number we can reach you on'; },
      email: function (v) { return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter a valid email address, like name@example.com'; },
      message: function (v) { return v.trim().length >= 3 ? '' : 'Tell us a little about what you are looking for'; },
    };
    function check(name) {
      var el = field(name);
      var msg = rules[name](el.value);
      var out = $('[data-error-for="' + name + '"]', form);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (out) out.textContent = msg;
      return msg;
    }
    Object.keys(rules).forEach(function (name) {
      var el = field(name);
      el.addEventListener('blur', function () { if (el.getAttribute('aria-invalid') === 'true' || el.value) check(name); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(name); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errors = Object.keys(rules).map(function (name) { return { name: name, msg: check(name) }; }).filter(function (x) { return x.msg; });
      if (errors.length) {
        $('ul', summary).innerHTML = errors.map(function (x) {
          return '<li><a href="#' + field(x.name).id + '">' + esc(x.msg) + '</a></li>';
        }).join('');
        summary.hidden = false;
        summary.focus();
        return;
      }
      summary.hidden = true;
      var v = function (n) { return (field(n).value || '').trim(); };
      var lines = ['Hello Vellora,', '', v('message'), '', 'Name: ' + v('name'), 'Phone: ' + v('phone')];
      if (v('email')) lines.push('Email: ' + v('email'));
      if (v('city')) lines.push('City: ' + v('city'));
      if (v('space')) lines.push('Project: ' + v('space'));
      lines.push('', '(' + topic + ' from ' + SITE.url.replace(/^https?:\/\//, '') + ')');
      var text = lines.join('\n');
      var via = e.submitter && e.submitter.value === 'email' ? 'email' : 'whatsapp';
      var trap = field('website'); // hidden spam trap: people never fill it in
      if (!trap || !trap.value) {
        saveEnquiry({
          p_name: v('name'),
          p_phone: v('phone'),
          p_email: v('email'),
          p_city: v('city'),
          p_project: v('space'),
          p_message: v('message'),
          p_topic: form.getAttribute('data-topic') || 'consultation',
          p_channel: via,
          p_product: slug && BY_SLUG[slug] ? slug : null,
          p_page: location.protocol === 'file:' ? null : location.host + location.pathname,
        });
      }
      if (via === 'whatsapp') {
        window.open(waUrl(text), '_blank', 'noopener');
        toast('Your message is ready in WhatsApp — press send to reach us.');
      } else {
        location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent(topic + ' from ' + v('name')) + '&body=' + encodeURIComponent(text);
        toast('Your message is ready in your email app — press send to reach us.');
      }
    });
    summary.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      var target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) target.focus();
    });
  });
})();
