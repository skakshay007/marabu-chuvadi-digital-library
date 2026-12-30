/* =====================================================================
   மரபுச் சுவடி — Utilities, SVG Motifs, Toast & Modal Dialog
   ===================================================================== */
(function (MC) {
  'use strict';

  MC.qs = function (sel, root) { return (root || document).querySelector(sel); };
  MC.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  MC.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  MC.uid = function (prefix) {
    var r = Math.random().toString(36).slice(2, 8);
    return (prefix ? prefix + '-' : '') + Date.now().toString(36) + '-' + r;
  };

  MC.debounce = function (fn, ms) {
    var t;
    return function () {
      var ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms || 180);
    };
  };

  MC.clamp = function (n, min, max) {
    return Math.max(min, Math.min(max, n));
  };

  MC.SVG = {
    emblem: '<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="40" cy="40" r="35" stroke-opacity=".35"/>' +
      '<circle cx="40" cy="40" r="31" stroke-dasharray="2 3" stroke-opacity=".55"/>' +
      '<path d="M40 13c-5 8-5 17 0 26 5-9 5-18 0-26z"/>' +
      '<path d="M40 39c-9-3-16-10-18-20 8 2 14 9 18 20z"/>' +
      '<path d="M40 39c9-3 16-10 18-20-8 2-14 9-18 20z"/>' +
      '<path d="M40 39c-11 0-19-4-24-10 7-1 15 2 24 10z"/>' +
      '<path d="M40 39c11 0 19-4 24-10-7-1-15 2-24 10z"/>' +
      '<path d="M18 46h44M23 51h34M29 56h22"/>' +
      '<path d="M40 56v9M36 61l4 4 4-4"/>' +
      '</svg>',

    lotus: '<svg viewBox="0 0 120 44" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M60 7c-3.5 6-3.5 13 0 20 3.5-7 3.5-14 0-20z"/>' +
      '<path d="M60 27c-6.5-2.5-11.5-8-13-16 6 2 10.5 7.5 13 16z"/>' +
      '<path d="M60 27c6.5-2.5 11.5-8 13-16-6 2-10.5 7.5-13 16z"/>' +
      '<path d="M60 27c-9 .2-16-3-20-8 6-.8 13 2 20 8z"/>' +
      '<path d="M60 27c9 .2 16-3 20-8-6-.8-13 2-20 8z"/>' +
      '<path d="M10 31h100" stroke-opacity=".55"/>' +
      '<path d="M36 35h48" stroke-opacity=".85"/>' +
      '<circle cx="10" cy="31" r="2" fill="currentColor"/>' +
      '<circle cx="110" cy="31" r="2" fill="currentColor"/>' +
      '<path d="M60 35l3 3-3 3-3-3z" fill="currentColor"/>' +
      '</svg>',

    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
      '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>' +
      '</svg>',

    toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
      '<path d="M4 6h16M4 12h16M4 18h11"/>' +
      '</svg>',

    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
      '<path d="M6 3h12v18l-6-4.5L6 21V3z"/>' +
      '</svg>',

    shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' +
      '<rect x="3" y="4" width="4.5" height="16"/><rect x="9.5" y="6" width="4.5" height="14"/>' +
      '<path d="M16 5l4.2 1-3.2 14-4.2-1z"/><path d="M2 20h20"/>' +
      '</svg>',

    quill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20 4c-7 1-12 6-14 14l-2 3 3-2c8-2 13-7 13-15z"/>' +
      '<path d="M14 10l-8 8M11 6l3 3"/>' +
      '</svg>',

    portrait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<rect x="4" y="3" width="16" height="18"/><circle cx="12" cy="9.5" r="3"/>' +
      '<path d="M7 18c1-2.8 3-4 5-4s4 1.2 5 4"/>' +
      '</svg>',

    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' +
      '<rect x="3" y="4" width="18" height="4"/><path d="M5 8v12h14V8"/><path d="M9.5 12.5h5"/>' +
      '</svg>',

    pdf: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' +
      '<path d="M11 6h18l8 8v28H11V6z"/><path d="M29 6v8h8"/>' +
      '<path d="M17 24h14M17 30h14M17 36h9"/>' +
      '</svg>',

    corner: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.35">' +
      '<path d="M2 24V2h22"/>' +
      '<path d="M7 18V7h11"/>' +
      '<path d="M2 2l9 9M12 2c0 5-5 10-10 10"/>' +
      '<circle cx="13" cy="13" r="1.5" fill="currentColor"/>' +
      '</svg>',

    coverOrn: '<svg viewBox="0 0 120 60" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M60 8c-5 8-5 16 0 25 5-9 5-17 0-25z"/>' +
      '<path d="M60 33c-8-3-14-10-16-19 7 2 13 8 16 19z"/>' +
      '<path d="M60 33c8-3 14-10 16-19-7 2-13 8-16 19z"/>' +
      '<path d="M60 33c-12 0-21-4-27-10 8-1 17 2 27 10z"/>' +
      '<path d="M60 33c12 0 21-4 27-10-8-1-17 2-27 10z"/>' +
      '<path d="M24 41h72M36 47h48"/>' +
      '<path d="M60 47l3.5 4-3.5 4-3.5-4z" fill="currentColor"/>' +
      '</svg>',

    coverRule: '<svg viewBox="0 0 140 16" fill="none" stroke="currentColor" stroke-width="1.2">' +
      '<path d="M4 8h52M84 8h52"/>' +
      '<path d="M70 2l6 6-6 6-6-6z"/>' +
      '<circle cx="58" cy="8" r="1.6" fill="currentColor"/>' +
      '<circle cx="82" cy="8" r="1.6" fill="currentColor"/>' +
      '</svg>',

    vedic: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M24 7c3 5 3 9 0 13-3-4-3-8 0-13z"/>' +
      '<path d="M13 24h22l-3 11H16l-3-11z"/>' +
      '<path d="M10 38h28M16 42h16"/>' +
      '<path d="M24 20v4"/>' +
      '</svg>',

    temple: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M24 5v4M21 11h6l2 5H19l2-5z"/>' +
      '<path d="M17 16h14l3 7H14l3-7z"/>' +
      '<path d="M12 23h24l3 8H9l3-8z"/>' +
      '<path d="M9 31h30v10H9V31z"/>' +
      '<path d="M21 41v-7h6v7"/>' +
      '</svg>',

    cultural: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="8" y="13" width="32" height="22" rx="1"/>' +
      '<path d="M8 19h32M8 29h32M15 13v22M33 13v22"/>' +
      '<circle cx="24" cy="24" r="3"/>' +
      '</svg>',

    sacred: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="24" cy="24" r="16"/>' +
      '<path d="M24 8v32M8 24h32"/>' +
      '<path d="M24 14l4 10-4 10-4-10z"/>' +
      '<circle cx="24" cy="24" r="2" fill="currentColor"/>' +
      '</svg>'
  };

  MC.svg = function (name) {
    return MC.SVG[name] || '';
  };

  MC.injectSvgs = function (root) {
    MC.qsa('[data-svg]', root).forEach(function (el) {
      var name = el.getAttribute('data-svg');
      if (MC.SVG[name] && !el.innerHTML.trim()) {
        el.innerHTML = MC.SVG[name];
      }
    });
  };

  var toastTimer = null;
  MC.toast = function (msg) {
    var el = MC.qs('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 3200);
  };

  MC.confirm = function (opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var backdrop = MC.qs('#dialog');
      var titleEl = MC.qs('#dialogTitle');
      var bodyEl = MC.qs('#dialogBody');
      var actionsEl = MC.qs('#dialogActions');
      var prevFocus = document.activeElement;

      titleEl.textContent = opts.title || '';
      bodyEl.textContent = opts.body || '';
      actionsEl.innerHTML = '';

      function close(ans) {
        backdrop.hidden = true;
        document.removeEventListener('keydown', onKey);
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
        resolve(ans);
      }
      function onKey(e) {
        if (e.key === 'Escape') close(false);
      }

      if (!opts.alertOnly) {
        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn btn-ghost btn-sm';
        cancelBtn.textContent = opts.cancelText || MC.t('cancel');
        cancelBtn.onclick = function () { close(false); };
        actionsEl.appendChild(cancelBtn);
      }

      var okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'btn btn-sm ' + (opts.danger ? 'btn-danger' : 'btn-primary');
      okBtn.textContent = opts.okText || MC.t('confirm');
      okBtn.onclick = function () { close(true); };
      actionsEl.appendChild(okBtn);

      backdrop.hidden = false;
      MC.injectSvgs(backdrop);
      document.addEventListener('keydown', onKey);
      okBtn.focus();
    });
  };

  MC.readFileAsDataURL = function (file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(file);
    });
  };

  MC.readFileAsArrayBuffer = function (file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.readAsArrayBuffer(file);
    });
  };

  MC.readFileAsText = function (file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.readAsText(file, 'UTF-8');
    });
  };

  MC.arrayBufferToBase64 = function (buf) {
    var bytes = new Uint8Array(buf);
    var chunk = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunk) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
    }
    return btoa(parts.join(''));
  };

  MC.base64ToArrayBuffer = function (b64) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  };

  MC.formatBytes = function (bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  };

  MC.countWords = function (text) {
    if (!text) return 0;
    var cleaned = String(text).replace(/[#>*_`~—\-]+/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).length;
  };

  MC.estimateReadingMinutes = function (book) {
    if (!book) return 1;
    if (book.contentType === 'pdf') return null;
    var chapters = book.chapters || [];
    var words = 0;
    for (var i = 0; i < chapters.length; i++) {
      words += MC.countWords(chapters[i].content);
    }
    var wpm = book.language === 'ta' ? 140 : 200;
    return Math.max(1, Math.round(words / wpm));
  };

  MC.estimateChapterMinutes = function (ch, lang) {
    var words = MC.countWords(ch && ch.content);
    var wpm = lang === 'ta' ? 140 : 200;
    return Math.max(1, Math.round(words / wpm));
  };

  MC.formatMastheadDate = function (lang) {
    var d = new Date();
    try {
      return d.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
        year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch (e) {
      return d.toDateString();
    }
  };
})(window.MC = window.MC || {});
