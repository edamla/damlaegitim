/* Paylaşılan katalog filtresi (DOM'suz çekirdek) */
var BookFilter = (function() {
  function norm(s) {
    return String(s || '').toLowerCase().trim();
  }

  function arr(v) {
    return Array.isArray(v) ? v : [];
  }

  function matchesGrade(book, grade) {
    if (grade === null || grade === undefined || grade === '') return true;
    var g = String(grade);
    return arr(book.grades).some(function(bg) { return String(bg) === g; });
  }

  function matchesGenre(book, genre) {
    if (!genre) return true;
    return book.genre === genre;
  }

  function matchesCategories(book, categories) {
    if (!categories || categories.length === 0) return true;
    var bookCats = arr(book.categories);
    return categories.some(function(c) { return bookCats.indexOf(c) !== -1; });
  }

  function matchesTags(book, tags) {
    if (!tags || tags.length === 0) return true;
    var bookTags = arr(book.tags);
    return tags.some(function(t) { return bookTags.indexOf(t) !== -1; });
  }

  function matchesFieldList(book, field, values) {
    if (!values || values.length === 0) return true;
    var bookValues = arr(book[field]);
    return values.some(function(v) { return bookValues.indexOf(v) !== -1; });
  }

  function matchesAnatema(book, anatema) {
    return matchesFieldList(book, 'anatema', anatema);
  }

  function matchesDegerler(book, degerler) {
    return matchesFieldList(book, 'degerler', degerler);
  }

  function matchesUnite(book, unite) {
    return matchesFieldList(book, 'unite', unite);
  }

  function matchesBeceriler(book, beceriler) {
    if (!beceriler || beceriler.length === 0) return true;
    var bookBec = arr(book.beceriler);
    return beceriler.some(function(b) {
      return bookBec.some(function(bb) { return norm(bb).indexOf(norm(b)) !== -1; });
    });
  }

  function matchesEgilimler(book, egilimler) {
    return matchesFieldList(book, 'egilimler', egilimler);
  }

  function filterStoryBooks(catalog, grade, filters) {
    filters = filters || {};
    var books = collectStoryBooks(catalog, grade);
    if (filters.anatema) {
      books = books.filter(function(book) {
        return arr(book.anatema).indexOf(filters.anatema) !== -1;
      });
    }
    if (filters.degerler) {
      books = books.filter(function(book) {
        return arr(book.degerler).indexOf(filters.degerler) !== -1;
      });
    }
    if (filters.egilimler) {
      books = books.filter(function(book) {
        return arr(book.egilimler).indexOf(filters.egilimler) !== -1;
      });
    }
    return books;
  }

  function collectFieldValues(books, field) {
    var values = {};
    books.forEach(function(book) {
      arr(book[field]).forEach(function(v) { if (v) values[v] = true; });
    });
    return Object.keys(values);
  }

  function matchesKazanim(book, kazanim) {
    return matchesFieldList(book, 'kazanim', kazanim);
  }

  function matchesSearch(book, q) {
    if (!q) return true;
    var query = norm(q);
    return norm(book.title).indexOf(query) !== -1;
  }

  function filterCatalog(books, criteria) {
    criteria = criteria || {};
    return (books || []).filter(function(book) {
      return matchesGrade(book, criteria.grade) &&
        matchesGenre(book, criteria.genre) &&
        matchesCategories(book, criteria.categories) &&
        matchesTags(book, criteria.tags) &&
        matchesAnatema(book, criteria.anatema) &&
        matchesDegerler(book, criteria.degerler) &&
        matchesEgilimler(book, criteria.egilimler) &&
        matchesBeceriler(book, criteria.beceriler) &&
        matchesKazanim(book, criteria.kazanim) &&
        matchesSearch(book, criteria.q);
    });
  }

  function normLabel(s) {
    return norm(String(s || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/\s+/g, ' '));
  }

  function labelsMatch(a, b) {
    var na = normLabel(a);
    var nb = normLabel(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    return na.indexOf(nb) !== -1 || nb.indexOf(na) !== -1;
  }

  function buildGradeTymmIndex(tymmData, grade) {
    var gradeKey = String(grade);
    var gradeData = tymmData && tymmData.grades && tymmData.grades[gradeKey];
    var uniteOrder = {};
    var uniteLabels = [];
    if (!gradeData || !gradeData.unites) {
      return { uniteOrder: uniteOrder, uniteLabels: uniteLabels, hasTymm: false };
    }
    gradeData.unites.forEach(function(u, idx) {
      var label = u.label || '';
      uniteLabels.push(label);
      uniteOrder[normLabel(label)] = {
        index: idx,
        label: label,
        anatema: arr(u.degerler).concat(arr(u.egilimler)),
        beceriler: arr(u.beceriler)
      };
    });
    return { uniteOrder: uniteOrder, uniteLabels: uniteLabels, hasTymm: true };
  }

  function findUniteIndex(uniteValue, tymmIndex) {
    if (!uniteValue) return 9999;
    var key = normLabel(uniteValue);
    if (tymmIndex.uniteOrder[key]) return tymmIndex.uniteOrder[key].index;
    var keys = Object.keys(tymmIndex.uniteOrder);
    for (var i = 0; i < keys.length; i++) {
      if (labelsMatch(uniteValue, tymmIndex.uniteOrder[keys[i]].label)) {
        return tymmIndex.uniteOrder[keys[i]].index;
      }
    }
    return 9999;
  }

  function collectStoryBooks(catalog, grade) {
    return filterCatalog(catalog, { grade: grade, genre: 'story' });
  }

  function collectStoryValues(catalog, grade) {
    var books = collectStoryBooks(catalog, grade);
    var degerler = {};
    var anatema = {};
    var beceriler = {};
    books.forEach(function(book) {
      arr(book.degerler).forEach(function(d) { if (d) degerler[d] = true; });
      arr(book.anatema).forEach(function(a) { if (a) anatema[a] = true; });
      arr(book.beceriler).forEach(function(b) { if (b) beceriler[b] = true; });
    });
    return {
      degerler: Object.keys(degerler),
      anatema: Object.keys(anatema),
      beceriler: Object.keys(beceriler)
    };
  }

  function sortByOrderList(values, orderList) {
    var orderMap = {};
    orderList.forEach(function(v, idx) {
      orderMap[normLabel(v)] = idx;
    });
    return values.slice().sort(function(a, b) {
      var ia = orderMap[normLabel(a)];
      var ib = orderMap[normLabel(b)];
      if (ia == null) ia = 9999;
      if (ib == null) ib = 9999;
      if (ia !== ib) return ia - ib;
      return a.localeCompare(b, 'tr');
    });
  }

  function getTymmUniteEntry(selectedUnite, tymmIndex) {
    if (!selectedUnite) return null;
    var key = normLabel(selectedUnite);
    if (tymmIndex.uniteOrder[key]) return tymmIndex.uniteOrder[key];
    var keys = Object.keys(tymmIndex.uniteOrder);
    for (var i = 0; i < keys.length; i++) {
      if (labelsMatch(selectedUnite, tymmIndex.uniteOrder[keys[i]].label)) {
        return tymmIndex.uniteOrder[keys[i]];
      }
    }
    return null;
  }

  function storyFilterOptions(catalog, grade, degerOrder, filters) {
    filters = filters || {};
    var baseBooks = collectStoryBooks(catalog, grade);
    var anatemalar = collectFieldValues(baseBooks, 'anatema')
      .sort(function(a, b) { return a.localeCompare(b, 'tr'); });

    var degerBooks = filterStoryBooks(catalog, grade, { anatema: filters.anatema });
    var degerler = sortByOrderList(collectFieldValues(degerBooks, 'degerler'), degerOrder || []);

    var egilimBooks = filterStoryBooks(catalog, grade, {
      anatema: filters.anatema,
      degerler: filters.degerler
    });
    var egilimler = collectFieldValues(egilimBooks, 'egilimler')
      .sort(function(a, b) { return a.localeCompare(b, 'tr'); });

    var beceriBooks = filterStoryBooks(catalog, grade, {
      anatema: filters.anatema,
      degerler: filters.degerler,
      egilimler: filters.egilimler
    });
    var becerilers = collectFieldValues(beceriBooks, 'beceriler')
      .sort(function(a, b) { return a.localeCompare(b, 'tr'); });

    return { anatema: anatemalar, degerler: degerler, egilimler: egilimler, beceriler: becerilers };
  }

  function getPrimaryDegerSortKey(book, degerOrder) {
    var degerler = arr(book.degerler);
    if (degerler.length === 0) return 9999;
    var orderMap = {};
    (degerOrder || []).forEach(function(v, idx) {
      orderMap[normLabel(v)] = idx;
    });
    var minIdx = 9999;
    degerler.forEach(function(d) {
      var idx = orderMap[normLabel(d)];
      if (idx == null) idx = 9999;
      if (idx < minIdx) minIdx = idx;
    });
    return minIdx;
  }

  function getPrimaryDegerlerLabel(book) {
    var degerler = arr(book.degerler).slice(0, 3);
    return degerler.length ? degerler.join(', ') : '';
  }

  function getPrimaryAnatemaLabel(book) {
    var anatemas = arr(book.anatema).slice(0, 3);
    return anatemas.length ? anatemas.join(', ') : '';
  }

  function sortStoryCatalog(books, degerOrder) {
    return (books || []).slice().sort(function(a, b) {
      var da = getPrimaryDegerSortKey(a, degerOrder);
      var db = getPrimaryDegerSortKey(b, degerOrder);
      if (da !== db) return da - db;
      var la = getPrimaryDegerlerLabel(a);
      var lb = getPrimaryDegerlerLabel(b);
      if (la !== lb) return la.localeCompare(lb, 'tr');
      return (a.title || '').localeCompare(b.title || '', 'tr');
    });
  }

  return {
    matchesGrade: matchesGrade,
    matchesGenre: matchesGenre,
    matchesCategories: matchesCategories,
    matchesTags: matchesTags,
    matchesAnatema: matchesAnatema,
    matchesDegerler: matchesDegerler,
    matchesEgilimler: matchesEgilimler,
    matchesUnite: matchesUnite,
    matchesBeceriler: matchesBeceriler,
    matchesKazanim: matchesKazanim,
    matchesSearch: matchesSearch,
    filterCatalog: filterCatalog,
    normLabel: normLabel,
    buildGradeTymmIndex: buildGradeTymmIndex,
    collectStoryValues: collectStoryValues,
    storyFilterOptions: storyFilterOptions,
    sortStoryCatalog: sortStoryCatalog,
    getPrimaryDegerlerLabel: getPrimaryDegerlerLabel,
    getPrimaryAnatemaLabel: getPrimaryAnatemaLabel
  };
})();

// --- Anasayfa filtreleri ---

var homeFilterState = { grade: null, genre: null, theme: null };
var homeFiltersInitialized = false;
var syncingFromHash = false;
var BOOK_PAGE_SIZE = 20;
var bookLimits = {};

function getKademeGrades() {
    var section = document.getElementById('books-section');
    if (!section || !section.dataset.kademeGrades) {
        return [];
    }
    return section.dataset.kademeGrades.split(',').map(function(g) {
        return g.trim();
    }).filter(Boolean);
}

var GRADE_TO_SLUG = {
    '0': 'okul-oncesi',
    '1': '1-sinif',
    '2': '2-sinif',
    '3': '3-sinif',
    '4': '4-sinif',
    '5': '5-sinif',
    '6': '6-sinif',
    '7': '7-sinif',
    '8': '8-sinif'
};

var SLUG_TO_GRADE = {
    'okul-oncesi': '0',
    '1-sinif': '1',
    '2-sinif': '2',
    '3-sinif': '3',
    '4-sinif': '4',
    '5-sinif': '5',
    '6-sinif': '6',
    '7-sinif': '7',
    '8-sinif': '8'
};

var GENRE_TO_SLUG = {
    education: 'egitim',
    story: 'hikaye'
};

var SLUG_TO_GENRE = {
    egitim: 'education',
    hikaye: 'story'
};

function normalizeSlug(raw) {
    if (!raw) {
        return '';
    }
    var slug = decodeURIComponent(raw).toLowerCase().replace(/^\/+|\/+$/g, '');
    slug = slug
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .replace(/é/g, 'e');
    return slug;
}

function getThemeSelect() {
    return document.getElementById('filter-theme');
}

// #5-sinif/hikaye/gizem — her parça isteğe bağlı; tanınmayan parça varsa filtre uygulanmaz
function parseFilterHash() {
    var parts = window.location.hash.replace(/^#/, '').split('/').map(normalizeSlug).filter(Boolean);
    if (!parts.length) return null;
    var select = getThemeSelect();
    var parsed = { grade: null, genre: null, theme: null };
    for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (SLUG_TO_GRADE[part] !== undefined) parsed.grade = SLUG_TO_GRADE[part];
        else if (SLUG_TO_GENRE[part] !== undefined) parsed.genre = SLUG_TO_GENRE[part];
        else if (select && /^[a-z0-9-]+$/.test(part) && select.querySelector('option[value="' + part + '"]')) parsed.theme = part;
        else return null;
    }
    return parsed;
}

function buildFilterHash(state) {
    var parts = [GRADE_TO_SLUG[state.grade], GENRE_TO_SLUG[state.genre], state.theme].filter(Boolean);
    return parts.length ? '#' + parts.join('/') : '';
}

function updateFilterHash() {
    if (syncingFromHash) {
        return;
    }

    var hash = buildFilterHash(homeFilterState);
    var url = window.location.pathname + window.location.search + hash;
    history.replaceState(null, '', url);
}

function bookMatchesState(book, kademeGrades) {
    var grades = (book.dataset.grades || '').split(',').filter(Boolean);
    var genreOk = homeFilterState.genre === null || book.dataset.genre === homeFilterState.genre;
    if (!genreOk) return false;
    if (homeFilterState.theme && (book.dataset.themes || '').split(',').indexOf(homeFilterState.theme) === -1) return false;
    if (homeFilterState.grade !== null) return grades.indexOf(homeFilterState.grade) !== -1;
    if (kademeGrades.length) return grades.some(function(g) { return kademeGrades.indexOf(g) !== -1; });
    return true;
}

function filterHomeBooks() {
    var kademeGrades = getKademeGrades();
    var total = 0;

    document.querySelectorAll('#books-section .book-genre-group').forEach(function(section) {
        var limit = bookLimits[section.dataset.genre] || BOOK_PAGE_SIZE;
        var matched = 0;
        section.querySelectorAll('.listbooks-home-item').forEach(function(book) {
            var ok = bookMatchesState(book, kademeGrades);
            if (ok) matched += 1;
            book.hidden = !ok || matched > limit;
        });
        section.hidden = matched === 0;
        total += matched;

        var more = section.querySelector('.load-more');
        if (more) {
            more.hidden = matched <= limit;
            more.textContent = 'Daha fazla göster (' + Math.max(0, matched - limit) + ')';
        }
    });

    var count = document.getElementById('filter-count');
    if (count) count.textContent = (homeFilterState.grade !== null ? (homeFilterState.grade === '0' ? 'Okul öncesi' : homeFilterState.grade + '. sınıf') + ': ' : '') + total + ' kitap';
    var empty = document.getElementById('filter-empty');
    if (empty) empty.hidden = total > 0;
}

function updateFilterButtons() {
    document.querySelectorAll('#books-section [data-grade]').forEach(function(btn) {
        btn.setAttribute('aria-pressed', String((btn.dataset.grade || null) === homeFilterState.grade));
    });
    document.querySelectorAll('#books-section [data-genre-filter]').forEach(function(btn) {
        btn.setAttribute('aria-pressed', String((btn.dataset.genreFilter || null) === homeFilterState.genre));
    });

    var select = getThemeSelect();
    if (!select) return;
    select.value = homeFilterState.theme || '';
    select.classList.toggle('is-set', !!homeFilterState.theme);
    // Tema yalnız hikâyelerde var; seçili sınıfta kitabı olmayan tema seçilemez
    select.hidden = homeFilterState.genre === 'education';
    var kademeGrades = getKademeGrades();
    var available = {};
    document.querySelectorAll('#books-section [data-themes]').forEach(function(book) {
        var grades = (book.dataset.grades || '').split(',');
        var ok = homeFilterState.grade !== null ? grades.indexOf(homeFilterState.grade) !== -1
            : !kademeGrades.length || grades.some(function(g) { return kademeGrades.indexOf(g) !== -1; });
        if (ok) book.dataset.themes.split(',').forEach(function(slug) { available[slug] = true; });
    });
    var any = false;
    select.querySelectorAll('option').forEach(function(option) {
        if (!option.value) return;
        option.disabled = !available[option.value];
        if (available[option.value]) any = true;
    });
    if (!any) select.hidden = true;
}

// Aşağı inince çubuk tek satıra iner. Boşalan yükseklik alt boşluğa eklenir ki liste zıplamasın
function initCompactBar(section) {
    var bar = section.querySelector('.filter-bar');
    if (!bar || !bar.querySelector('.grade-picker')) return;
    var ticking = false;
    function measure() {
        ticking = false;
        var offset = parseFloat(getComputedStyle(bar).top) || 0;
        var compact = section.getBoundingClientRect().top < offset - 24;
        if (compact === bar.classList.contains('is-compact')) return;
        bar.style.marginBottom = '';
        var before = bar.offsetHeight + parseFloat(getComputedStyle(bar).marginBottom);
        bar.classList.toggle('is-compact', compact);
        if (compact) bar.style.marginBottom = (before - bar.offsetHeight) + 'px';
    }
    window.addEventListener('scroll', function() {
        if (!ticking) { ticking = true; requestAnimationFrame(measure); }
    }, { passive: true });
    window.addEventListener('resize', function() {
        bar.classList.remove('is-compact');
        bar.style.marginBottom = '';
        measure();
    });
    measure();
}

// Filtre değişince liste başına dön; liste başı zaten görünüyorsa sayfayı oynatma
function scrollToBookResults(force) {
    var section = document.getElementById('books-section');
    if (!section) return;
    var nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) * 16;
    var offset = window.matchMedia('(min-width: 1200px)').matches ? nav : 0;
    var top = section.getBoundingClientRect().top;
    if (!force && top >= offset) return;
    window.scrollTo({ top: Math.max(0, top + window.pageYOffset - offset), behavior: 'auto' });
}

function applyFilterState(next, options) {
    options = options || {};
    homeFilterState = { grade: next.grade, genre: next.genre, theme: next.genre === 'education' ? null : next.theme };
    bookLimits = {};

    updateFilterButtons();
    // Yeni sınıfta kitabı olmayan tema boş liste göstermesin
    var select = getThemeSelect();
    var option = select && homeFilterState.theme && select.selectedOptions[0];
    if (option && option.disabled) {
        homeFilterState.theme = null;
        updateFilterButtons();
    }
    filterHomeBooks();
    if (options.scrollToResults !== false) scrollToBookResults(options.forceScroll);
    if (options.updateHash !== false) updateFilterHash();
}

function changeFilter(changes, options) {
    applyFilterState(Object.assign({}, homeFilterState, changes), options);
}

function rememberGrade(grade) {
    if (window.DamlaGrade) DamlaGrade.set(grade);
}

// Hatırlanan sınıf bu sayfada varsa o, yoksa null
function rememberedGrade() {
    var grade = window.DamlaGrade ? DamlaGrade.get() : null;
    return grade !== null && document.querySelector('#books-section [data-grade="' + grade + '"]') ? grade : null;
}

function applyFilterFromHash() {
    if (!document.getElementById('books-section')) {
        return;
    }

    syncingFromHash = true;
    var parsed = parseFilterHash();
    var kademeGrades = getKademeGrades();

    if (parsed !== null && parsed.grade !== null && kademeGrades.length > 0) {
        if (kademeGrades.indexOf(parsed.grade) === -1) {
            parsed = null;
        }
    }

    // Bağlantıdaki filtre hatırlanan sınıftan önce gelir
    if (parsed === null) {
        applyFilterState({ grade: rememberedGrade(), genre: null, theme: null }, { updateHash: false, scrollToResults: false });
    } else {
        applyFilterState(parsed, { updateHash: false, forceScroll: true });
    }

    syncingFromHash = false;
}

function initHomeBookFilters() {
    if (homeFiltersInitialized) {
        return;
    }
    homeFiltersInitialized = true;

    var section = document.getElementById('books-section');
    section.addEventListener('click', function(event) {
        var gradeBtn = event.target.closest('button[data-grade]');
        if (gradeBtn) {
            var grade = gradeBtn.dataset.grade || null;
            grade = homeFilterState.grade === grade ? null : grade;
            changeFilter({ grade: grade });
            rememberGrade(grade);
            return;
        }
        var genreBtn = event.target.closest('[data-genre-filter]');
        if (genreBtn) {
            changeFilter({ genre: genreBtn.dataset.genreFilter || null });
            return;
        }
        if (event.target.closest('[data-filter-reset]')) {
            changeFilter({ grade: null, genre: null, theme: null });
            rememberGrade(null);
            return;
        }
        var more = event.target.closest('.load-more');
        if (more) {
            var group = more.closest('.book-genre-group');
            var genre = group.dataset.genre;
            var shown = group.querySelectorAll('.listbooks-home-item:not([hidden])').length;
            bookLimits[genre] = (bookLimits[genre] || BOOK_PAGE_SIZE) + BOOK_PAGE_SIZE * 2;
            filterHomeBooks();
            var next = group.querySelectorAll('.listbooks-home-item:not([hidden]) a')[shown];
            if (next) next.focus({ preventScroll: true });
        }
    });

    var select = getThemeSelect();
    if (select) select.addEventListener('change', function() { changeFilter({ theme: select.value || null }); });
    // Sınıf arama kutusunda değişince liste de değişsin
    document.addEventListener('damlaokul:sinif', function() {
        var grade = rememberedGrade();
        if (grade !== homeFilterState.grade) changeFilter({ grade: grade }, { scrollToResults: false });
    });

    window.addEventListener('hashchange', applyFilterFromHash);
    applyFilterFromHash();
    initCompactBar(section);
    section.classList.add('is-ready');
}

// --- Başlatma ---

function bootBookFilters() {
    if (document.getElementById('books-section')) {
        initHomeBookFilters();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootBookFilters);
} else {
    bootBookFilters();
}
