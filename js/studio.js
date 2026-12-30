/* =====================================================================
   மரபுச் சுவடி — Author Studio (Book Upload, Edit, Author & Backup)
   =====================================================================
   ADMIN ACCESS CONFIGURATION:
   Change ADMIN_PASSCODE below anytime to update your Author Studio PIN.
   Unlock via URL (?admin=true) or by clicking the footer copyright 5 times.
   ===================================================================== */
const ADMIN_PASSCODE = "2026";

(function (MC) {
  'use strict';

  var ADMIN_STORAGE_KEY = 'mc_admin_unlocked';

  var state = {
    open: false,
    tab: 'books',
    editingBook: null,
    pendingPdf: null,
    collapsedChapters: {}
  };

  function isAdminUnlocked() {
    try {
      return sessionStorage.getItem(ADMIN_STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function syncAdminState() {
    if (isAdminUnlocked()) {
      document.body.classList.add('mc-admin-mode');
    } else {
      document.body.classList.remove('mc-admin-mode');
    }
  }

  function el(id) { return document.getElementById(id); }

  function isTa() { return MC.lang === 'ta'; }

  function txt(ta, en) { return isTa() ? ta : en; }

  function newEmptyBook() {
    var author = MC.db.getAuthor();
    return {
      id: MC.uid('book'),
      title: '',
      subtitle: '',
      author: author.nameTa || author.nameEn || '',
      language: 'ta',
      year: new Date().getFullYear(),
      category: 'cultural',
      coverPalette: 'kumkum',
      coverImageData: '',
      coverImageUrl: '',
      synopsis: '',
      quote: '',
      contentType: 'chapters',
      chapters: [
        { id: MC.uid('ch'), number: 1, title: '', content: '' }
      ]
    };
  }

  function cloneBookForEdit(book) {
    var copy = JSON.parse(JSON.stringify(book));
    if (!Array.isArray(copy.chapters) || !copy.chapters.length) {
      copy.chapters = [{ id: MC.uid('ch'), number: 1, title: '', content: '' }];
    }
    return copy;
  }

  function resizeImageFile(file, maxW) {
    return MC.readFileAsDataURL(file).then(function (dataUrl) {
      if (file.size <= 250 * 1024) return dataUrl;
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var scale = img.width > maxW ? (maxW / img.width) : 1;
          var w = Math.round(img.width * scale);
          var h = Math.round(img.height * scale);
          var c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.86));
        };
        img.onerror = function () { resolve(dataUrl); };
        img.src = dataUrl;
      });
    });
  }

  function setActiveTabButton() {
    MC.qsa('[data-studio-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-studio-tab') === state.tab);
    });
  }

  function render() {
    setActiveTabButton();
    var main = el('studioMain');
    if (!main) return;
    if (state.tab === 'books') renderBooksTab(main);
    else if (state.tab === 'editor') renderEditorTab(main);
    else if (state.tab === 'author') renderAuthorTab(main);
    else if (state.tab === 'backup') renderBackupTab(main);
    MC.injectSvgs(main);
  }

  /* ---------------- TAB 1: MANAGE BOOKS ---------------- */
  function renderBooksTab(main) {
    var books = MC.db.getBooks();
    var featuredId = MC.db.getFeaturedId();
    var author = MC.db.getAuthor();

    var rowsHtml = books.map(function (b) {
      var isFeat = b.id === featuredId;
      var isEn = b.language === 'en';
      var metaParts = [
        b.language === 'ta' ? 'தமிழ்' : 'English',
        MC.catShort(b.category),
        b.year || '',
        b.contentType === 'pdf'
          ? ('PDF' + (b.pdfSize ? ' (' + MC.formatBytes(b.pdfSize) + ')' : ''))
          : ((b.chapters ? b.chapters.length : 0) + ' ' + MC.t('chaptersLabel'))
      ].filter(Boolean);

      return '<div class="manage-row" data-book-id="' + MC.esc(b.id) + '">' +
        MC.renderCoverFace(b, author.nameTa) +
        '<div>' +
          (isFeat ? '<span class="featured-flag">✦ ' + txt('முகப்பு சிறப்பு நூல்', 'Featured on Hero') + '</span>' : '') +
          '<h3 class="' + (isEn ? 'is-en' : '') + '">' + MC.esc(b.title) + '</h3>' +
          '<div class="card-meta">' + metaParts.map(function (m) { return '<span>' + MC.esc(m) + '</span>'; }).join('') + '</div>' +
        '</div>' +
        '<div class="manage-actions">' +
          (!isFeat ? '<button type="button" class="btn btn-ghost btn-sm" data-feat="' + MC.esc(b.id) + '">' + txt('முகப்பில் வை', 'Feature') + '</button>' : '') +
          '<button type="button" class="btn btn-ghost btn-sm" data-read="' + MC.esc(b.id) + '">' + txt('வாசி', 'Read') + '</button>' +
          '<button type="button" class="btn btn-brass btn-sm" data-edit="' + MC.esc(b.id) + '">' + txt('திருத்து', 'Edit') + '</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-del="' + MC.esc(b.id) + '">' + txt('நீக்கு', 'Delete') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    main.innerHTML =
      '<div class="studio-panel">' +
        '<div class="panel-head">' +
          '<div>' +
            '<h2>' + txt('நூலகத் தொகுப்பு நிர்வாகம்', 'Archive Catalog Management') + '</h2>' +
            '<p>' + txt('புதிய நூல்களைச் சேர்க்கலாம், அத்தியாயங்களைத் திருத்தலாம் அல்லது முகப்பு நூலை மாற்றலாம்.', 'Publish new volumes, edit chapters or PDFs, and choose the hero volume.') + '</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="studioNewBookBtn">+ ' + txt('புதிய நூல் சேர்க்க', 'Add New Volume') + '</button>' +
        '</div>' +
        '<div class="manage-list">' +
          (rowsHtml || '<div class="empty-state"><p>' + txt('நூல்கள் எதுவும் இல்லை.', 'No volumes yet.') + '</p></div>') +
        '</div>' +
      '</div>';

    el('studioNewBookBtn').onclick = function () {
      state.editingBook = newEmptyBook();
      state.pendingPdf = null;
      state.collapsedChapters = {};
      state.tab = 'editor';
      render();
    };

    main.onclick = function (e) {
      var featBtn = e.target.closest('[data-feat]');
      if (featBtn) {
        MC.db.setFeaturedId(featBtn.getAttribute('data-feat')).then(function () {
          MC.toast(txt('முகப்பு சிறப்பு நூல் மாற்றப்பட்டது', 'Featured volume updated'));
          render();
          if (MC.renderAll) MC.renderAll();
        });
        return;
      }
      var readBtn = e.target.closest('[data-read]');
      if (readBtn) {
        MC.studio.close();
        MC.reader.open(readBtn.getAttribute('data-read'));
        return;
      }
      var editBtn = e.target.closest('[data-edit]');
      if (editBtn) {
        var b = MC.db.getBook(editBtn.getAttribute('data-edit'));
        if (b) {
          state.editingBook = cloneBookForEdit(b);
          state.pendingPdf = null;
          state.collapsedChapters = {};
          state.tab = 'editor';
          render();
        }
        return;
      }
      var delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        var id = delBtn.getAttribute('data-del');
        var target = MC.db.getBook(id);
        MC.confirm({
          title: txt('நூலை நீக்கவா?', 'Delete this volume?'),
          body: txt('“' + (target ? target.title : '') + '” நூல் நிரந்தரமாக நீக்கப்படும்.', '“' + (target ? target.title : '') + '” will be permanently removed from this library.'),
          okText: MC.t('delete'),
          danger: true
        }).then(function (yes) {
          if (!yes) return;
          MC.db.deleteBook(id).then(function () {
            MC.toast(txt('நூல் நீக்கப்பட்டது', 'Volume deleted'));
            render();
            if (MC.renderAll) MC.renderAll();
          });
        });
      }
    };
  }

  /* ---------------- TAB 2: BOOK EDITOR / UPLOAD ---------------- */
  function renderEditorTab(main) {
    if (!state.editingBook) {
      state.editingBook = newEmptyBook();
      state.pendingPdf = null;
      state.collapsedChapters = {};
    }
    var b = state.editingBook;
    var isEditingExisting = !!MC.db.getBook(b.id);
    var author = MC.db.getAuthor();

    var catOptions = MC.CATEGORIES.filter(function (c) { return c.key !== 'all'; }).map(function (c) {
      return '<option value="' + MC.esc(c.key) + '"' + (b.category === c.key ? ' selected' : '') + '>' +
        MC.esc(c.ta + ' · ' + c.en) + '</option>';
    }).join('');

    var paletteBtns = MC.PALETTES.map(function (p) {
      var sel = (b.coverPalette || 'kumkum') === p.key;
      return '<button type="button" class="pal-' + p.key + '" data-pal="' + p.key + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + MC.esc(p.label) + '"></button>';
    }).join('');

    main.innerHTML =
      '<div class="studio-panel">' +
        '<div class="panel-head">' +
          '<div>' +
            '<h2>' + (isEditingExisting ? txt('நூலைத் திருத்துக', 'Edit Volume') : txt('புதிய நூல் பதிவேற்றம்', 'Publish New Volume')) + '</h2>' +
            '<p>' + txt('தமிழ் அல்லது ஆங்கில நூல்களை அத்தியாயங்களாகவோ PDF கோப்பாகவோ சேமிக்கலாம்.', 'Add Tamil or English books chapter-by-chapter or upload a complete PDF manuscript.') + '</p>' +
          '</div>' +
        '</div>' +

        '<form id="bookEditorForm" novalidate>' +
          '<div class="form-grid">' +
            '<label class="field full" id="fldTitle">' +
              '<span>' + txt('நூலின் தலைப்பு', 'Book Title') + ' <em>*</em></span>' +
              '<input type="text" id="inTitle" value="' + MC.esc(b.title) + '" placeholder="' + txt('எ.கா. வேத காலமும் தமிழ் மரபும்', 'e.g. Foundations of Temple Iconography') + '" required />' +
            '</label>' +

            '<label class="field">' +
              '<span>' + txt('துணைத் தலைப்பு', 'Subtitle') + '</span>' +
              '<input type="text" id="inSubtitle" value="' + MC.esc(b.subtitle || '') + '" placeholder="' + txt('குறுகிய அறிமுக வரி', 'Brief subtitle line') + '" />' +
            '</label>' +

            '<label class="field">' +
              '<span>' + txt('நூலாசிரியர் பெயர்', 'Author Name') + '</span>' +
              '<input type="text" id="inAuthor" value="' + MC.esc(b.author || author.nameTa) + '" />' +
            '</label>' +

            '<label class="field">' +
              '<span>' + txt('மொழி', 'Language') + '</span>' +
              '<select id="inLang">' +
                '<option value="ta"' + (b.language === 'ta' ? ' selected' : '') + '>தமிழ் (Tamil)</option>' +
                '<option value="en"' + (b.language === 'en' ? ' selected' : '') + '>English</option>' +
              '</select>' +
            '</label>' +

            '<label class="field">' +
              '<span>' + txt('வகை / பிரிவு', 'Category / Era') + '</span>' +
              '<select id="inCategory">' + catOptions + '</select>' +
            '</label>' +

            '<label class="field">' +
              '<span>' + txt('பதிப்பாண்டு', 'Publication Year') + '</span>' +
              '<input type="number" id="inYear" min="1900" max="2100" value="' + MC.esc(b.year || new Date().getFullYear()) + '" />' +
            '</label>' +

            '<div class="field">' +
              '<span class="field-label">' + txt('முகப்பு வடிவம்', 'Content Format') + '</span>' +
              '<div class="seg-choice">' +
                '<label><input type="radio" name="contentType" value="chapters"' + (b.contentType !== 'pdf' ? ' checked' : '') + ' /> ' + txt('அத்தியாயங்கள் (Text)', 'Chapters (Text)') + '</label>' +
                '<label><input type="radio" name="contentType" value="pdf"' + (b.contentType === 'pdf' ? ' checked' : '') + ' /> ' + txt('PDF கோப்பு', 'PDF File') + '</label>' +
              '</div>' +
            '</div>' +

            '<label class="field full">' +
              '<span>' + txt('நூல் சுருக்கம் (பின் அட்டை)', 'Synopsis / Back-Cover Summary') + '</span>' +
              '<textarea id="inSynopsis" rows="3" placeholder="' + txt('நூலின் மையக் கருத்தை 2–4 வரிகளில் எழுதவும்…', 'A concise summary of the volume…') + '">' + MC.esc(b.synopsis || '') + '</textarea>' +
            '</label>' +

            '<label class="field full">' +
              '<span>' + txt('ஆசிரியரின் பொன்மொழி / மேற்கோள்', 'Featured Pull-Quote') + '</span>' +
              '<textarea id="inQuote" rows="2" placeholder="' + txt('நூலிலிருந்து ஒரு முக்கிய சிந்தனை வரி…', 'A memorable philosophical or historical quote from the book…') + '">' + MC.esc(b.quote || '') + '</textarea>' +
            '</label>' +
          '</div>' +

          '<fieldset class="fieldset">' +
            '<legend>' + txt('நூல் அட்டை வடிவமைப்பு', 'Hardcover Design') + ' <small>' + txt('தானியங்கி அல்லது படம் பதிவேற்றம்', 'Auto-Generated or Custom Image') + '</small></legend>' +
            '<div class="cover-editor">' +
              '<div class="cover-preview" id="coverPreviewWrap"></div>' +
              '<div class="form-grid">' +
                '<div class="field full">' +
                  '<span class="field-label">' + txt('செம்மொழி அட்டை வண்ணம் (படம் இல்லாதபோது)', 'Hardcover Cloth & Foil Palette') + '</span>' +
                  '<div class="palette-row" id="paletteRow">' + paletteBtns + '</div>' +
                '</div>' +
                '<div class="field full">' +
                  '<span class="field-label">' + txt('அட்டைப் படம் பதிவேற்றுக (விருப்பம்)', 'Upload Cover Image (Optional)') + '</span>' +
                  '<div class="file-pick">' +
                    '<label class="btn btn-ghost btn-sm"><input type="file" id="inCoverFile" accept="image/*" />' + txt('படம் தேர்வு செய்', 'Choose Image') + '</label>' +
                    '<button type="button" class="btn btn-ghost btn-sm" id="clearCoverImgBtn"' + ((b.coverImageData || b.coverImageUrl) ? '' : ' hidden') + '>' + txt('அட்டைப் படம் நீக்கு', 'Use Auto Cover') + '</button>' +
                    '<span class="file-name" id="coverImgStatus">' + (b.coverImageData ? txt('தனிப்பயன் படம் சேமிக்கப்பட்டது', 'Uploaded image ready') : '') + '</span>' +
                  '</div>' +
                '</div>' +
                '<label class="field full">' +
                  '<span>' + txt('அல்லது படத்தின் இணைய முகவரி (URL)', 'Or Paste Cover Image URL') + '</span>' +
                  '<input type="url" id="inCoverUrl" value="' + MC.esc(b.coverImageUrl || '') + '" placeholder="https://..." />' +
                '</label>' +
              '</div>' +
            '</div>' +
          '</fieldset>' +

          '<fieldset class="fieldset" id="chaptersFieldset"' + (b.contentType === 'pdf' ? ' hidden' : '') + '>' +
            '<legend>' + txt('அத்தியாயங்கள் தொகுப்பு', 'Chapter-by-Chapter Builder') + ' <small>' + txt('வரிசை மாற்றலாம் & .txt/.md இறக்குமதி செய்யலாம்', 'Reorder, edit, or import .txt/.md') + '</small></legend>' +
            '<details class="markup-help">' +
              '<summary>' + txt('எழுத்து வடிவமைப்பு வழிகாட்டி (Markup Guide)', 'Formatting Guide (Optional)') + '</summary>' +
              '<ul>' +
                '<li><code>## தலைப்பு</code> — ' + txt('உட்பிரிவுத் தலைப்பு', 'Sub-section heading') + '</li>' +
                '<li><code>&gt; மேற்கோள்</code> — ' + txt('வரலாற்று மேற்கோள் (அடுத்த வரியில் > — மூலம்)', 'Highlighted quote (optional > — Source)') + '</li>' +
                '<li><code>&gt;&gt; ஸ்லோகம் / செய்யுள்</code> — ' + txt('செய்யுள் / மந்திரப் பெட்டி', 'Centered sloka / verse block') + '</li>' +
                '<li><code>NOTE: குறிப்பு</code> — ' + txt('ஆசிரியர் குறிப்புப் பெட்டி', 'Author note callout box') + '</li>' +
                '<li><code>**தடித்த**</code> / <code>*சாய்வு*</code> — ' + txt('வார்த்தை அழுத்தம்', 'Bold & italic emphasis') + '</li>' +
              '</ul>' +
            '</details>' +
            '<div class="chapters-builder" id="chaptersBuilder"></div>' +
            '<div style="margin-top:16px">' +
              '<button type="button" class="btn btn-brass btn-sm" id="addChapterBtn">+ ' + txt('புதிய அத்தியாயம் சேர்க்க', 'Add Chapter') + '</button>' +
            '</div>' +
          '</fieldset>' +

          '<fieldset class="fieldset" id="pdfFieldset"' + (b.contentType === 'pdf' ? '' : ' hidden') + '>' +
            '<legend>' + txt('PDF நூல் பதிவேற்றம்', 'Direct PDF Book Upload') + '</legend>' +
            '<div class="pdf-drop" id="pdfDropZone">' +
              '<span data-svg="pdf" aria-hidden="true"></span>' +
              '<p>' + txt('PDF கோப்பை இங்கே இழுத்து விடவும் அல்லது கணினியிலிருந்து தேர்வு செய்யவும்.', 'Drag & drop a .pdf file here, or choose one from your computer.') + '</p>' +
              '<label class="btn btn-brass btn-sm"><input type="file" id="inPdfFile" accept="application/pdf,.pdf" hidden />' + txt('PDF கோப்பு தேர்வு செய்', 'Select PDF File') + '</label>' +
              '<div class="pdf-current" id="pdfCurrentInfo"></div>' +
            '</div>' +
            '<label class="field" style="margin-top:16px">' +
              '<span>' + txt('அல்லது PDF இணைய முகவரி (URL)', 'Or External PDF URL (Optional)') + '</span>' +
              '<input type="url" id="inPdfUrl" value="' + MC.esc(b.pdfUrl || '') + '" placeholder="https://..." />' +
            '</label>' +
          '</fieldset>' +

          '<div class="form-actions">' +
            '<button type="button" class="btn btn-ghost" id="cancelEditBtn">' + MC.t('cancel') + '</button>' +
            '<button type="submit" class="btn btn-primary">' + (isEditingExisting ? txt('மாற்றங்களைச் சேமி', 'Save Changes') : txt('நூலகத்தில் வெளியிடு', 'Publish to Library')) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    function refreshCoverPreview() {
      syncMetaFromInputs();
      var wrap = el('coverPreviewWrap');
      if (wrap) wrap.innerHTML = MC.renderCoverFace(b, author.nameTa);
      MC.injectSvgs(wrap);
    }

    function syncMetaFromInputs() {
      b.title = el('inTitle').value.trim();
      b.subtitle = el('inSubtitle').value.trim();
      b.author = el('inAuthor').value.trim();
      b.language = el('inLang').value;
      b.category = el('inCategory').value;
      b.year = parseInt(el('inYear').value, 10) || new Date().getFullYear();
      b.synopsis = el('inSynopsis').value.trim();
      b.quote = el('inQuote').value.trim();
      b.coverImageUrl = el('inCoverUrl').value.trim();
      var ct = MC.qs('input[name="contentType"]:checked');
      b.contentType = ct ? ct.value : 'chapters';
      var pdfUrlEl = el('inPdfUrl');
      if (pdfUrlEl) b.pdfUrl = pdfUrlEl.value.trim();
    }

    function syncChaptersFromDOM() {
      MC.qsa('.chapter-item', el('chaptersBuilder')).forEach(function (item, idx) {
        if (!b.chapters[idx]) return;
        b.chapters[idx].number = parseInt(item.querySelector('.ch-in-num').value, 10) || (idx + 1);
        b.chapters[idx].title = item.querySelector('.ch-in-title').value;
        b.chapters[idx].content = item.querySelector('.ch-in-content').value;
      });
    }

    function renderChaptersBuilder() {
      var container = el('chaptersBuilder');
      container.innerHTML = b.chapters.map(function (ch, idx) {
        var collapsed = !!state.collapsedChapters[ch.id];
        var words = MC.countWords(ch.content);
        return '<div class="chapter-item' + (collapsed ? ' collapsed' : '') + '" data-ch-idx="' + idx + '">' +
          '<div class="chapter-item-head">' +
            '<label class="field"><span>' + txt('எண்', 'No.') + '</span>' +
              '<input type="number" class="ch-in-num" min="1" value="' + MC.esc(ch.number || (idx + 1)) + '" />' +
            '</label>' +
            '<label class="field"><span>' + txt('அத்தியாயத் தலைப்பு', 'Chapter Title') + '</span>' +
              '<input type="text" class="ch-in-title" value="' + MC.esc(ch.title || '') + '" placeholder="' + txt('அத்தியாயத்தின் தலைப்பு…', 'Chapter title…') + '" />' +
            '</label>' +
            '<div class="chapter-item-tools">' +
              '<button type="button" class="icon-btn" data-ch-up="' + idx + '"' + (idx === 0 ? ' disabled' : '') + ' title="Move up">↑</button>' +
              '<button type="button" class="icon-btn" data-ch-down="' + idx + '"' + (idx === b.chapters.length - 1 ? ' disabled' : '') + ' title="Move down">↓</button>' +
              '<button type="button" class="icon-btn" data-ch-fold="' + idx + '" title="Expand/Collapse">' + (collapsed ? '▾' : '▴') + '</button>' +
              '<button type="button" class="icon-btn danger" data-ch-del="' + idx + '"' + (b.chapters.length <= 1 ? ' disabled' : '') + ' title="Delete chapter">×</button>' +
            '</div>' +
          '</div>' +
          '<div class="chapter-item-body">' +
            '<label class="field">' +
              '<span>' + txt('உள்ளடக்கம் (பத்திகளுக்கு இடையே ஒரு காலி வரி விடவும்)', 'Chapter Content (separate paragraphs with one blank line)') + '</span>' +
              '<textarea class="ch-in-content" rows="10" placeholder="' + txt('இங்கே தமிழ் அல்லது ஆங்கில உரையை எழுதலாம் அல்லது ஒட்டலாம்…', 'Write or paste Tamil or English chapter text here…') + '">' + MC.esc(ch.content || '') + '</textarea>' +
            '</label>' +
            '<div class="chapter-item-foot">' +
              '<label class="btn btn-ghost btn-sm">' +
                '<input type="file" class="ch-file-import" accept=".txt,.md,text/plain" hidden />' +
                txt('.txt / .md கோப்பு இறக்குமதி', 'Import .txt / .md') +
              '</label>' +
              '<span class="meta-label ch-word-count">' + words + ' ' + txt('சொற்கள்', 'words') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function updatePdfInfo() {
      var info = el('pdfCurrentInfo');
      if (!info) return;
      if (state.pendingPdf) {
        info.innerHTML = '<strong>' + MC.esc(state.pendingPdf.name) + '</strong> · ' + MC.formatBytes(state.pendingPdf.size);
      } else if (b.pdfName) {
        info.innerHTML = txt('சேமிக்கப்பட்ட கோப்பு: ', 'Saved PDF: ') + '<strong>' + MC.esc(b.pdfName) + '</strong>' +
          (b.pdfSize ? ' · ' + MC.formatBytes(b.pdfSize) : '');
      } else {
        info.textContent = '';
      }
    }

    refreshCoverPreview();
    renderChaptersBuilder();
    updatePdfInfo();

    ['inTitle', 'inSubtitle', 'inAuthor', 'inLang', 'inCoverUrl'].forEach(function (id) {
      el(id).addEventListener('input', refreshCoverPreview);
      el(id).addEventListener('change', refreshCoverPreview);
    });

    el('paletteRow').onclick = function (e) {
      var btn = e.target.closest('[data-pal]');
      if (!btn) return;
      b.coverPalette = btn.getAttribute('data-pal');
      MC.qsa('#paletteRow button').forEach(function (p) {
        p.setAttribute('aria-pressed', p === btn ? 'true' : 'false');
      });
      refreshCoverPreview();
    };

    el('inCoverFile').onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      resizeImageFile(file, 700).then(function (dataUrl) {
        b.coverImageData = dataUrl;
        el('clearCoverImgBtn').hidden = false;
        el('coverImgStatus').textContent = file.name;
        refreshCoverPreview();
      });
    };

    el('clearCoverImgBtn').onclick = function () {
      b.coverImageData = '';
      b.coverImageUrl = '';
      el('inCoverUrl').value = '';
      el('inCoverFile').value = '';
      el('clearCoverImgBtn').hidden = true;
      el('coverImgStatus').textContent = '';
      refreshCoverPreview();
    };

    MC.qsa('input[name="contentType"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        b.contentType = radio.value;
        el('chaptersFieldset').hidden = (b.contentType === 'pdf');
        el('pdfFieldset').hidden = (b.contentType !== 'pdf');
      });
    });

    el('addChapterBtn').onclick = function () {
      syncChaptersFromDOM();
      var nextNum = b.chapters.length + 1;
      b.chapters.push({ id: MC.uid('ch'), number: nextNum, title: '', content: '' });
      renderChaptersBuilder();
    };

    el('chaptersBuilder').addEventListener('click', function (e) {
      var up = e.target.closest('[data-ch-up]');
      var down = e.target.closest('[data-ch-down]');
      var fold = e.target.closest('[data-ch-fold]');
      var del = e.target.closest('[data-ch-del]');
      if (!up && !down && !fold && !del) return;

      syncChaptersFromDOM();
      if (up) {
        var i = parseInt(up.getAttribute('data-ch-up'), 10);
        if (i > 0) {
          var tmp = b.chapters[i - 1];
          b.chapters[i - 1] = b.chapters[i];
          b.chapters[i] = tmp;
        }
      } else if (down) {
        var j = parseInt(down.getAttribute('data-ch-down'), 10);
        if (j < b.chapters.length - 1) {
          var tmp2 = b.chapters[j + 1];
          b.chapters[j + 1] = b.chapters[j];
          b.chapters[j] = tmp2;
        }
      } else if (fold) {
        var k = parseInt(fold.getAttribute('data-ch-fold'), 10);
        var chId = b.chapters[k] && b.chapters[k].id;
        if (chId) state.collapsedChapters[chId] = !state.collapsedChapters[chId];
      } else if (del) {
        var d = parseInt(del.getAttribute('data-ch-del'), 10);
        if (b.chapters.length > 1) b.chapters.splice(d, 1);
      }
      renderChaptersBuilder();
    });

    el('chaptersBuilder').addEventListener('input', function (e) {
      if (e.target.classList.contains('ch-in-content')) {
        var item = e.target.closest('.chapter-item');
        var wc = item && item.querySelector('.ch-word-count');
        if (wc) wc.textContent = MC.countWords(e.target.value) + ' ' + txt('சொற்கள்', 'words');
      }
    });

    el('chaptersBuilder').addEventListener('change', function (e) {
      if (!e.target.classList.contains('ch-file-import')) return;
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var item = e.target.closest('.chapter-item');
      MC.readFileAsText(file).then(function (text) {
        var ta = item.querySelector('.ch-in-content');
        var titleIn = item.querySelector('.ch-in-title');
        ta.value = text.trim();
        if (!titleIn.value.trim()) {
          titleIn.value = file.name.replace(/\.(txt|md)$/i, '');
        }
        var wc = item.querySelector('.ch-word-count');
        if (wc) wc.textContent = MC.countWords(ta.value) + ' ' + txt('சொற்கள்', 'words');
        MC.toast(txt('கோப்பு இறக்குமதி செய்யப்பட்டது', 'Text imported into chapter'));
      });
    });

    function handlePdfFile(file) {
      if (!file) return;
      if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        MC.toast(txt('தயவுசெய்து .pdf கோப்பைத் தேர்ந்தெடுக்கவும்', 'Please select a valid .pdf file'));
        return;
      }
      MC.readFileAsArrayBuffer(file).then(function (buffer) {
        state.pendingPdf = { name: file.name, size: file.size, buffer: buffer };
        updatePdfInfo();
        MC.toast(txt('PDF கோப்பு தயார்: ' + file.name, 'PDF ready: ' + file.name));
      });
    }

    el('inPdfFile').onchange = function (e) {
      if (e.target.files && e.target.files[0]) handlePdfFile(e.target.files[0]);
    };

    var dropZone = el('pdfDropZone');
    dropZone.ondragover = function (e) { e.preventDefault(); dropZone.classList.add('drag'); };
    dropZone.ondragleave = function () { dropZone.classList.remove('drag'); };
    dropZone.ondrop = function (e) {
      e.preventDefault();
      dropZone.classList.remove('drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handlePdfFile(e.dataTransfer.files[0]);
      }
    };

    el('cancelEditBtn').onclick = function () {
      state.editingBook = null;
      state.pendingPdf = null;
      state.tab = 'books';
      render();
    };

    el('bookEditorForm').onsubmit = function (e) {
      e.preventDefault();
      syncMetaFromInputs();
      syncChaptersFromDOM();

      el('fldTitle').classList.remove('invalid');
      if (!b.title) {
        el('fldTitle').classList.add('invalid');
        el('inTitle').focus();
        MC.toast(txt('நூலின் தலைப்பை உள்ளிடவும்', 'Please enter a book title'));
        return;
      }

      if (b.contentType === 'pdf') {
        if (!state.pendingPdf && !b.pdfFileId && !b.pdfUrl) {
          MC.toast(txt('PDF கோப்பைப் பதிவேற்றவும் அல்லது PDF முகவரியை இடவும்', 'Please upload a PDF file or enter a PDF URL'));
          return;
        }
      } else {
        var validChapters = b.chapters.filter(function (c) {
          return (c.title && c.title.trim()) || (c.content && c.content.trim());
        });
        if (!validChapters.length) {
          MC.toast(txt('குறைந்தது ஒரு அத்தியாயத்தையாவது எழுதவும்', 'Please add content to at least one chapter'));
          return;
        }
        b.chapters = validChapters.map(function (c, i) {
          return {
            id: c.id || MC.uid('ch'),
            number: c.number || (i + 1),
            title: (c.title || '').trim() || ((b.language === 'en' ? 'Chapter ' : 'அத்தியாயம் ') + (i + 1)),
            content: (c.content || '').trim()
          };
        });
      }

      MC.db.saveBook(b, state.pendingPdf).then(function () {
        MC.toast(txt('நூல் வெற்றிகரமாகச் சேமிக்கப்பட்டது', 'Volume saved to the library'));
        state.editingBook = null;
        state.pendingPdf = null;
        state.tab = 'books';
        render();
        if (MC.renderAll) MC.renderAll();
      });
    };
  }

  /* ---------------- TAB 3: AUTHOR PROFILE ---------------- */
  function renderAuthorTab(main) {
    var a = MC.db.getAuthor();
    var firstChar = (a.nameTa || 'ஆ').trim().charAt(0);

    main.innerHTML =
      '<div class="studio-panel">' +
        '<div class="panel-head">' +
          '<div>' +
            '<h2>' + txt('நூலாசிரியர் விவரம்', 'Author Profile') + '</h2>' +
            '<p>' + txt('முகப்பு மற்றும் “ஆசிரியர் பற்றி” பகுதியில் தோன்றும் தந்தையாரின் விவரங்களை இங்கே திருத்தலாம்.', 'Update your father’s name, portrait, biography (Tamil & English), and research themes.') + '</p>' +
          '</div>' +
        '</div>' +

        '<form id="authorForm">' +
          '<fieldset class="fieldset" style="margin-top:0;margin-bottom:26px">' +
            '<legend>' + txt('நூலாசிரியர் புகைப்படம்', 'Author Portrait') + '</legend>' +
            '<div class="photo-editor">' +
              '<div class="photo-preview" id="authorPhotoPreview">' +
                (a.photoDataUrl ? '<img src="' + MC.esc(a.photoDataUrl) + '" alt="" />' : '<span class="mono">' + MC.esc(firstChar) + '</span>') +
              '</div>' +
              '<div>' +
                '<p style="margin-top:0;color:var(--bark);font-size:14.5px">' + txt('கணினியிலிருந்து தெளிவான புகைப்படத்தைப் பதிவேற்றவும் (தானாகவே உலாவியில் சேமிக்கப்படும்).', 'Upload a portrait photograph from your device. It is stored locally in IndexedDB.') + '</p>' +
                '<div class="file-pick">' +
                  '<label class="btn btn-brass btn-sm"><input type="file" id="inAuthorPhoto" accept="image/*" />' + txt('புகைப்படம் தேர்வு செய்', 'Upload Photo') + '</label>' +
                  '<button type="button" class="btn btn-ghost btn-sm" id="clearAuthorPhoto"' + (a.photoDataUrl ? '' : ' hidden') + '>' + txt('புகைப்படம் நீக்கு', 'Remove Photo') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</fieldset>' +

          '<div class="form-grid">' +
            '<label class="field"><span>' + txt('பெயர் (தமிழ்)', 'Name (Tamil)') + '</span>' +
              '<input type="text" id="aNameTa" value="' + MC.esc(a.nameTa || '') + '" /></label>' +
            '<label class="field"><span>' + txt('பெயர் (ஆங்கிலம்)', 'Name (English)') + '</span>' +
              '<input type="text" id="aNameEn" value="' + MC.esc(a.nameEn || '') + '" /></label>' +
            '<label class="field full"><span>' + txt('புனைப்பெயர் / சிறப்புப் பட்டம்', 'Pen Name / Title') + '</span>' +
              '<input type="text" id="aPen" value="' + MC.esc(a.penName || '') + '" /></label>' +
            '<label class="field full"><span>' + txt('ஆய்வு அர்ப்பணிப்பு (தமிழ்)', 'Research Dedication (Tamil)') + '</span>' +
              '<textarea id="aDedTa" rows="2">' + MC.esc(a.dedicationTa || '') + '</textarea></label>' +
            '<label class="field full"><span>' + txt('Research Dedication (English)', 'Research Dedication (English)') + '</span>' +
              '<textarea id="aDedEn" rows="2">' + MC.esc(a.dedicationEn || '') + '</textarea></label>' +
            '<label class="field full"><span>' + txt('ஆசிரியர் பொன்மொழி', 'Signature Quote') + '</span>' +
              '<textarea id="aQuote" rows="2">' + MC.esc(a.quote || '') + '</textarea></label>' +
            '<label class="field full"><span>' + txt('வாழ்க்கைக் குறிப்பு (தமிழ்)', 'Biography (Tamil)') + '</span>' +
              '<textarea id="aBioTa" rows="5">' + MC.esc(a.bioTa || '') + '</textarea></label>' +
            '<label class="field full"><span>' + txt('Biography (English)', 'Biography (English)') + '</span>' +
              '<textarea id="aBioEn" rows="5">' + MC.esc(a.bioEn || '') + '</textarea></label>' +
            '<label class="field full"><span>' + txt('முதன்மை ஆய்வுத் தளங்கள் (கால்புள்ளி , கொண்டு பிரிக்கவும்)', 'Key Research Themes (comma-separated)') + '</span>' +
              '<input type="text" id="aThemes" value="' + MC.esc((a.themes || []).join(', ')) + '" /></label>' +
          '</div>' +

          '<div class="form-actions">' +
            '<button type="submit" class="btn btn-primary">' + txt('ஆசிரியர் விவரங்களைச் சேமி', 'Save Author Profile') + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    var currentPhoto = a.photoDataUrl || '';

    el('inAuthorPhoto').onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      resizeImageFile(file, 640).then(function (dataUrl) {
        currentPhoto = dataUrl;
        el('authorPhotoPreview').innerHTML = '<img src="' + MC.esc(dataUrl) + '" alt="" />';
        el('clearAuthorPhoto').hidden = false;
      });
    };

    el('clearAuthorPhoto').onclick = function () {
      currentPhoto = '';
      el('inAuthorPhoto').value = '';
      el('authorPhotoPreview').innerHTML = '<span class="mono">' + MC.esc(firstChar) + '</span>';
      el('clearAuthorPhoto').hidden = true;
    };

    el('authorForm').onsubmit = function (e) {
      e.preventDefault();
      var themesRaw = el('aThemes').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      MC.db.saveAuthor({
        nameTa: el('aNameTa').value.trim(),
        nameEn: el('aNameEn').value.trim(),
        penName: el('aPen').value.trim(),
        dedicationTa: el('aDedTa').value.trim(),
        dedicationEn: el('aDedEn').value.trim(),
        quote: el('aQuote').value.trim(),
        bioTa: el('aBioTa').value.trim(),
        bioEn: el('aBioEn').value.trim(),
        themes: themesRaw,
        photoDataUrl: currentPhoto
      }).then(function () {
        MC.toast(txt('ஆசிரியர் விவரம் சேமிக்கப்பட்டது', 'Author profile saved'));
        if (MC.renderAll) MC.renderAll();
      });
    };
  }

  /* ---------------- TAB 4: BACKUP & DEPLOY ---------------- */
  function renderBackupTab(main) {
    main.innerHTML =
      '<div class="studio-panel">' +
        '<div class="panel-head">' +
          '<div>' +
            '<h2>' + txt('காப்புப் பிரதி & நிரந்தர வெளியீடு', 'Backup, Restore & Static Deployment') + '</h2>' +
            '<p>' + txt('உங்கள் அனைத்து நூல்களும் படங்களும் PDF கோப்புகளும் உலாவியின் IndexedDB-இல் பாதுகாப்பாக உள்ளன.', 'All books, chapters, PDFs, cover art, and author data persist locally in IndexedDB.') + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="stats-line" id="storageStatsLine">' + txt('கணக்கிடுகிறது…', 'Calculating storage…') + '</p>' +
        '<div class="backup-cards">' +
          '<div class="backup-card">' +
            '<h3>' + txt('முழு நூலகத்தையும் ஏற்றுமதி செய்க (.json)', 'Export Full Library (.json)') + '</h3>' +
            '<p>' + txt('அனைத்து நூல்கள், அத்தியாயங்கள், PDF கோப்புகள், அட்டைப் படங்கள் மற்றும் ஆசிரியர் விவரங்களை ஒரே JSON கோப்பாகப் பதிவிறக்கவும்.', 'Download a complete backup containing all books, chapters, embedded PDFs, covers, author profile, and bookmarks.') + '</p>' +
            '<button type="button" class="btn btn-primary btn-sm" id="exportJsonBtn">' + txt('JSON பதிவிறக்கம்', 'Export Full Library (.json)') + '</button>' +
          '</div>' +

          '<div class="backup-card">' +
            '<h3>' + txt('நூலகத்தை இறக்குமதி செய்க (.json)', 'Import Library (.json)') + '</h3>' +
            '<p>' + txt('முன்பு சேமித்த JSON காப்புப் பிரதியை மீட்டெடுக்கவும் அல்லது தற்போதைய நூல்களுடன் இணைக்கவும்.', 'Restore a previously exported .json archive or merge it with existing volumes.') + '</p>' +
            '<div class="file-pick">' +
              '<label class="btn btn-brass btn-sm"><input type="file" id="importJsonInput" accept=".json,application/json" hidden />' + txt('JSON கோப்பு தேர்வு செய்', 'Import Library (.json)') + '</label>' +
            '</div>' +
          '</div>' +

          '<div class="backup-card wide">' +
            '<h3>' + txt('நிரந்தர இணையதள வெளியீட்டிற்கான கோப்பு (library-data.js)', 'Static Hosting Export (js/library-data.js)') + '</h3>' +
            '<p>' + txt('நீங்கள் பதிவேற்றிய அனைத்து நூல்களையும் எல்லா வாசகர்களும் பார்க்கும்படி நிரந்தரமாக வெளியிட, கீழே உள்ள பொத்தான் மூலம் library-data.js கோப்பைப் பதிவிறக்கி js/ கோப்புறையில் மாற்றவும்.', 'Want every visitor on your hosted website to see all books you uploaded? Export library-data.js and replace js/library-data.js before deploying.') + '</p>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-brass btn-sm" id="exportJsBtn">' + txt('library-data.js பதிவிறக்கம்', 'Export library-data.js') + '</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="resetSeedBtn">' + txt('ஆரம்ப 3 நூல்களுக்கு மீட்டமை', 'Reset to Initial Seed Library') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    MC.db.getStorageSummary().then(function (s) {
      var line = el('storageStatsLine');
      if (line) {
        line.textContent = txt(
          'தற்போதைய காப்பகம்: ' + s.books + ' நூல்கள் · ' + s.chapters + ' அத்தியாயங்கள் · ' + s.pdfs + ' PDF கோப்புகள் (' + MC.formatBytes(s.filesBytes) + ' சேமிப்பு)',
          'Archive summary: ' + s.books + ' volumes · ' + s.chapters + ' chapters · ' + s.pdfs + ' PDF files (' + MC.formatBytes(s.filesBytes) + ' binary storage)'
        );
      }
    });

    function downloadText(filename, text, mime) {
      var blob = new Blob([text], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    el('exportJsonBtn').onclick = function () {
      MC.db.exportLibraryJSON().then(function (data) {
        var stamp = new Date().toISOString().slice(0, 10);
        downloadText('marabu-chuvadi-library-' + stamp + '.json', JSON.stringify(data, null, 2), 'application/json');
        MC.toast(txt('நூலகக் காப்புப் பிரதி பதிவிறக்கப்பட்டது', 'Library JSON backup exported'));
      });
    };

    el('exportJsBtn').onclick = function () {
      MC.db.exportLibraryJSON().then(function (data) {
        var js = 'window.MC_DEPLOYED = ' + JSON.stringify(data) + ';\n';
        downloadText('library-data.js', js, 'application/javascript');
        MC.toast(txt('library-data.js பதிவிறக்கப்பட்டது', 'library-data.js exported for deployment'));
      });
    };

    el('importJsonInput').onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      MC.readFileAsText(file).then(function (raw) {
        var parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.books)) throw new Error('Invalid');
        return MC.confirm({
          title: txt('எவ்வாறு இறக்குமதி செய்ய வேண்டும்?', 'Replace current library?'),
          body: txt('“உறுதி செய்” என்றால் தற்போதைய நூல்களுக்குப் பதிலாக இக்கோப்பில் உள்ள ' + parsed.books.length + ' நூல்கள் ஏற்றப்படும்.', 'Confirming will replace the current archive with the ' + parsed.books.length + ' volumes in this backup.'),
          okText: txt('பதிலாக ஏற்றுக', 'Replace Archive'),
          cancelText: MC.t('cancel')
        }).then(function (yes) {
          if (!yes) return;
          return MC.db.importLibraryJSON(parsed, 'replace').then(function () {
            MC.toast(txt('நூலகம் வெற்றிகரமாக மீட்டெடுக்கப்பட்டது', 'Library archive restored'));
            render();
            if (MC.renderAll) MC.renderAll();
          });
        });
      }).catch(function () {
        MC.toast(txt('தவறான JSON காப்புக் கோப்பு', 'Invalid JSON archive file'));
      });
    };

    el('resetSeedBtn').onclick = function () {
      MC.confirm({
        title: txt('ஆரம்ப நிலைக்கு மீட்டமைக்கவா?', 'Reset to initial seed library?'),
        body: txt('நீங்கள் சேர்த்த புதிய நூல்கள் நீக்கப்பட்டு, ஆரம்ப 3 மாதிரி நூல்கள் மட்டும் இருக்கும்.', 'Any custom volumes you added will be cleared, restoring the original 3 seed books.'),
        okText: txt('மீட்டமை', 'Reset Library'),
        danger: true
      }).then(function (yes) {
        if (!yes) return;
        MC.db.resetToSeed().then(function () {
          MC.toast(txt('ஆரம்ப நூலகம் மீட்டமைக்கப்பட்டது', 'Library reset to initial seed volumes'));
          render();
          if (MC.renderAll) MC.renderAll();
        });
      });
    };
  }

  function ensureLockButton() {
    if (el('lockAdminBtn')) return;
    var bar = MC.qs('.studio-bar');
    if (!bar) return;
    var spacer = bar.querySelector('.studio-bar-spacer');
    var lockBtn = document.createElement('button');
    lockBtn.type = 'button';
    lockBtn.id = 'lockAdminBtn';
    lockBtn.className = 'btn btn-ghost btn-sm btn-lock-admin';
    lockBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
        '<rect x="5" y="11" width="14" height="10" rx="1.5"/>' +
        '<path d="M8 11V7a4 4 0 0 1 8 0v4"/>' +
      '</svg>' +
      '<span>Lock Admin</span>';
    lockBtn.onclick = function () {
      lockAdmin();
    };
    if (spacer) {
      spacer.appendChild(lockBtn);
    } else {
      bar.appendChild(lockBtn);
    }
  }

  function ensurePasscodeModal() {
    var existing = el('adminPasscodeBackdrop');
    if (existing) return existing;

    var backdrop = document.createElement('div');
    backdrop.id = 'adminPasscodeBackdrop';
    backdrop.className = 'dialog-backdrop admin-passcode-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="dialog admin-passcode-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPinTitle" aria-describedby="adminPinDesc">' +
        '<div class="dialog-ornament" data-svg="lotus" aria-hidden="true"></div>' +
        '<h3 id="adminPinTitle">ஆசிரியர் அரங்கம் · Admin Access</h3>' +
        '<p class="admin-passcode-sub">AUTHOR STUDIO SECURITY LOCK</p>' +
        '<p id="adminPinDesc">நிர்வாகக் கடவுச்சொல்லை உள்ளிடவும் · Enter the Admin PIN to unlock publishing &amp; editing controls.</p>' +
        '<form id="adminPinForm" autocomplete="off" novalidate>' +
          '<div class="admin-pin-field">' +
            '<label class="sr-only" for="adminPinInput">Admin PIN</label>' +
            '<input type="password" id="adminPinInput" class="admin-pin-input" inputmode="numeric" placeholder="••••" autocomplete="off" required />' +
            '<div class="admin-pin-error" id="adminPinError" role="alert" aria-live="assertive"></div>' +
          '</div>' +
          '<div class="dialog-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="adminPinCancelBtn">' + MC.esc(MC.t('cancel')) + '</button>' +
            '<button type="submit" class="btn btn-primary btn-sm" id="adminPinSubmitBtn">Unlock Admin</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.body.appendChild(backdrop);
    MC.injectSvgs(backdrop);

    var form = el('adminPinForm');
    var input = el('adminPinInput');
    var errEl = el('adminPinError');
    var cancelBtn = el('adminPinCancelBtn');

    function closePinModal() {
      backdrop.hidden = true;
      input.value = '';
      input.classList.remove('invalid');
      errEl.textContent = '';
    }

    cancelBtn.onclick = closePinModal;
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closePinModal();
    });

    document.addEventListener('keydown', function (e) {
      if (!backdrop.hidden && e.key === 'Escape') {
        e.stopPropagation();
        closePinModal();
      }
    });

    input.addEventListener('input', function () {
      if (input.classList.contains('invalid')) {
        input.classList.remove('invalid');
        errEl.textContent = '';
      }
    });

    form.onsubmit = function (e) {
      e.preventDefault();
      var val = (input.value || '').trim();
      if (val === ADMIN_PASSCODE) {
        try {
          sessionStorage.setItem(ADMIN_STORAGE_KEY, '1');
        } catch (err) {}
        document.body.classList.add('mc-admin-mode');
        closePinModal();
        MC.toast('Admin Mode Unlocked');
      } else {
        input.classList.add('invalid');
        errEl.textContent = txt('தவறான கடவுச்சொல் · Incorrect Admin PIN', 'Incorrect Admin PIN · தவறான கடவுச்சொல்');
        input.select();
        input.focus();
      }
    };

    return backdrop;
  }

  function openPasscodeModal() {
    var backdrop = ensurePasscodeModal();
    var input = el('adminPinInput');
    var errEl = el('adminPinError');
    var cancelBtn = el('adminPinCancelBtn');
    if (cancelBtn) cancelBtn.textContent = MC.t('cancel');
    if (errEl) errEl.textContent = '';
    if (input) {
      input.value = '';
      input.classList.remove('invalid');
    }
    backdrop.hidden = false;
    setTimeout(function () {
      if (input) input.focus();
    }, 30);
  }

  function requestAdminAccess() {
    if (isAdminUnlocked()) {
      document.body.classList.add('mc-admin-mode');
      MC.toast('Admin Mode Unlocked');
      return;
    }
    openPasscodeModal();
  }

  function lockAdmin() {
    try {
      sessionStorage.removeItem(ADMIN_STORAGE_KEY);
    } catch (e) {}
    document.body.classList.remove('mc-admin-mode');
    MC.studio.close();
    MC.toast('Admin Mode Locked');
  }

  function openStudio(tabName, bookIdToEdit) {
    if (sessionStorage.getItem('mc_admin_unlocked') !== '1') {
      return false;
    }
    state.open = true;
    if (bookIdToEdit) {
      var b = MC.db.getBook(bookIdToEdit);
      state.editingBook = b ? cloneBookForEdit(b) : newEmptyBook();
      state.pendingPdf = null;
      state.collapsedChapters = {};
      state.tab = 'editor';
    } else {
      state.tab = tabName || 'books';
      if (state.tab === 'editor') {
        state.editingBook = newEmptyBook();
        state.pendingPdf = null;
        state.collapsedChapters = {};
      }
    }
    el('studio').hidden = false;
    document.body.classList.add('no-scroll');
    render();
    return true;
  }

  MC.openStudio = openStudio;

  MC.studio = {
    init: function () {
      syncAdminState();
      ensureLockButton();
      ensurePasscodeModal();
      el('studioClose').onclick = function () { MC.studio.close(); };
      MC.qsa('[data-studio-tab]').forEach(function (btn) {
        btn.onclick = function () {
          var tab = btn.getAttribute('data-studio-tab');
          if (tab === 'editor' && state.tab !== 'editor') {
            state.editingBook = newEmptyBook();
            state.pendingPdf = null;
            state.collapsedChapters = {};
          }
          state.tab = tab;
          render();
        };
      });
      document.addEventListener('keydown', function (e) {
        var pinBackdrop = el('adminPasscodeBackdrop');
        var pinOpen = pinBackdrop && !pinBackdrop.hidden;
        if (state.open && e.key === 'Escape' && el('dialog').hidden && !pinOpen) {
          MC.studio.close();
        }
      });
    },

    open: openStudio,
    openStudio: openStudio,
    requestAdminAccess: requestAdminAccess,
    openPasscodeModal: openPasscodeModal,
    lockAdmin: lockAdmin,
    syncAdminState: syncAdminState,
    isAdminUnlocked: isAdminUnlocked,

    close: function () {
      state.open = false;
      el('studio').hidden = true;
      document.body.classList.remove('no-scroll');
      if (MC.renderAll) MC.renderAll();
    }
  };
})(window.MC = window.MC || {});
