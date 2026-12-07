/* search.js — arama paneli (search-lunr.html). lunr.js ve indeks panel ilk açılınca iner. */
(function () {
  'use strict';
  var dialog = document.getElementById('lunrsearchresults');
  if (!dialog) return;
  var input = document.getElementById('spotlight-input');
  var listEl = document.getElementById('command-list');
  var statusEl = document.getElementById('command-status');
  var gradesEl = document.getElementById('command-grades');
  var base = dialog.dataset.base;
  var RECENT_KEY = 'damlaokul:aramalar';
  var MAX_BOOKS = 60;

  var data = null;      // { documents, pages, themes, authors }
  var idx = null;
  var vocabulary = {};  // sade yazım → { text: görünen yazım, n: kaç kayıtta geçtiği }
  var loading = null;
  var activeIndex = -1;
  var allGrades = false; // "diğer sınıfları da göster" seçildi
  var shownQuery = '';

  /* --- Metin --- */
  // Türkçe harfleri sadeleştir: "zamanın kapıları", "ZAMANIN KAPILARI" ve "zamanin kapilari" aynı sonucu versin.
  // Harf sayısı değişmez; vurgulama ve metinden sınıfı çıkarma buna dayanır.
  var FOLD = { 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
  function fold(value) {
    return String(value == null ? '' : value).toLocaleLowerCase('tr').replace(/[ışğüöçâîû]/g, function (c) { return FOLD[c]; });
  }
  function wordsOf(value) { return fold(value).split(/[^a-z0-9]+/).filter(Boolean); }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }
  function highlight(text, words) {
    text = String(text).trim();
    var folded = fold(text);
    if (!words.length || folded.length !== text.length) return escapeHtml(text);
    var re = new RegExp('(^|[^a-z0-9])(' + words.slice().sort(function (a, b) { return b.length - a.length; }).join('|') + ')', 'g');
    var html = '';
    var last = 0;
    var m;
    while ((m = re.exec(folded))) {
      var start = m.index + m[1].length;
      html += escapeHtml(text.slice(last, start)) + '<mark>' + escapeHtml(text.slice(start, start + m[2].length)) + '</mark>';
      last = start + m[2].length;
      re.lastIndex = last;
    }
    return html + escapeHtml(text.slice(last));
  }

  /* --- Sorguyu anlama: "3. sınıf matematik" → sınıf 3 + "matematik" --- */
  var ORDINALS = ['birinci', 'ikinci', 'ucuncu', 'dorduncu', 'besinci', 'altinci', 'yedinci', 'sekizinci'];
  var GRADE_PATTERNS = [
    // "3. s", "3 sını", "3.sınıf", "3-4. sınıflar"
    { re: /(^|[^a-z0-9])([1-8])(?:\s*[-,\/]\s*([1-8]))?\s*\.?\s*s(?:i(?:n(?:i(?:f[a-z]*)?)?)?)?(?![a-z0-9])/, grades: function (m) { return m[3] ? range(+m[2], +m[3]) : [m[2]]; } },
    { re: new RegExp('(^|[^a-z0-9])(' + ORDINALS.join('|') + ')\\s+sinif[a-z]*'), grades: function (m) { return [String(ORDINALS.indexOf(m[2]) + 1)]; } },
    { re: /(^|[^a-z0-9])(?:okul\s*oncesi|ana\s*sinifi|ana\s*okulu)(?![a-z0-9])/, grades: function () { return ['0']; } },
    { re: /(^|[^a-z0-9])ilkokul(?![a-z0-9])/, grades: function () { return range(1, 4); } },
    { re: /(^|[^a-z0-9])ortaokul(?![a-z0-9])/, grades: function () { return range(5, 8); } }
  ];
  var GENRE_PATTERNS = [
    { re: /(^|[^a-z0-9])hikaye(?:ler|leri)?(?:\s+kitap?b?(?:i|lari|lar)?)?(?![a-z0-9])/, genre: 'story' },
    { re: /(^|[^a-z0-9])egitim(?:\s+(?:seti?|setleri|kitabi|kitaplari))?(?![a-z0-9])/, genre: 'education' },
    { re: /(^|[^a-z0-9])paket(?:i|ler|leri)?(?![a-z0-9])/, genre: 'bundle' }
  ];
  function range(a, b) {
    var out = [];
    for (var i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(String(i));
    return out;
  }
  function cut(text, m) { return text.slice(0, m.index + m[1].length) + ' ' + text.slice(m.index + m[0].length); }
  function parseQuery(raw) {
    var q = { raw: raw, text: raw, grades: null, genre: null };
    GRADE_PATTERNS.some(function (p) {
      var m = p.re.exec(fold(q.text));
      if (!m) return false;
      q.grades = p.grades(m);
      q.text = cut(q.text, m);
      return true;
    });
    q.withoutGrade = q.text.replace(/\s+/g, ' ').trim();
    GENRE_PATTERNS.some(function (p) {
      var m = p.re.exec(fold(q.text));
      if (!m) return false;
      q.genre = p.genre;
      q.text = cut(q.text, m);
      return true;
    });
    q.words = wordsOf(q.text);
    return q;
  }

  /* --- İndeks --- */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  function learn(value) {
    String(value || '').split(/[^0-9A-Za-zÇĞİÖŞÜçğıöşüâîûÂÎÛ]+/).forEach(function (w) {
      var key = fold(w);
      if (key.length < 4 || /\d/.test(key)) return;
      if (!vocabulary[key]) vocabulary[key] = { text: w.toLocaleLowerCase('tr'), n: 0 };
      vocabulary[key].n += 1;
    });
  }
  function prepare(json) {
    data = json;
    var byEan = {};
    data.documents.forEach(function (d) {
      d.type = d.genre === 'Paket' ? 'bundle' : d.genre === 'Eğitim' ? 'education' : 'story';
      d.gradeList = String(d.grades || '').split(', ').filter(Boolean);
      d.phrase = ' ' + wordsOf(d.title).join(' ');
      if (d.type !== 'bundle') byEan[d.ean] = d;
      [d.title, d.authors, d.categories, d.anatema, d.degerler, d.tags].forEach(learn);
    });
    // Paketin sınıfı: adındaki sınıf, yoksa içindeki kitapların sınıfları
    data.documents.forEach(function (d) {
      if (d.type !== 'bundle' || d.gradeList.length) return;
      var m = /([1-8]) sinif/.exec(d.phrase);
      if (m) { d.gradeList = [m[1]]; return; }
      if (d.phrase.indexOf(' ortaokul') !== -1) { d.gradeList = range(5, 8); return; }
      var seen = {};
      String(d.ean).split(' ').forEach(function (ean) { if (byEan[ean]) byEan[ean].gradeList.forEach(function (g) { seen[g] = true; }); });
      d.gradeList = Object.keys(seen).sort();
    });
    ['pages', 'themes', 'authors'].forEach(function (key) {
      data[key].forEach(function (p) {
        learn(p.title + ' ' + (p.words || ''));
        p.search = wordsOf(p.title + ' ' + (p.words || ''));
      });
    });

    idx = lunr(function () {
      // İngilizce kök bulucu ve durak kelimeler Türkçe metinde yanlış eşleşme üretir
      this.pipeline.remove(lunr.stemmer);
      this.pipeline.remove(lunr.stopWordFilter);
      this.searchPipeline.remove(lunr.stemmer);
      var boosts = { title: 10, ean: 12, authors: 5, categories: 3, unite: 3, anatema: 2, kazanim: 2, beceriler: 2, tags: 2, degerler: 1, body: 1 };
      this.ref('id');
      Object.keys(boosts).forEach(function (f) { this.field(f, { boost: boosts[f] }); }, this);
      data.documents.forEach(function (doc) {
        var folded = { id: doc.id };
        // lunr yalnız boşluk ve tireden böler; noktalama kelimeye yapışmasın
        Object.keys(boosts).forEach(function (f) { folded[f] = wordsOf(doc[f]).join(' '); });
        this.add(folded);
      }, this);
    });
  }
  function ensureReady() {
    if (idx) return Promise.resolve();
    if (!loading) {
      loading = Promise.all([
        window.lunr ? null : loadScript(dialog.dataset.lunr),
        fetch(dialog.dataset.index).then(function (res) {
          if (!res.ok) throw new Error('Arama indeksi yüklenemedi');
          return res.json();
        })
      ]).then(function (r) { prepare(r[1]); }).finally(function () { loading = null; });
    }
    return loading;
  }

  /* --- Yazım düzeltme --- */
  // Harf ekleme, silme, değiştirme ve yan yana iki harfin yer değiştirmesi 1 sayılır
  function distance(a, b) {
    var prev2, prev = [], row, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      row = [i];
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
      }
      prev2 = prev;
      prev = row;
    }
    return prev[b.length];
  }
  function closeWords(word, limit) {
    return Object.keys(vocabulary).map(function (key) {
      var full = distance(word, key);
      // Kelime henüz yarımsa baş tarafıyla karşılaştır
      var part = key.length > word.length ? distance(word, key.slice(0, word.length)) + 0.5 : full;
      return { key: key, d: Math.min(full, part) };
    }).filter(function (c) { return c.d <= limit; })
      .sort(function (a, b) { return a.d - b.d || vocabulary[b.key].n - vocabulary[a.key].n; })
      .map(function (c) { return c.key; });
  }

  /* --- Arama --- */
  function matchExtras(items, words) {
    if (!words.length || words.join('').length < 3) return [];
    return items.filter(function (p) {
      return words.every(function (w) {
        return p.search.some(function (s) { return s.indexOf(w) === 0 || (s.length >= 5 && w.indexOf(s) === 0); });
      });
    });
  }
  function lunrHits(word) { return idx.search(word + '*'); }
  function matchDocs(words) {
    var scores = {};
    words.forEach(function (w) {
      lunrHits(w).forEach(function (r) {
        var hit = scores[r.ref] || (scores[r.ref] = { doc: data.documents[r.ref], score: 0, words: 0 });
        hit.score += r.score;
        hit.words += 1;
      });
    });
    var hits = Object.keys(scores).map(function (ref) { return scores[ref]; });
    var complete = hits.filter(function (h) { return h.words === words.length; });
    return { hits: complete.length ? complete : hits, complete: complete.length > 0 };
  }
  function ofGenre(doc, genre) {
    if (!genre || doc.type === genre) return true;
    if (doc.type !== 'bundle') return false;
    return (doc.phrase.indexOf(' hikaye') !== -1) === (genre === 'story');
  }
  function inGrades(doc, grades) {
    return !grades || grades.some(function (g) { return doc.gradeList.indexOf(g) !== -1; });
  }

  function search(raw) {
    var q = parseQuery(raw);
    var result = { query: q, words: q.words, corrected: null, pages: [], themes: [], authors: [], docs: [], other: 0, partial: false };

    // Barkod: sınıf süzgeci uygulanmaz
    var digits = raw.replace(/[\s-]/g, '');
    if (/^\d{4,}$/.test(digits)) {
      result.docs = data.documents.filter(function (d) { return String(d.ean).indexOf(digits) !== -1; })
        .sort(function (a, b) { return (b.ean === digits) - (a.ean === digits); });
      if (result.docs.length) return result;
    }

    // Hiçbir yerde geçmeyen kelimeyi en yakın bilinen kelimeyle değiştir
    var fixed = false;
    var extras = data.pages.concat(data.themes, data.authors);
    var words = q.words.map(function (w) {
      if (w.length < 4 || /\d/.test(w) || lunrHits(w).length || matchExtras(extras, [w]).length) return w;
      var best = closeWords(w, w.length >= 7 ? 2 : 1)[0];
      if (!best) return w;
      fixed = true;
      return best;
    });
    if (fixed) result.corrected = words.map(function (w) { return vocabulary[w] ? vocabulary[w].text : w; }).join(' ');
    result.words = words;

    // Sayfa adları "paket", "okul öncesi" gibi sözcükleri içerebilir: sayfalarda sorgunun tamamı aranır
    var allWords = fixed ? words : wordsOf(raw);
    result.pages = matchExtras(data.pages, allWords).slice(0, 3);
    result.themes = matchExtras(data.themes, words).slice(0, 3);
    result.authors = matchExtras(data.authors, words).slice(0, 3);
    var hasExtras = result.pages.length + result.themes.length + result.authors.length > 0;

    var found;
    if (words.length) found = matchDocs(words);
    else found = { hits: data.documents.map(function (d) { return { doc: d, score: 0 }; }), complete: true };
    // Sayfa bulunduysa kelimelerin yalnız birini içeren kitaplar gürültüdür
    if (!found.complete && hasExtras) found.hits = [];
    result.partial = !found.complete;

    var phrase = ' ' + words.join(' ');
    var literal = ' ' + wordsOf(raw).join(' ');
    var hits = found.hits.filter(function (h) {
      h.literal = h.doc.phrase.indexOf(literal) !== -1 ? 1 : 0;
      h.inTitle = words.length && h.doc.phrase.indexOf(phrase) !== -1 ? 1 : 0;
      // Adı yazılanla aynı olan kitap, tür sözcüğü yüzünden elenmesin ("Etik Değerler Eğitim Seti" hikâyedir)
      return h.literal || ofGenre(h.doc, q.genre);
    }).sort(function (a, b) { return b.literal - a.literal || b.inTitle - a.inTitle || b.score - a.score; });

    var remembered = DamlaGrade.get();
    var grades = q.grades || (remembered !== null && !allGrades ? [remembered] : null);
    var fit = hits.filter(function (h) { return inGrades(h.doc, grades); });
    result.grades = grades;
    result.other = hits.length - fit.length;
    // Seçili sınıfta yoksa boş ekran yerine diğer sınıflar gösterilir
    if (!fit.length && hits.length) { fit = hits; result.fallback = true; result.other = 0; }
    result.docs = fit.map(function (h) { return h.doc; });
    result.bundlesFirst = !words.length || fit.some(function (h) { return h.doc.type === 'bundle' && (h.literal || h.inTitle); });
    return result;
  }

  /* --- Görünüm --- */
  var itemId = 0;
  function option(html, attrs, tag) {
    return '<' + (tag || 'a') + ' class="command__item" role="option" tabindex="-1" aria-selected="false" id="command-item-' + (itemId++) + '" ' + attrs + '>' + html + '</' + (tag || 'a') + '>';
  }
  function group(title, rows) {
    return rows.length ? '<li role="presentation" class="command__heading">' + title + '</li>' + rows.join('') : '';
  }
  function linkRow(p, words, icon) {
    return '<li role="presentation">' + option('<i class="fas ' + escapeHtml(p.icon || icon) + '" aria-hidden="true"></i><span><strong>' + highlight(p.title, words) + '</strong><span>' + escapeHtml(p.note) + '</span></span>', 'href="' + escapeHtml(p.url) + '"') + '</li>';
  }
  function gradeText(list) {
    if (!list.length) return '';
    if (list[0] === '0') return list.length === 1 ? 'Okul öncesi' : 'Okul öncesi–' + list[list.length - 1] + '. sınıf';
    var run = list.length > 2 && +list[list.length - 1] - +list[0] === list.length - 1;
    return (run ? list[0] + '–' + list[list.length - 1] : list.join(', ')) + '. sınıf';
  }
  function docRow(d, words) {
    var meta = [d.authors, gradeText(d.gradeList), d.genre].filter(Boolean).join(' · ');
    var title = d.title.trim();
    var add = d.type === 'bundle' ? '' : '<button type="button" class="list-toggle" data-list-toggle="' + escapeHtml(d.url.split('/').pop().replace('.html', '')) + '" data-title="' + escapeHtml(title) + '" data-ean="' + escapeHtml(d.ean) + '" data-genre="' + d.type + '" aria-pressed="false" aria-label="Listeme ekle: ' + escapeHtml(title) + '"><i class="fas fa-plus" aria-hidden="true"></i></button>';
    return '<li role="presentation" class="command__row">' + option(
      '<img src="' + escapeHtml(d.image) + '" alt="" width="56" height="72" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span><strong>' + highlight(title, words) + '</strong><span>' + escapeHtml(meta) + '</span></span>',
      'href="' + escapeHtml(d.url) + '"') + add + '</li>';
  }
  function chip(text, query) { return '<button type="button" class="btn btn-outline btn-sm" data-query="' + escapeHtml(query || text) + '">' + escapeHtml(text) + '</button>'; }

  function items() { return listEl.querySelectorAll('.command__item'); }
  function setActive(index) {
    var all = items();
    if (all[activeIndex]) {
      all[activeIndex].classList.remove('is-active');
      all[activeIndex].setAttribute('aria-selected', 'false');
    }
    activeIndex = !all.length || index === null ? -1 : (index + all.length) % all.length;
    if (activeIndex < 0) { input.removeAttribute('aria-activedescendant'); return; }
    all[activeIndex].classList.add('is-active');
    all[activeIndex].setAttribute('aria-selected', 'true');
    all[activeIndex].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', all[activeIndex].id);
  }
  function show(html, status, active) {
    itemId = 0;
    listEl.innerHTML = html;
    statusEl.textContent = status;
    activeIndex = -1;
    setActive(active);
    listEl.scrollTop = 0;
    document.dispatchEvent(new Event('damlaokul:list')); // + düğmeleri listenin durumunu alsın
  }
  function syncGrades(grades) {
    gradesEl.querySelectorAll('[data-grade]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!grades && grades.indexOf(b.dataset.grade) !== -1));
    });
  }

  function recents() {
    try { var r = JSON.parse(localStorage.getItem(RECENT_KEY)); return Array.isArray(r) ? r : []; } catch (e) { return []; }
  }
  function saveRecents(list) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) { /* depolama kapalı */ }
  }
  function remember() {
    var q = input.value.trim();
    if (q.length < 2) return;
    saveRecents([q].concat(recents().filter(function (r) { return fold(r) !== fold(q); })).slice(0, 5));
  }

  function renderStart() {
    var grade = DamlaGrade.get();
    syncGrades(grade === null ? null : [grade]);
    var html = '';
    var recent = recents();
    if (recent.length) {
      html += group('Son aramalar <button type="button" class="command__clear" data-clear-recent>Temizle</button>', recent.map(function (r) {
        return '<li role="presentation">' + option('<i class="fas fa-history" aria-hidden="true"></i><span><strong>' + escapeHtml(r) + '</strong></span>', 'type="button" data-query="' + escapeHtml(r) + '"', 'button') + '</li>';
      }));
    }
    html += group('Sık yapılan işler', data.pages.filter(function (p) { return p.quick; }).map(function (p) { return linkRow(p, []); }));
    if (grade !== null) {
      var docs = data.documents.filter(function (d) { return d.type !== 'bundle' && inGrades(d, [grade]); });
      html += group(DamlaGrade.label(grade) + ' kitapları', docs.slice(0, 20).map(function (d) { return docRow(d, []); }));
      if (docs.length > 20) html += '<li role="presentation">' + option('<i class="fas fa-arrow-right" aria-hidden="true"></i><span><strong>' + DamlaGrade.label(grade) + ': ' + docs.length + ' kitabın tamamı</strong></span>', 'href="' + base + '/urunler#' + (grade === '0' ? 'okul-oncesi' : grade + '-sinif') + '"') + '</li>';
    }
    show(html, '', null);
  }

  function renderEmpty(raw, r) {
    var near = {};
    r.words.forEach(function (w) { if (w.length >= 4) closeWords(w, Math.floor(w.length / 3) + 0.5).slice(0, 4).forEach(function (k) { near[vocabulary[k].text] = true; }); });
    var html = '<li class="command__empty" role="presentation"><p><strong>“' + escapeHtml(raw) + '” için sonuç bulunamadı.</strong></p>';
    if (Object.keys(near).length) html += '<p>Yakın kelimeler</p><div class="command__chips">' + Object.keys(near).slice(0, 4).map(function (w) { return chip(w); }).join('') + '</div>';
    html += '<p>Temaya göre bakın</p><div class="command__chips">' + data.themes.slice(0, 6).map(function (t) { return '<a class="btn btn-outline btn-sm" href="' + escapeHtml(t.url) + '">' + escapeHtml(t.title) + '</a>'; }).join('') + '</div>' +
      '<p>Aradığınızı bulamadıysanız formu doldurun, ekibimiz sizinle iletişime geçsin.</p><a class="btn btn-primary" href="' + base + '/ogretmen">Öğretmen formunu aç</a></li>';
    show(html, '', null);
  }

  function render() {
    var raw = input.value.trim();
    if (raw !== shownQuery) allGrades = false;
    shownQuery = raw;
    if (!wordsOf(raw).length) { renderStart(); return; }

    var r = search(raw);
    syncGrades(r.query.grades || r.grades);
    var count = r.pages.length + r.themes.length + r.authors.length + r.docs.length;
    if (!count) { renderEmpty(raw, r); return; }

    var books = r.docs.filter(function (d) { return d.type !== 'bundle'; });
    var bundles = r.docs.filter(function (d) { return d.type === 'bundle'; });
    if (r.query.genre !== 'bundle') bundles = bundles.slice(0, 3);
    var row = function (d) { return docRow(d, r.words); };
    var bundleHtml = group('Paketler', bundles.map(row));
    var bookHtml = group('Kitaplar', books.slice(0, MAX_BOOKS).map(row));
    var html = group('Sayfalar', r.pages.map(function (p) { return linkRow(p, r.words); })) +
      group('Temalar', r.themes.map(function (p) { return linkRow(p, r.words, 'fa-lightbulb'); })) +
      group('Yazarlar', r.authors.map(function (p) { return linkRow(p, r.words, 'fa-user-edit'); })) +
      (r.bundlesFirst ? bundleHtml + bookHtml : bookHtml + bundleHtml);
    if (r.other && !r.query.grades) html += '<li role="presentation">' + option('<i class="fas fa-layer-group" aria-hidden="true"></i><span><strong>Diğer sınıflarda ' + r.other + ' sonuç daha</strong><span>Bütün sınıfları göster</span></span>', 'type="button" data-all-grades', 'button') + '</li>';

    var gradeName = r.grades ? (r.grades.length === 1 ? DamlaGrade.label(r.grades[0]) : gradeText(r.grades)) : '';
    var status = [];
    if (r.corrected) status.push('“' + r.corrected + '” için sonuçlar');
    if (r.fallback) status.push(gradeName + ' için bulunamadı, diğer sınıflar gösteriliyor');
    else if (gradeName && r.docs.length) status.push(gradeName);
    if (books.length) status.push(books.length + ' kitap');
    show(html, status.join(' · '), 0);
  }

  function refresh() {
    ensureReady().then(render).catch(function () {
      show('<li class="command__empty" role="presentation">Arama yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.</li>', '', null);
    });
  }
  function setQuery(text) {
    input.value = text;
    syncUrlQuery(text);
    refresh();
    input.focus();
  }

  /* --- ?q= ile paylaşılabilir arama --- */
  function syncUrlQuery(term) {
    var url = new URL(window.location.href);
    var trimmed = (term || '').trim();
    if (trimmed) url.searchParams.set('q', trimmed); else url.searchParams.delete('q');
    var next = url.pathname + url.search + url.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) history.replaceState(history.state, '', next);
  }

  /* --- Olaylar --- */
  window.closeSpotlight = function () { if (dialog.open) dialog.close(); };
  window.lunr_search = function (term) {
    input.value = term || '';
    // Panel hemen açılır; indeks yüklenirken iskelet gösterilir
    if (!dialog.open) dialog.showModal();
    input.focus();
    if (!idx) {
      statusEl.textContent = 'Yükleniyor…';
      listEl.innerHTML = '<li class="skeleton"></li><li class="skeleton"></li><li class="skeleton"></li>';
    }
    if (term) syncUrlQuery(term);
    refresh();
    return false;
  };

  dialog.addEventListener('close', function () { syncUrlQuery(''); });
  input.addEventListener('input', function () { syncUrlQuery(input.value); refresh(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIndex < 0 ? -1 : activeIndex - 1); }
    // type=search Esc'te önce metni siler; kutu tek basışta kapansın
    else if (e.key === 'Escape') { e.preventDefault(); dialog.close(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var item = items()[activeIndex];
      if (item) item.click();
    }
  });
  gradesEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-grade]');
    if (!b) return;
    var q = parseQuery(input.value);
    var off = b.getAttribute('aria-pressed') === 'true' && (!q.grades || q.grades.length === 1);
    // Yazıdaki "3. sınıf" ile seçilen kutu çelişmesin
    if (q.grades) { input.value = q.withoutGrade; syncUrlQuery(input.value); }
    allGrades = false;
    shownQuery = input.value.trim();
    DamlaGrade.set(off ? null : b.dataset.grade);
    refresh();
  });
  listEl.addEventListener('click', function (e) {
    var q = e.target.closest('[data-query]');
    if (q) { setQuery(q.dataset.query); return; }
    if (e.target.closest('[data-all-grades]')) { allGrades = true; refresh(); input.focus(); return; }
    if (e.target.closest('[data-clear-recent]')) { saveRecents([]); refresh(); input.focus(); return; }
    var add = e.target.closest('[data-list-toggle]');
    if (add) {
      // Bildirim kutusu panelin arkasında kalır; sonucu burada söyle (ui.js tıklamayı bundan sonra işler)
      var added = add.getAttribute('aria-pressed') !== 'true';
      statusEl.innerHTML = (added ? 'Listenize eklendi. ' : 'Listenizden çıkarıldı. ') + '<a href="' + base + '/ogretmen">Listeyi aç</a>';
      return;
    }
    var link = e.target.closest('a[href]');
    if (!link) return;
    remember();
    // Aynı sayfadaki bağlantı (#3-sinif, #yazar-…) sayfayı yenilemez; panel kapansın
    if (link.pathname === window.location.pathname && link.hash) dialog.close();
  });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); lunr_search(''); }
  });

  var initial = new URLSearchParams(window.location.search).get('q');
  if (initial && initial.trim()) lunr_search(initial.trim());
})();
