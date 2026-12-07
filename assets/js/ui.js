/* ui.js — menü (sheet), carousel, öğretmen listesi, footer akordeonu, yukarı çık düğmesi. Bağımlılık yok. */
(function () {
  'use strict';
  var uiSrc = document.currentScript && document.currentScript.src;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Öğretmenin sınıfı: bir kez seçilir; ürünler, temalar, arama ve form aynı sınıfla açılır */
  var GRADE_KEY = 'damlaokul:sinif';
  window.DamlaGrade = {
    get: function () {
      try { var g = localStorage.getItem(GRADE_KEY); return /^[0-8]$/.test(g || '') ? g : null; } catch (e) { return null; }
    },
    set: function (grade) {
      try { if (grade === null || grade === '') localStorage.removeItem(GRADE_KEY); else localStorage.setItem(GRADE_KEY, String(grade)); } catch (e) { /* depolama kapalı */ }
      document.dispatchEvent(new Event('damlaokul:sinif'));
    },
    label: function (grade) { return String(grade) === '0' ? 'Okul öncesi' : grade + '. sınıf'; }
  };

  /* Dialog: [data-dialog-open="id"], [data-dialog-close], arka plana tıklayınca kapan */
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-dialog-open]');
    if (opener) {
      var dialog = document.getElementById(opener.getAttribute('data-dialog-open'));
      if (dialog && !dialog.open) dialog.showModal();
      return;
    }
    if (e.target.closest('[data-dialog-close]')) {
      e.target.closest('dialog').close();
      return;
    }
    if (e.target.nodeName === 'DIALOG') {
      var r = e.target.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) e.target.close();
      return;
    }
    // Menüde aynı sayfaya (#filtre) giden bağlantı paneli kapatsın
    var link = e.target.closest('dialog.sheet a');
    if (link) link.closest('dialog').close();
  });

  /* Header gölgesi + yukarı çık */
  var header = document.querySelector('.site-header');
  var fab = document.getElementById('scroll-fab');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 4);
    if (fab) fab.hidden = window.scrollY < window.innerHeight * 1.5;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (fab) fab.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });

  /* Footer: mobilde akordeon, geniş ekranda hep açık */
  var wide = window.matchMedia('(min-width: 768px)');
  function syncFooter() {
    $$('.site-footer details').forEach(function (d) {
      d.open = wide.matches;
      d.querySelector('summary').tabIndex = wide.matches ? -1 : 0;
    });
  }
  wide.addEventListener('change', syncFooter);
  syncFooter();

  /* Carousel */
  function initCarousel(root) {
    var track = root.querySelector('.carousel__track');
    if (!track || !track.children.length) return;
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var dots = root.querySelector('[data-carousel-dots]');
    var slides = Array.prototype.slice.call(track.children);
    var dotButtons = [];
    var loop = root.hasAttribute('data-carousel-autoplay');

    function scrollTo(left) {
      track.scrollTo({ left: left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
    function current() { return Math.round(track.scrollLeft / (slides[0].offsetWidth || 1)); }
    function goTo(i) { scrollTo(slides[(i + slides.length) % slides.length].offsetLeft - slides[0].offsetLeft); }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      if (prev && !loop) prev.disabled = track.scrollLeft <= 2;
      if (next && !loop) next.disabled = track.scrollLeft >= max;
      dotButtons.forEach(function (d, i) {
        if (i === current()) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }

    function step(dir) {
      stop();
      if (loop) goTo(current() + dir); else scrollTo(track.scrollLeft + dir * track.clientWidth * 0.9);
    }
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
    if (dots && slides.length > 1) {
      dotButtons = slides.map(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hero-slider__dot';
        b.setAttribute('aria-label', (i + 1) + '. görsele git');
        b.addEventListener('click', function () { stop(); goTo(i); });
        dots.appendChild(b);
        return b;
      });
    }

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();

    /* Fareyle tutup sürükleme (dokunmatikte tarayıcının kendi kaydırması çalışır) */
    var drag = null;
    var dragged = false;
    var snapTimer = null;
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    track.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, index: current() };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) < 6) return;
      if (!dragged) {
        dragged = true;
        stop();
        clearTimeout(snapTimer);
        track.classList.add('is-dragging');
      }
      track.scrollLeft = drag.left - dx;
    });
    function endDrag(e) {
      if (!drag) return;
      var start = drag;
      drag = null;
      if (!dragged) return;
      var dx = e.clientX - start.x;
      var target = current();
      if (target === start.index && Math.abs(dx) > 40) target += dx < 0 ? 1 : -1;
      goTo(Math.max(0, Math.min(slides.length - 1, target)));
      // Yapışma hemen açılırsa yumuşak geçiş yerine sıçrama olur
      snapTimer = setTimeout(function () { track.classList.remove('is-dragging'); }, 600);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
    }, true);

    /* Otomatik geçiş: ilk dokunuşta durur; imleç/odak üstündeyken ve görünmezken bekler */
    var delay = parseInt(root.getAttribute('data-carousel-autoplay'), 10);
    var timer = null;
    var paused = false;
    var visible = true;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    if (delay && slides.length > 1 && !reducedMotion.matches) {
      timer = setInterval(function () {
        if (!paused && visible && !document.hidden) goTo(current() + 1);
      }, delay);
      root.addEventListener('pointerenter', function () { paused = true; });
      root.addEventListener('pointerleave', function () { paused = false; });
      root.addEventListener('focusin', function () { paused = true; });
      root.addEventListener('focusout', function () { paused = false; });
      track.addEventListener('touchstart', stop, { passive: true });
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { threshold: 0.4 }).observe(root);
    }
  }
  $$('[data-carousel]').forEach(initCarousel);

  /* Öğretmen listesi: "Listeme ekle" düğmeleri /ogretmen sihirbazının kaydına yazar (aynı localStorage anahtarı) */
  var LIST_KEY = 'damlaokul:ogretmen-wizard';
  var toastTimer = null;
  function readWizard() {
    try { return JSON.parse(localStorage.getItem(LIST_KEY)) || {}; } catch (e) { return {}; }
  }
  function syncList() {
    var list = readWizard().list || [];
    var slugs = {};
    list.forEach(function (i) { slugs[i.slug] = true; });
    $$('[data-list-toggle]').forEach(function (b) {
      var on = !!slugs[b.getAttribute('data-list-toggle')];
      var label = on ? 'Listemden çıkar' : 'Listeme ekle';
      var text = b.querySelector('span');
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('i').className = 'fas ' + (on ? 'fa-check' : 'fa-plus');
      if (text) text.textContent = on ? 'Listemde' : 'Listeme ekle';
      else { b.title = label; b.setAttribute('aria-label', label + ': ' + b.getAttribute('data-title')); }
    });
    $$('[data-list-all]').forEach(function (b) {
      var text = b.querySelector('span');
      var done = !$$('[data-list-toggle][aria-pressed="false"]', b.closest('[data-list-group]')).length;
      if (!b.dataset.label) b.dataset.label = text.textContent;
      b.disabled = done;
      text.textContent = done ? 'Hepsi listenizde' : b.dataset.label;
    });
    $$('[data-list-count]').forEach(function (c) {
      c.hidden = !list.length;
      c.textContent = list.length;
      c.setAttribute('aria-label', 'listede ' + list.length + ' kitap');
    });
  }
  function listItem(b) {
    return { slug: b.getAttribute('data-list-toggle'), title: b.getAttribute('data-title'), ean: b.getAttribute('data-ean'), genre: b.getAttribute('data-genre'), cover: '' };
  }
  function saveWizard(state) {
    if (!state.version) state.version = 5;
    try { localStorage.setItem(LIST_KEY, JSON.stringify(state)); } catch (err) { return false; }
    syncList();
    return true;
  }
  // Kapak, görünen sayaca (header ya da alt çubuk) uçar
  function flyToList(button) {
    var target = $$('[data-list-count]').filter(function (c) { return c.offsetParent !== null || c.getClientRects().length; })[0];
    var card = button.closest('.book-card, .bundle-item, .offer-series li, .book-page');
    var img = card && card.querySelector('img');
    if (!target || !img || !img.animate || reducedMotion.matches) return;
    var from = img.getBoundingClientRect();
    var to = target.getBoundingClientRect();
    var copy = new Image();
    copy.src = img.currentSrc || img.src;
    copy.alt = '';
    copy.className = 'list-fly';
    copy.style.cssText = 'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width + 'px;height:' + from.height + 'px';
    document.body.appendChild(copy);
    var dx = to.left + to.width / 2 - from.left - from.width / 2;
    var dy = to.top + to.height / 2 - from.top - from.height / 2;
    copy.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(' + dx * 0.4 + 'px,' + (dy * 0.4 - 60) + 'px) scale(.6) rotate(-8deg)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.06) rotate(12deg)', opacity: 0.4 }
    ], { duration: 650, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () {
      copy.remove();
      target.classList.remove('is-pop');
      void target.offsetWidth;
      target.classList.add('is-pop');
    };
  }
  function toast(message) {
    var el = document.getElementById('list-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'list-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message + ' ';
    var a = document.createElement('a');
    a.href = document.querySelector('.site-header__cta').href;
    a.textContent = 'Listeyi aç';
    el.appendChild(a);
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 4000);
  }
  document.addEventListener('click', function (e) {
    var all = e.target.closest('[data-list-all]');
    var b = all || e.target.closest('[data-list-toggle]');
    if (!b) return;
    var state = readWizard();
    if (all) {
      var missing = $$('[data-list-toggle][aria-pressed="false"]', all.closest('[data-list-group]'));
      state.list = (state.list || []).concat(missing.map(listItem));
      if (!saveWizard(state)) return;
      if (missing[0]) flyToList(missing[0]);
      toast(missing.length + ' kitap listeye eklendi.');
      return;
    }
    var slug = b.getAttribute('data-list-toggle');
    var list = state.list || [];
    var rest = list.filter(function (i) { return i.slug !== slug; });
    var added = rest.length === list.length;
    if (added) rest.push(listItem(b));
    state.list = rest;
    if (!saveWizard(state)) return;
    if (added) flyToList(b);
    toast(added ? 'Listeye eklendi.' : 'Listeden çıkarıldı.');
  });
  document.addEventListener('damlaokul:list', syncList);
  window.addEventListener('storage', syncList);
  window.addEventListener('pageshow', syncList);
  syncList();

  /* 3B sahneler: three.js yalnız sahne görünmeye yaklaşınca iner. Veri tasarrufunda ve WebGL yoksa CSS gezegeni kalır */
  var saveData = navigator.connection && navigator.connection.saveData;
  if ('IntersectionObserver' in window && 'ResizeObserver' in window && !saveData && uiSrc) {
    var scenes = $$('[data-scene]');
    // Sayfa başlığındaki gezegen yalnız geniş ekranda görünür; hareket istenmiyorsa CSS hâli yeter
    if (window.matchMedia('(min-width: 768px)').matches && !reducedMotion.matches) $$('.page-header').forEach(function (h) {
      var box = document.createElement('div');
      box.className = 'page-header__planet';
      box.setAttribute('data-scene', 'planet');
      box.setAttribute('aria-hidden', 'true');
      h.appendChild(box);
      scenes.push(box);
    });
    var sceneObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sceneObserver.unobserve(entry.target);
        var el = entry.target;
        import(uiSrc.replace(/ui\.js/, 'space3d.js')).then(function (m) {
          if (el.dataset.scene === 'books') m.mountBooks(el, JSON.parse(el.querySelector('script').textContent));
          else m.mountPlanet(el);
          (el.closest('.page-header') || el).classList.add('has-3d');
        }).catch(function () { /* WebGL yok ya da dosya inmedi: CSS gezegeni kalır */ });
      });
    }, { rootMargin: '150px' });
    var watchScenes = function () { scenes.forEach(function (el) { sceneObserver.observe(el); }); };
    var whenIdle = function () { (window.requestIdleCallback || setTimeout)(watchScenes, window.requestIdleCallback ? { timeout: 1500 } : 200); };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle);
  }

  /* Çevresi boş kapak şablonu (400×452, 400×454): biraz yakınlaştır */
  function markCover(img) {
    var ratio = img.naturalWidth / img.naturalHeight;
    if (ratio > 0.875 && ratio < 0.89 && /\/images\/ean\//.test(img.currentSrc || img.src)) img.classList.add('is-padded-cover');
  }
  document.addEventListener('load', function (e) { if (e.target.tagName === 'IMG') markCover(e.target); }, true);
  $$('img').forEach(function (img) { if (img.complete) markCover(img); });

  /* Kartlarda imleci izleyen ışık */
  if (window.matchMedia('(hover: hover)').matches) document.addEventListener('pointermove', function (e) {
    var card = e.target.closest && e.target.closest('.book-card, .tema-card');
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - r.left + 'px');
    card.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true });

  /* Sayfa geçişi: tıklanan kapak ürün sayfasındaki kapağa dönüşsün. Ad sayfada tek olmalı, yoksa geçiş iptal olur */
  var morphing = [];
  function clearMorph() {
    morphing.forEach(function (el) { el.style.viewTransitionName = ''; });
    morphing = [];
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.book-card__link');
    var img = link && link.querySelector('img');
    if (!img || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    clearMorph();
    var own = document.querySelector('.book-page__cover img');
    if (own) { own.style.viewTransitionName = 'none'; morphing.push(own); }
    img.style.viewTransitionName = 'book-cover';
    morphing.push(img);
  });
  window.addEventListener('pageshow', clearMorph);
})();
