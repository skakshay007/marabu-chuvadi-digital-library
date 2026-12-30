/* =====================================================================
   மரபுச் சுவடி — Distraction-Free Heritage Book Reader (Chapters + PDF)
   ===================================================================== */
(function (MC) {
  'use strict';

  var SPACING_MAP = { compact: '1.55', comfortable: '1.85', wide: '2.15' };
  var PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  var state = {
    open: false,
    book: null,
    chapterIndex: 0,
    prefs: { fontSize: 19, spacing: 'comfortable', theme: 'parchment' },
    pdfDoc: null,
    pdfUrl: null,
    pdfPage: 1,
    pdfTotal: 1,
    pdfScale: 1.2,
    pdfRendering: false,
    pdfjsPromise: null
  };

  function el(id) { return document.getElementById(id); }

  function applyPrefs() {
    var r = el('reader');
    if (!r) return;
    var p = state.prefs;
    r.setAttribute('data-theme', p.theme);
    r.style.setProperty('--r-fs', p.fontSize + 'px');
    r.style.setProperty('--r-lh', SPACING_MAP[p.spacing] || '1.85');
    el('fontValue').textContent = String(p.fontSize);

    MC.qsa('#spacingGroup [data-spacing]').forEach(function (btn) {
      var active = btn.getAttribute('data-spacing') === p.spacing;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    MC.qsa('#themeGroup [data-theme-set]').forEach(function (btn) {
      var active = btn.getAttribute('data-theme-set') === p.theme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (state.book && state.book.contentType === 'pdf' && state.pdfDoc) {
      var cvs = MC.qs('#pdfCanvas');
      if (cvs) cvs.classList.toggle('dim', p.theme === 'night');
    }
  }

  function setDrawerOpen(flag) {
    var drawer = el('readerDrawer');
    var scrim = el('drawerScrim');
    var toggle = el('tocToggle');
    drawer.classList.toggle('open', flag);
    drawer.setAttribute('aria-hidden', flag ? 'false' : 'true');
    toggle.setAttribute('aria-expanded', flag ? 'true' : 'false');
    scrim.hidden = !flag;
  }

  function setCustomizerOpen(flag) {
    var ctrl = el('readerControls');
    var btn = el('customizerToggle');
    ctrl.classList.toggle('open', flag);
    btn.setAttribute('aria-expanded', flag ? 'true' : 'false');
  }

  function renderDrawer() {
    var book = state.book;
    if (!book) return;
    var author = MC.db.getAuthor();
    var isEn = book.language === 'en';
    var authorName = book.author || (isEn ? author.nameEn : author.nameTa);

    var dBook = el('drawerBook');
    dBook.innerHTML = MC.renderCoverFace(book, authorName) +
      '<div><h4 class="' + (isEn ? 'is-en' : '') + '">' + MC.esc(book.title) + '</h4>' +
      '<p>' + MC.esc(authorName) + ' · ' + MC.esc(book.year || '') + '</p></div>';

    var toc = el('tocList');
    if (book.contentType === 'pdf') {
      toc.innerHTML = '<li class="current"><button type="button" data-pdf-jump="1">' +
        '<span class="toc-num">PDF</span>' +
        '<span class="toc-title">' + MC.esc(book.pdfName || book.title) + '</span>' +
        '</button></li>';
    } else {
      var chapters = book.chapters || [];
      toc.innerHTML = chapters.map(function (ch, idx) {
        var cur = idx === state.chapterIndex ? ' class="current"' : '';
        return '<li' + cur + '><button type="button" data-ch-jump="' + idx + '" class="' + (isEn ? 'is-en' : '') + '">' +
          '<span class="toc-num">' + MC.esc(String(ch.number || (idx + 1)).padStart(2, '0')) + '</span>' +
          '<span class="toc-title">' + MC.esc(ch.title) + '</span>' +
          '</button></li>';
      }).join('');
    }
    renderBookmarksList();
  }

  function renderBookmarksList() {
    var listEl = el('bookmarkList');
    if (!state.book) return;
    var bms = MC.db.getBookmarks(state.book.id);
    if (!bms.length) {
      listEl.innerHTML = '<li class="bookmark-empty" style="border:0;background:none;padding:4px 0">' + MC.esc(MC.t('noBookmarks')) + '</li>';
      return;
    }
    listEl.innerHTML = bms.map(function (bm) {
      var label = bm.label || '';
      var pct = typeof bm.scrollRatio === 'number' ? Math.round(bm.scrollRatio * 100) + '%' : '';
      var meta = [bm.dateStr || '', pct].filter(Boolean).join(' · ');
      return '<li>' +
        '<button type="button" class="bm-go" data-bm-go="' + MC.esc(bm.id) + '">' +
          MC.esc(label) +
          (meta ? '<small>' + MC.esc(meta) + '</small>' : '') +
        '</button>' +
        '<button type="button" class="bm-del" data-bm-del="' + MC.esc(bm.id) + '" aria-label="Remove bookmark">×</button>' +
      '</li>';
    }).join('');
  }

  function updateBookmarkBtnState() {
    var btn = el('bookmarkBtn');
    if (!btn || !state.book) return;
    var bms = MC.db.getBookmarks(state.book.id);
    var match = bms.some(function (bm) {
      if (state.book.contentType === 'pdf') return bm.pdfPage === state.pdfPage;
      return bm.chapterIndex === state.chapterIndex;
    });
    btn.setAttribute('aria-pressed', match ? 'true' : 'false');
  }

  function updateProgressBar() {
    var prog = el('readerProgress');
    var scroller = el('readerScroll');
    if (!prog || !scroller) return;
    if (state.book && state.book.contentType === 'pdf') {
      var pctPdf = state.pdfTotal > 0 ? Math.round((state.pdfPage / state.pdfTotal) * 100) : 100;
      prog.style.width = pctPdf + '%';
      return;
    }
    var max = scroller.scrollHeight - scroller.clientHeight;
    var ratio = max > 0 ? MC.clamp(scroller.scrollTop / max, 0, 1) : 1;
    prog.style.width = Math.round(ratio * 100) + '%';
  }

  var saveScrollDebounced = MC.debounce(function () {
    if (!state.open || !state.book || state.book.contentType === 'pdf') return;
    var scroller = el('readerScroll');
    var max = scroller.scrollHeight - scroller.clientHeight;
    var ratio = max > 0 ? MC.clamp(scroller.scrollTop / max, 0, 1) : 0;
    MC.db.saveProgress(state.book.id, {
      chapterIndex: state.chapterIndex,
      chapterNumber: (state.book.chapters[state.chapterIndex] && state.book.chapters[state.chapterIndex].number) || (state.chapterIndex + 1),
      scrollRatio: ratio
    });
  }, 300);

  function renderChapterView(restoreRatio) {
    var book = state.book;
    var chapters = book.chapters || [];
    var canvas = el('readerCanvas');
    canvas.classList.remove('pdf-mode');

    if (!chapters.length) {
      canvas.innerHTML = '<div class="empty-state"><span data-svg="lotus"></span><h3>No chapters in this volume</h3></div>';
      MC.injectSvgs(canvas);
      return;
    }

    state.chapterIndex = MC.clamp(state.chapterIndex, 0, chapters.length - 1);
    var ch = chapters[state.chapterIndex];
    var isEn = book.language === 'en';
    var enCls = isEn ? ' is-en' : '';
    var author = MC.db.getAuthor();
    var authorName = book.author || (isEn ? author.nameEn : author.nameTa);
    var mins = MC.estimateChapterMinutes(ch, book.language);

    el('chapterSelectWrap').hidden = false;
    el('chapterSelect').innerHTML = chapters.map(function (c, i) {
      var num = c.number || (i + 1);
      return '<option value="' + i + '"' + (i === state.chapterIndex ? ' selected' : '') + '>' +
        MC.esc((isEn ? 'Ch. ' : 'அத். ') + num + ' — ' + c.title) +
      '</option>';
    }).join('');

    var prevCh = state.chapterIndex > 0 ? chapters[state.chapterIndex - 1] : null;
    var nextCh = state.chapterIndex < chapters.length - 1 ? chapters[state.chapterIndex + 1] : null;

    canvas.innerHTML =
      '<header class="chapter-head">' +
        '<div class="ch-book">' + MC.esc(book.title) + '</div>' +
        '<div class="ch-num' + enCls + '">' + MC.esc((isEn ? 'Chapter ' : 'அத்தியாயம் ') + (ch.number || (state.chapterIndex + 1))) + '</div>' +
        '<h1 class="' + (isEn ? 'is-en' : '') + '">' + MC.esc(ch.title) + '</h1>' +
        '<span class="ch-orn" aria-hidden="true">' + MC.svg('lotus') + '</span>' +
        '<div class="ch-time">' + mins + ' ' + MC.esc(MC.t('minutes')) + ' · ' + MC.esc(authorName) + '</div>' +
      '</header>' +
      '<div class="chapter-body' + enCls + '">' +
        MC.parseChapter(ch.content, book.language) +
        '<span class="chapter-end" aria-hidden="true">' + MC.svg('lotus') + '</span>' +
      '</div>' +
      '<nav class="chapter-nav" aria-label="Chapter navigation">' +
        '<button type="button" class="cn-prev' + enCls + '" id="prevChapterBtn"' + (prevCh ? '' : ' disabled') + '>' +
          '<span class="cn-dir">← ' + MC.esc(MC.t('prevChapter')) + '</span>' +
          '<span class="cn-title">' + MC.esc(prevCh ? prevCh.title : MC.t('startOfBook')) + '</span>' +
        '</button>' +
        '<button type="button" class="cn-next' + enCls + '" id="nextChapterBtn"' + (nextCh ? '' : ' disabled') + '>' +
          '<span class="cn-dir">' + MC.esc(MC.t('nextChapter')) + ' →</span>' +
          '<span class="cn-title">' + MC.esc(nextCh ? nextCh.title : MC.t('endOfBook')) + '</span>' +
        '</button>' +
      '</nav>' +
      '<p class="reader-colophon">மரபுச் சுவடி · MARABU CHUVADI ARCHIVE</p>';

    el('prevChapterBtn').onclick = function () {
      if (state.chapterIndex > 0) goToChapter(state.chapterIndex - 1, 0);
    };
    el('nextChapterBtn').onclick = function () {
      if (state.chapterIndex < chapters.length - 1) goToChapter(state.chapterIndex + 1, 0);
    };

    renderDrawer();
    updateBookmarkBtnState();

    var scroller = el('readerScroll');
    requestAnimationFrame(function () {
      var max = scroller.scrollHeight - scroller.clientHeight;
      scroller.scrollTop = (typeof restoreRatio === 'number' && max > 0) ? Math.round(restoreRatio * max) : 0;
      updateProgressBar();
      MC.db.saveProgress(book.id, {
        chapterIndex: state.chapterIndex,
        chapterNumber: ch.number || (state.chapterIndex + 1),
        scrollRatio: typeof restoreRatio === 'number' ? restoreRatio : 0
      });
    });
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (state.pdfjsPromise) return state.pdfjsPromise;
    state.pdfjsPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.async = true;
      s.onload = function () {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('pdfjsLib unavailable'));
        }
      };
      s.onerror = function () { reject(new Error('Failed to load PDF.js')); };
      document.head.appendChild(s);
    });
    return state.pdfjsPromise;
  }

  function renderPdfPage() {
    if (!state.pdfDoc || state.pdfRendering) return;
    state.pdfRendering = true;
    var pageNum = MC.clamp(state.pdfPage, 1, state.pdfTotal);
    state.pdfPage = pageNum;
    var pageInput = el('pdfPageInput');
    if (pageInput) pageInput.value = String(pageNum);
    var totalEl = el('pdfTotal');
    if (totalEl) totalEl.textContent = '/ ' + state.pdfTotal;
    var zoomEl = el('pdfZoomVal');
    if (zoomEl) zoomEl.textContent = Math.round(state.pdfScale * 100) + '%';

    MC.db.saveProgress(state.book.id, { pdfPage: pageNum, scrollRatio: pageNum / state.pdfTotal });
    updateProgressBar();
    updateBookmarkBtnState();

    state.pdfDoc.getPage(pageNum).then(function (page) {
      var viewport = page.getViewport({ scale: state.pdfScale * (window.devicePixelRatio > 1 ? 1.25 : 1) });
      var frame = el('pdfFrame');
      if (!frame) { state.pdfRendering = false; return; }
      var canvas = el('pdfCanvas');
      if (!canvas) {
        frame.innerHTML = '<canvas id="pdfCanvas"></canvas>';
        canvas = el('pdfCanvas');
      }
      canvas.classList.toggle('dim', state.prefs.theme === 'night');
      canvas.style.opacity = '.6';
      var ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = Math.round(viewport.width / (window.devicePixelRatio > 1 ? 1.25 : 1)) + 'px';

      return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
        canvas.style.opacity = '1';
        state.pdfRendering = false;
      });
    }).catch(function () {
      state.pdfRendering = false;
      renderPdfIframeFallback();
    });
  }

  function renderPdfIframeFallback() {
    var frame = el('pdfFrame');
    if (!frame || !state.pdfUrl) return;
    frame.innerHTML = '<iframe src="' + MC.esc(state.pdfUrl) + '#page=' + state.pdfPage + '" title="' + MC.esc(state.book.title) + '"></iframe>';
  }

  function renderPdfView(initialPage) {
    var book = state.book;
    var canvas = el('readerCanvas');
    canvas.classList.add('pdf-mode');
    el('chapterSelectWrap').hidden = true;
    state.pdfPage = initialPage || 1;
    state.pdfDoc = null;

    canvas.innerHTML =
      '<header class="chapter-head" style="margin-bottom:24px">' +
        '<div class="ch-book">' + MC.esc(MC.t('pdfEdition')) + '</div>' +
        '<h1 class="' + (book.language === 'en' ? 'is-en' : '') + '">' + MC.esc(book.title) + '</h1>' +
      '</header>' +
      '<div class="pdf-toolbar">' +
        '<button type="button" class="rbtn" id="pdfPrev">' + MC.esc(MC.t('prevPage')) + '</button>' +
        '<input type="number" id="pdfPageInput" min="1" value="' + state.pdfPage + '" aria-label="Page number" />' +
        '<span class="pdf-total" id="pdfTotal">/ —</span>' +
        '<button type="button" class="rbtn" id="pdfNext">' + MC.esc(MC.t('nextPage')) + '</button>' +
        '<span class="sep" aria-hidden="true"></span>' +
        '<button type="button" class="rbtn" id="pdfZoomOut" aria-label="Zoom out">−</button>' +
        '<span class="pdf-zoom" id="pdfZoomVal">' + Math.round(state.pdfScale * 100) + '%</span>' +
        '<button type="button" class="rbtn" id="pdfZoomIn" aria-label="Zoom in">+</button>' +
        '<span class="sep" aria-hidden="true"></span>' +
        '<a class="rbtn" id="pdfDownload" download="' + MC.esc((book.pdfName || book.title || 'book') + '.pdf') + '">' + MC.esc(MC.t('downloadPdf')) + '</a>' +
      '</div>' +
      '<div class="pdf-frame" id="pdfFrame"><div class="pdf-loading">Loading PDF manuscript…</div></div>';

    renderDrawer();
    updateBookmarkBtnState();

    el('pdfPrev').onclick = function () {
      if (state.pdfPage > 1) { state.pdfPage--; renderPdfPage(); }
    };
    el('pdfNext').onclick = function () {
      if (state.pdfPage < state.pdfTotal) { state.pdfPage++; renderPdfPage(); }
    };
    el('pdfPageInput').onchange = function (e) {
      var n = parseInt(e.target.value, 10);
      if (!isNaN(n)) {
        state.pdfPage = MC.clamp(n, 1, state.pdfTotal);
        if (state.pdfDoc) renderPdfPage();
        else renderPdfIframeFallback();
      }
    };
    el('pdfZoomOut').onclick = function () {
      state.pdfScale = MC.clamp(Number((state.pdfScale - 0.15).toFixed(2)), 0.6, 2.4);
      if (state.pdfDoc) renderPdfPage();
    };
    el('pdfZoomIn').onclick = function () {
      state.pdfScale = MC.clamp(Number((state.pdfScale + 0.15).toFixed(2)), 0.6, 2.4);
      if (state.pdfDoc) renderPdfPage();
    };

    Promise.all([MC.db.getPdfObjectUrl(book), MC.db.getPdfBuffer(book)]).then(function (res) {
      var url = res[0];
      var buf = res[1];
      state.pdfUrl = url;
      var dl = el('pdfDownload');
      if (dl && url) dl.href = url;
      else if (dl) dl.hidden = true;

      if (!url && !buf) {
        el('pdfFrame').innerHTML = '<div class="empty-state"><p>' + MC.esc(MC.t('pdfRenderError')) + '</p></div>';
        return;
      }

      loadPdfJs().then(function (pdfjs) {
        var src = buf ? { data: new Uint8Array(buf.slice(0)) } : url;
        return pdfjs.getDocument(src).promise;
      }).then(function (pdfDoc) {
        state.pdfDoc = pdfDoc;
        state.pdfTotal = pdfDoc.numPages || 1;
        state.pdfPage = MC.clamp(state.pdfPage, 1, state.pdfTotal);
        renderPdfPage();
      }).catch(function () {
        renderPdfIframeFallback();
      });
    });
  }

  function goToChapter(index, scrollRatio) {
    state.chapterIndex = index;
    renderChapterView(scrollRatio);
    setDrawerOpen(false);
  }

  MC.reader = {
    init: function () {
      state.prefs = MC.db.getReaderPrefs();
      applyPrefs();

      el('readerBack').onclick = function () { MC.reader.close(); };
      el('tocToggle').onclick = function () {
        setDrawerOpen(!el('readerDrawer').classList.contains('open'));
      };
      el('tocClose').onclick = function () { setDrawerOpen(false); };
      el('drawerScrim').onclick = function () { setDrawerOpen(false); };

      el('customizerToggle').onclick = function (e) {
        e.stopPropagation();
        setCustomizerOpen(!el('readerControls').classList.contains('open'));
      };
      document.addEventListener('click', function (e) {
        var ctrl = el('readerControls');
        var btn = el('customizerToggle');
        if (ctrl && ctrl.classList.contains('open') && !ctrl.contains(e.target) && e.target !== btn) {
          setCustomizerOpen(false);
        }
      });

      el('chapterSelect').onchange = function (e) {
        goToChapter(parseInt(e.target.value, 10) || 0, 0);
      };

      el('fontDown').onclick = function () {
        state.prefs.fontSize = MC.clamp(state.prefs.fontSize - 1, 16, 28);
        MC.db.saveReaderPrefs(state.prefs);
        applyPrefs();
      };
      el('fontUp').onclick = function () {
        state.prefs.fontSize = MC.clamp(state.prefs.fontSize + 1, 16, 28);
        MC.db.saveReaderPrefs(state.prefs);
        applyPrefs();
      };

      el('spacingGroup').onclick = function (e) {
        var btn = e.target.closest('[data-spacing]');
        if (!btn) return;
        state.prefs.spacing = btn.getAttribute('data-spacing');
        MC.db.saveReaderPrefs(state.prefs);
        applyPrefs();
      };

      el('themeGroup').onclick = function (e) {
        var btn = e.target.closest('[data-theme-set]');
        if (!btn) return;
        state.prefs.theme = btn.getAttribute('data-theme-set');
        MC.db.saveReaderPrefs(state.prefs);
        applyPrefs();
      };

      el('bookmarkBtn').onclick = function () {
        if (!state.book) return;
        var btn = el('bookmarkBtn');
        var bms = MC.db.getBookmarks(state.book.id);
        var scroller = el('readerScroll');
        var max = scroller.scrollHeight - scroller.clientHeight;
        var ratio = max > 0 ? MC.clamp(scroller.scrollTop / max, 0, 1) : 0;

        if (state.book.contentType === 'pdf') {
          var existingPdf = bms.find(function (b) { return b.pdfPage === state.pdfPage; });
          if (existingPdf) {
            MC.db.removeBookmark(existingPdf.id);
            MC.toast(MC.t('bookmarkRemoved'));
          } else {
            MC.db.addBookmark({
              bookId: state.book.id,
              pdfPage: state.pdfPage,
              label: (MC.lang === 'en' ? 'Page ' : 'பக்கம் ') + state.pdfPage,
              dateStr: MC.formatMastheadDate(MC.lang)
            });
            MC.toast(MC.t('bookmarkAdded'));
          }
        } else {
          var ch = state.book.chapters[state.chapterIndex];
          var existingCh = bms.find(function (b) {
            return b.chapterIndex === state.chapterIndex && Math.abs((b.scrollRatio || 0) - ratio) < 0.08;
          });
          if (existingCh) {
            MC.db.removeBookmark(existingCh.id);
            MC.toast(MC.t('bookmarkRemoved'));
          } else {
            MC.db.addBookmark({
              bookId: state.book.id,
              chapterIndex: state.chapterIndex,
              scrollRatio: ratio,
              label: (ch ? (MC.t('chapterPrefix') + ' ' + (ch.number || (state.chapterIndex + 1)) + ': ' + ch.title) : ''),
              dateStr: MC.formatMastheadDate(MC.lang)
            });
            MC.toast(MC.t('bookmarkAdded'));
          }
        }

        btn.classList.remove('pulse');
        void btn.offsetWidth;
        btn.classList.add('pulse');
        renderBookmarksList();
        updateBookmarkBtnState();
      };

      el('readerDrawer').onclick = function (e) {
        var jump = e.target.closest('[data-ch-jump]');
        if (jump) {
          goToChapter(parseInt(jump.getAttribute('data-ch-jump'), 10) || 0, 0);
          return;
        }
        var bmGo = e.target.closest('[data-bm-go]');
        if (bmGo) {
          var id = bmGo.getAttribute('data-bm-go');
          var bm = MC.db.getBookmarks(state.book.id).find(function (x) { return x.id === id; });
          if (bm) {
            if (state.book.contentType === 'pdf') {
              state.pdfPage = bm.pdfPage || 1;
              if (state.pdfDoc) renderPdfPage();
              else renderPdfIframeFallback();
            } else {
              goToChapter(bm.chapterIndex || 0, bm.scrollRatio || 0);
            }
            setDrawerOpen(false);
          }
          return;
        }
        var bmDel = e.target.closest('[data-bm-del]');
        if (bmDel) {
          MC.db.removeBookmark(bmDel.getAttribute('data-bm-del'));
          renderBookmarksList();
          updateBookmarkBtnState();
          MC.toast(MC.t('bookmarkRemoved'));
        }
      };

      el('readerScroll').addEventListener('scroll', function () {
        updateProgressBar();
        saveScrollDebounced();
      });

      document.addEventListener('keydown', function (e) {
        if (!state.open) return;
        if (e.key === 'Escape') {
          if (el('readerDrawer').classList.contains('open')) setDrawerOpen(false);
          else if (el('readerControls').classList.contains('open')) setCustomizerOpen(false);
          else MC.reader.close();
        } else if (e.key === 'ArrowLeft' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
          if (state.book && state.book.contentType !== 'pdf' && state.chapterIndex > 0) {
            goToChapter(state.chapterIndex - 1, 0);
          }
        } else if (e.key === 'ArrowRight' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
          if (state.book && state.book.contentType !== 'pdf' && state.chapterIndex < (state.book.chapters || []).length - 1) {
            goToChapter(state.chapterIndex + 1, 0);
          }
        }
      });
    },

    open: function (bookId, chapterIndexOverride, scrollRatioOverride) {
      var book = MC.db.getBook(bookId);
      if (!book) return;
      state.book = book;
      state.open = true;

      var progress = MC.db.getProgress(book.id);
      var titleEl = el('readerBookTitle');
      titleEl.textContent = book.title;
      titleEl.classList.toggle('is-en', book.language === 'en');

      el('reader').hidden = false;
      document.body.classList.add('no-scroll');
      setDrawerOpen(false);
      setCustomizerOpen(false);
      applyPrefs();

      if (book.contentType === 'pdf') {
        var page = (typeof chapterIndexOverride === 'number' && chapterIndexOverride > 0)
          ? chapterIndexOverride
          : (progress && progress.pdfPage ? progress.pdfPage : 1);
        renderPdfView(page);
      } else {
        var chIdx = typeof chapterIndexOverride === 'number'
          ? chapterIndexOverride
          : (progress && typeof progress.chapterIndex === 'number' ? progress.chapterIndex : 0);
        var ratio = typeof scrollRatioOverride === 'number'
          ? scrollRatioOverride
          : (typeof chapterIndexOverride === 'number' ? 0 : (progress && progress.scrollRatio) || 0);
        state.chapterIndex = chIdx;
        renderChapterView(ratio);
      }
    },

    close: function () {
      state.open = false;
      state.pdfDoc = null;
      el('reader').hidden = true;
      document.body.classList.remove('no-scroll');
      if (MC.renderAll) MC.renderAll();
    }
  };
})(window.MC = window.MC || {});
