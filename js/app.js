/* =====================================================================
   மரபுச் சுவடி — Main Library Application Controller
   ===================================================================== */
(function (MC) {
  'use strict';

  var state = {
    category: 'all',
    query: '',
    bioLang: 'ta',
    entranceStarted: false,
    entranceDone: false,
    observer: null
  };

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function observeReveals() {
    var items = MC.qsa('.reveal-item:not(.is-visible)');
    if (!items.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach(function (node) { node.classList.add('is-visible'); });
      return;
    }

    if (!state.observer) {
      state.observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var target = entry.target;
            target.classList.add('is-visible');
            state.observer.unobserve(target);
            setTimeout(function () {
              target.style.transitionDelay = '';
            }, 600);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
    }

    items.forEach(function (node) {
      state.observer.observe(node);
    });
  }

  function el(id) { return document.getElementById(id); }

  function renderChrome() {
    var books = MC.db.getBooks();
    var chCount = 0;
    books.forEach(function (b) {
      chCount += (b.contentType === 'pdf' ? 1 : (b.chapters || []).length);
    });
    el('mastheadDate').textContent = MC.formatMastheadDate(MC.lang);
    el('mastheadCount').textContent = MC.t('mastheadCount', { books: books.length, chapters: chCount });
    el('footerCopy').textContent = MC.t('footerCopy') + ' · © ' + new Date().getFullYear();
  }

  function renderHero() {
    var container = el('hero');
    var books = MC.db.getBooks();
    if (!books.length) {
      container.innerHTML = '';
      return;
    }
    var featId = MC.db.getFeaturedId();
    var book = MC.db.getBook(featId) || books[0];
    var author = MC.db.getAuthor();
    var authorName = book.author || (book.language === 'en' ? author.nameEn : author.nameTa);
    var isEn = book.language === 'en';
    var enCls = isEn ? ' is-en' : '';
    var progress = MC.db.getProgress(book.id);
    var mins = MC.estimateReadingMinutes(book);
    var chCount = book.contentType === 'pdf' ? 'PDF' : String((book.chapters || []).length);

    var ctaText = progress
      ? MC.t('continueReading')
      : MC.t('beginReading');
    var ctaSub = progress
      ? (book.contentType === 'pdf'
          ? (MC.t('continuePage') + ' ' + (progress.pdfPage || 1))
          : (MC.t('continueCh') + ' ' + (progress.chapterNumber || ((progress.chapterIndex || 0) + 1))))
      : (isEn ? 'OPEN VOLUME' : 'நூலைத் திறக்க');

    container.innerHTML =
      '<div class="hero-stage">' +
        '<span class="meta-label stage-label">' + MC.esc(MC.t('featuredVolume')) + '</span>' +
        MC.renderBook3D(book, authorName) +
        '<div class="pedestal" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="hero-copy">' +
        '<span class="tag">' + MC.esc(MC.catLabel(book.category)) + '</span>' +
        '<h1 class="hero-title' + enCls + '">' + MC.esc(book.title) + '</h1>' +
        (book.subtitle ? '<p class="hero-subtitle' + enCls + '">' + MC.esc(book.subtitle) + '</p>' : '') +
        (book.quote ? '<blockquote class="pull-quote' + enCls + '">' + MC.esc(book.quote) + '<cite>— ' + MC.esc(authorName) + '</cite></blockquote>' : '') +
        (book.synopsis ? '<p class="hero-synopsis">' + MC.esc(book.synopsis) + '</p>' : '') +
        '<div class="hero-meta">' +
          '<div><strong>' + MC.esc(chCount) + '</strong><span class="meta-label">' + MC.esc(book.contentType === 'pdf' ? MC.t('pdfEdition') : MC.t('chaptersLabel')) + '</span></div>' +
          '<div><strong>' + (mins ? mins : 'PDF') + '</strong><span class="meta-label">' + MC.esc(mins ? (MC.t('readingTimeLabel') + ' (' + MC.t('minutes') + ')') : MC.t('pdfEdition')) + '</span></div>' +
          '<div><strong>' + MC.esc(book.year || '—') + '</strong><span class="meta-label">' + MC.esc(MC.t('yearLabel')) + '</span></div>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn btn-primary" id="heroReadBtn"><span>' + MC.esc(ctaText) + '</span> <small>' + MC.esc(ctaSub) + '</small></button>' +
          '<a href="#library" class="btn btn-brass" data-nav="library">' + MC.esc(MC.t('exploreLibrary')) + '</a>' +
        '</div>' +
      '</div>';

    MC.injectSvgs(container);
    el('heroReadBtn').onclick = function () {
      MC.reader.open(book.id);
    };
  }

  function renderFilterTabs() {
    var books = MC.db.getBooks();
    var counts = { all: books.length };
    books.forEach(function (b) {
      counts[b.category] = (counts[b.category] || 0) + 1;
    });

    var tabsEl = el('filterTabs');
    tabsEl.innerHTML = MC.CATEGORIES.map(function (c) {
      var sel = state.category === c.key;
      var cnt = counts[c.key] || 0;
      var primary = MC.lang === 'ta' ? c.ta : c.en;
      var secondary = MC.lang === 'ta' ? c.en : c.ta;
      return '<button type="button" class="filter-tab" role="tab" data-cat="' + MC.esc(c.key) + '" aria-selected="' + (sel ? 'true' : 'false') + '">' +
        '<span>' + MC.esc(primary) + '<span class="count">' + cnt + '</span></span>' +
        '<small>' + MC.esc(secondary) + '</small>' +
      '</button>';
    }).join('');
  }

  function renderBookGrid() {
    var books = MC.db.getBooks();
    var author = MC.db.getAuthor();
    var q = state.query.trim();

    var filtered = [];
    books.forEach(function (b) {
      if (state.category !== 'all' && b.category !== state.category) return;
      var sr = MC.searchBook(b, q);
      if (sr.matched) filtered.push({ book: b, search: sr });
    });

    var statusEl = el('shelfStatus');
    if (state.category === 'all' && !q) {
      statusEl.textContent = MC.t('showingBooks', { n: books.length });
    } else {
      statusEl.textContent = MC.t('showingFiltered', { n: filtered.length, total: books.length });
    }

    var grid = el('bookGrid');
    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state">' +
          '<span data-svg="lotus" aria-hidden="true"></span>' +
          '<h3>' + MC.esc(MC.t('noBooksTitle')) + '</h3>' +
          '<p>' + MC.esc(MC.t('noBooksBody')) + '</p>' +
          '<button type="button" class="btn btn-brass btn-sm" id="resetFiltersBtn" style="margin-top:16px">' + MC.esc(MC.t('clearFilter')) + '</button>' +
        '</div>';
      MC.injectSvgs(grid);
      var rb = el('resetFiltersBtn');
      if (rb) {
        rb.onclick = function () {
          state.category = 'all';
          state.query = '';
          el('searchInput').value = '';
          el('searchClear').hidden = true;
          renderLibrary();
        };
      }
      return;
    }

    grid.innerHTML = filtered.map(function (item, idx) {
      var b = item.book;
      var sr = item.search;
      var isEn = b.language === 'en';
      var enCls = isEn ? ' is-en' : '';
      var authorName = b.author || (isEn ? author.nameEn : author.nameTa);
      var progress = MC.db.getProgress(b.id);
      var mins = MC.estimateReadingMinutes(b);
      var revealDelay = ((idx % 3) * 60) + 'ms';

      var continueHtml = '';
      if (progress) {
        var contText = b.contentType === 'pdf'
          ? (MC.t('continuePage') + ' ' + (progress.pdfPage || 1))
          : (MC.t('continueCh') + ' ' + (progress.chapterNumber || ((progress.chapterIndex || 0) + 1)));
        continueHtml = '<button type="button" class="continue-badge" data-open-book="' + MC.esc(b.id) + '"><span>' + MC.esc(contText) + '</span></button>';
      }

      var metaItems = [
        b.year || '',
        b.contentType === 'pdf'
          ? MC.t('pdfEdition')
          : ((b.chapters ? b.chapters.length : 0) + ' ' + MC.t('chaptersLabel')),
        mins ? (mins + ' ' + MC.t('minutes')) : ''
      ].filter(Boolean);

      var matchHintHtml = '';
      if (q && sr.snippetHtml && sr.chapterIndex !== null) {
        matchHintHtml = '<div class="match-hint" data-jump-book="' + MC.esc(b.id) + '" data-jump-ch="' + sr.chapterIndex + '">' +
          '<strong>' + MC.esc(MC.t('matchInChapter')) + ' ' + sr.chapterNumber + '</strong>' +
          sr.snippetHtml +
        '</div>';
      }

      return '<article class="book-card reveal-item" style="transition-delay:' + revealDelay + '">' +
        continueHtml +
        '<div class="cover-wrap" data-open-book="' + MC.esc(b.id) + '" tabindex="0" role="button" aria-label="' + MC.esc(b.title) + '">' +
          MC.renderCoverFace(b, authorName) +
        '</div>' +
        '<div class="book-card-body">' +
          '<div class="badges">' +
            '<span class="badge ' + (isEn ? '' : 'badge-lang-ta') + '">' + (isEn ? 'English' : 'தமிழ்') + '</span>' +
            '<span class="badge">' + MC.esc(MC.catShort(b.category)) + '</span>' +
            (b.contentType === 'pdf' ? '<span class="badge badge-pdf">PDF</span>' : '') +
          '</div>' +
          '<h3 class="' + enCls + '">' + MC.esc(b.title) + '</h3>' +
          (b.subtitle ? '<p class="card-sub' + enCls + '">' + MC.esc(b.subtitle) + '</p>' : '') +
          '<div class="card-meta">' + metaItems.map(function (m) { return '<span>' + MC.esc(m) + '</span>'; }).join('') + '</div>' +
          matchHintHtml +
          (b.synopsis ? '<p class="card-synopsis">' + MC.esc(b.synopsis) + '</p>' : '') +
          '<div class="card-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-open-book="' + MC.esc(b.id) + '">' + MC.esc(MC.t('readVolume')) + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm btn-edit-book" data-action="edit-book" data-manage-book="' + MC.esc(b.id) + '">' + MC.esc(MC.t('editManage')) + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    MC.injectSvgs(grid);
    observeReveals();
  }

  function renderLibrary() {
    renderFilterTabs();
    renderBookGrid();
  }

  function renderEras() {
    var isTa = MC.lang === 'ta';
    el('timeline').innerHTML = MC.ERAS.map(function (era) {
      return '<li>' +
        '<div class="tl-date">' + MC.esc(isTa ? era.dateTa : era.dateEn) + '</div>' +
        '<div class="tl-name">' + MC.esc(isTa ? era.nameTa : era.nameEn) + '</div>' +
        '<div class="tl-desc">' + MC.esc(isTa ? era.descTa : era.descEn) + '</div>' +
      '</li>';
    }).join('');

    var books = MC.db.getBooks();
    var counts = {};
    books.forEach(function (b) { counts[b.category] = (counts[b.category] || 0) + 1; });

    var tGrid = el('themeGrid');
    tGrid.innerHTML = MC.THEMES.map(function (th) {
      var n = counts[th.cat] || 0;
      return '<button type="button" class="theme-card" data-theme-cat="' + MC.esc(th.cat) + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<span class="tc-icon" data-svg="' + MC.esc(th.icon) + '" aria-hidden="true"></span>' +
          '<span class="tc-num">' + MC.esc(th.num) + '</span>' +
        '</div>' +
        '<h3>' + MC.esc(isTa ? th.ta : th.en) + '<small>' + MC.esc(isTa ? th.en : th.ta) + '</small></h3>' +
        '<p>' + MC.esc(isTa ? th.descTa : th.descEn) + '</p>' +
        '<span class="tc-count">' + MC.esc(MC.t('volumesCount', { n: n })) + '</span>' +
      '</button>';
    }).join('');

    MC.injectSvgs(tGrid);
  }

  function renderAbout() {
    var a = MC.db.getAuthor();
    var books = MC.db.getBooks();
    var totalChapters = 0;
    var totalPdfs = 0;
    var langs = {};
    books.forEach(function (b) {
      langs[b.language || 'ta'] = true;
      if (b.contentType === 'pdf') totalPdfs++;
      else totalChapters += (b.chapters || []).length;
    });

    var firstChar = (a.nameTa || 'ஆ').trim().charAt(0);
    var bioText = state.bioLang === 'en' ? (a.bioEn || a.bioTa || '') : (a.bioTa || a.bioEn || '');
    var bioParagraphs = String(bioText).split(/\n\s*\n/).filter(Boolean);
    var dedication = MC.lang === 'en' ? (a.dedicationEn || a.dedicationTa) : (a.dedicationTa || a.dedicationEn);

    var aboutEl = el('about');
    aboutEl.innerHTML =
      '<div class="about-grid">' +
        '<div class="portrait-frame reveal-item">' +
          '<div class="portrait-inner">' +
            (a.photoDataUrl
              ? '<img src="' + MC.esc(a.photoDataUrl) + '" alt="' + MC.esc(a.nameEn || a.nameTa) + '" />'
              : '<div class="portrait-monogram"><div class="mono">' + MC.esc(firstChar) + '</div><span data-svg="lotus" aria-hidden="true"></span></div>') +
          '</div>' +
          '<div class="portrait-caption">' +
            '<span class="meta-label">' + MC.esc(MC.t('aboutPortraitLabel')) + '</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="aboutEditAuthorBtn" data-action="open-studio">' + MC.esc(MC.t('uploadPhoto')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="reveal-item" style="transition-delay:90ms">' +
          '<p class="eyebrow">' + MC.esc(MC.t('aboutEyebrow')) + '</p>' +
          '<h2 id="aboutHeading" class="about-name">' + MC.esc(a.nameTa || '') + '</h2>' +
          (a.nameEn ? '<p class="about-name-en">' + MC.esc(a.nameEn) + '</p>' : '') +
          (a.penName ? '<div class="about-pen">' + MC.esc(a.penName) + '</div>' : '') +
          (dedication ? '<p class="about-dedication">' + MC.esc(dedication) + '</p>' : '') +
          '<div class="bio-tabs" role="tablist">' +
            '<button type="button" role="tab" data-bio-lang="ta" aria-selected="' + (state.bioLang === 'ta' ? 'true' : 'false') + '">' + MC.esc(MC.t('bioTaTab')) + '</button>' +
            '<button type="button" role="tab" data-bio-lang="en" aria-selected="' + (state.bioLang === 'en' ? 'true' : 'false') + '">' + MC.esc(MC.t('bioEnTab')) + '</button>' +
          '</div>' +
          '<div class="bio-text' + (state.bioLang === 'en' ? ' is-en' : '') + '">' +
            bioParagraphs.map(function (p) { return '<p>' + MC.esc(p.trim()) + '</p>'; }).join('') +
          '</div>' +
          (a.quote ? '<blockquote class="pull-quote about-quote">' + MC.esc(a.quote) + '</blockquote>' : '') +
          '<p class="eyebrow" style="margin-bottom:10px">' + MC.esc(MC.t('keyThemes')) + '</p>' +
          '<ul class="about-themes">' +
            (a.themes || []).map(function (t) { return '<li>' + MC.esc(t) + '</li>'; }).join('') +
          '</ul>' +
          '<div class="counters">' +
            '<div class="counter"><strong>' + books.length + '</strong><span>' + MC.esc(MC.t('statBooks')) + '</span></div>' +
            '<div class="counter"><strong>' + totalChapters + '</strong><span>' + MC.esc(MC.t('statChapters')) + '</span></div>' +
            '<div class="counter"><strong>' + totalPdfs + '</strong><span>' + MC.esc(MC.t('statPdfs')) + '</span></div>' +
            '<div class="counter"><strong>' + Object.keys(langs).length + '</strong><span>' + MC.esc(MC.t('statLanguages')) + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    MC.injectSvgs(aboutEl);
    observeReveals();
    el('aboutEditAuthorBtn').onclick = function () {
      MC.studio.open('author');
    };
  }

  MC.renderAll = function () {
    MC.applyI18n();
    renderChrome();
    renderHero();
    renderLibrary();
    renderEras();
    renderAbout();
  };

  function wireEvents() {
    // Mobile menu toggle
    var navToggle = el('navToggle');
    var navLinks = el('navLinks');
    navToggle.onclick = function () {
      var open = !navLinks.classList.contains('open');
      navLinks.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    // Primary nav links
    document.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav]');
      if (nav) {
        var dest = nav.getAttribute('data-nav');
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        if (dest === 'studio') {
          e.preventDefault();
          MC.studio.open('books');
          return;
        }
        if (dest === 'top') {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        var targetSec = el(dest);
        if (targetSec) {
          e.preventDefault();
          targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      var langBtn = e.target.closest('[data-lang]');
      if (langBtn) {
        var nextLang = langBtn.getAttribute('data-lang');
        state.bioLang = nextLang;
        MC.setLang(nextLang);
        MC.renderAll();
        return;
      }

      var tabBtn = e.target.closest('[data-cat]');
      if (tabBtn) {
        state.category = tabBtn.getAttribute('data-cat');
        renderLibrary();
        return;
      }

      var themeBtn = e.target.closest('[data-theme-cat]');
      if (themeBtn) {
        state.category = themeBtn.getAttribute('data-theme-cat');
        renderLibrary();
        el('library').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      var bioTab = e.target.closest('[data-bio-lang]');
      if (bioTab) {
        state.bioLang = bioTab.getAttribute('data-bio-lang');
        renderAbout();
        return;
      }

      var jumpHint = e.target.closest('[data-jump-book]');
      if (jumpHint) {
        MC.reader.open(
          jumpHint.getAttribute('data-jump-book'),
          parseInt(jumpHint.getAttribute('data-jump-ch'), 10) || 0,
          0
        );
        return;
      }

      var openBook = e.target.closest('[data-open-book]');
      if (openBook) {
        MC.reader.open(openBook.getAttribute('data-open-book'));
        return;
      }

      var manageBook = e.target.closest('[data-manage-book]');
      if (manageBook) {
        MC.studio.open('editor', manageBook.getAttribute('data-manage-book'));
        return;
      }
    });

    // Keyboard activation on cover wrap
    el('bookGrid').addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.hasAttribute('data-open-book')) {
        e.preventDefault();
        MC.reader.open(e.target.getAttribute('data-open-book'));
      }
    });

    // Instant Search
    var searchIn = el('searchInput');
    var searchClear = el('searchClear');
    var onSearch = MC.debounce(function () {
      state.query = searchIn.value;
      searchClear.hidden = !state.query;
      renderBookGrid();
    }, 120);
    searchIn.addEventListener('input', onSearch);
    searchClear.onclick = function () {
      searchIn.value = '';
      state.query = '';
      searchClear.hidden = true;
      renderBookGrid();
      searchIn.focus();
    };

    // Tag Studio nav link & item for admin-only visibility
    var navStudioLink = MC.qs('.nav-studio');
    if (navStudioLink) {
      navStudioLink.setAttribute('data-action', 'open-studio');
      if (navStudioLink.parentElement && navStudioLink.parentElement.tagName === 'LI') {
        navStudioLink.parentElement.setAttribute('data-action', 'open-studio');
      }
    }

    // Secret Admin Trigger: 5 rapid clicks within 2 seconds on footer copyright
    var footerCopy = el('footerCopy');
    if (footerCopy) {
      var clickTimes = [];
      footerCopy.addEventListener('click', function (e) {
        var now = Date.now();
        clickTimes = clickTimes.filter(function (t) { return (now - t) <= 2000; });
        clickTimes.push(now);
        if (clickTimes.length >= 5) {
          clickTimes = [];
          e.preventDefault();
          if (window.getSelection) {
            try { window.getSelection().removeAllRanges(); } catch (err) {}
          }
          if (MC.studio && MC.studio.requestAdminAccess) {
            MC.studio.requestAdminAccess();
          }
        }
      });
    }
  }

  function runEntrance() {
    var preloader = el('preloader');
    if (prefersReducedMotion()) {
      if (preloader) preloader.hidden = true;
      state.entranceDone = true;
      observeReveals();
      return;
    }

    var elapsed = Date.now() - state.bootTime;
    var holdMs = Math.max(0, 1800 - elapsed);

    setTimeout(function () {
      document.body.classList.remove('mc-entering');
      document.body.classList.add('mc-entered');
      if (preloader) preloader.classList.add('is-lifting');

      setTimeout(function () {
        if (preloader) preloader.hidden = true;
      }, 1150);

      setTimeout(function () {
        document.body.classList.remove('mc-entered');
        state.entranceDone = true;
      }, 1750);
    }, holdMs);
  }

  function checkAdminUrlTrigger() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('admin') === 'true') {
        params.delete('admin');
        var nextSearch = params.toString();
        var cleanUrl = window.location.pathname + (nextSearch ? '?' + nextSearch : '') + window.location.hash;
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, cleanUrl);
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  MC.boot = function () {
    state.bootTime = Date.now();
    var hasAdminUrlParam = checkAdminUrlTrigger();
    if (!prefersReducedMotion()) {
      document.body.classList.add('mc-entering');
    }
    MC.injectSvgs(document);
    state.bioLang = MC.lang;
    MC.db.init().then(function () {
      MC.reader.init();
      MC.studio.init();
      wireEvents();
      MC.renderAll();
      runEntrance();
      if (hasAdminUrlParam && MC.studio && MC.studio.requestAdminAccess) {
        MC.studio.requestAdminAccess();
      }
    });
  };
})(window.MC = window.MC || {});
