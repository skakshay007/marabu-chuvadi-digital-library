/* =====================================================================
   மரபுச் சுவடி — Chapter Markup Parser & Full-Text Search Highlighter
   ===================================================================== */
(function (MC) {
  'use strict';

  function inlineFormat(raw) {
    var s = MC.esc(raw);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }

  function firstGrapheme(str, lang) {
    if (!str) return { head: '', tail: '' };
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        var seg = new Intl.Segmenter(lang === 'en' ? 'en' : 'ta', { granularity: 'grapheme' });
        var it = seg.segment(str)[Symbol.iterator]();
        var first = it.next();
        if (!first.done) {
          var g = first.value.segment;
          return { head: g, tail: str.slice(g.length) };
        }
      } catch (e) {}
    }
    var cp = Array.from(str);
    return { head: cp[0] || '', tail: cp.slice(1).join('') };
  }

  function applyDropCapToFirstParagraph(text, lang) {
    var trimmed = text.trim();
    if (!trimmed) return '';
    // If paragraph starts with ** or *, strip opening marker for dropcap check safely
    var parts = firstGrapheme(trimmed, lang);
    if (!parts.head) return inlineFormat(trimmed);
    // If head is formatting symbol, fall back cleanly
    if (parts.head === '*' || parts.head === '"' || parts.head === '“') {
      return inlineFormat(trimmed);
    }
    return '<span class="dropcap" aria-hidden="true">' + MC.esc(parts.head) + '</span>' +
      '<span class="sr-only">' + MC.esc(parts.head) + '</span>' +
      inlineFormat(parts.tail);
  }

  MC.parseChapter = function (rawText, lang) {
    var lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
    var html = [];
    var dropCapDone = false;
    var i = 0;

    function flushParagraph(buf) {
      var joined = buf.join(' ').trim();
      if (!joined) return;
      if (!dropCapDone) {
        dropCapDone = true;
        html.push('<p>' + applyDropCapToFirstParagraph(joined, lang) + '</p>');
      } else {
        html.push('<p>' + inlineFormat(joined) + '</p>');
      }
    }

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Ornamental break
      if (/^(\*{3,}|-{3,}|❖+)$/.test(trimmed)) {
        html.push('<span class="orn-break" aria-hidden="true">❖ ❖ ❖</span>');
        i++;
        continue;
      }

      // Headings
      if (trimmed.indexOf('#### ') === 0) {
        html.push('<h4>' + inlineFormat(trimmed.slice(5)) + '</h4>');
        i++;
        continue;
      }
      if (trimmed.indexOf('### ') === 0) {
        html.push('<h3>' + inlineFormat(trimmed.slice(4)) + '</h3>');
        i++;
        continue;
      }
      if (trimmed.indexOf('## ') === 0 || trimmed.indexOf('# ') === 0) {
        var hText = trimmed.indexOf('## ') === 0 ? trimmed.slice(3) : trimmed.slice(2);
        html.push('<h2>' + inlineFormat(hText) + '</h2>');
        i++;
        continue;
      }

      // Verse / Sloka block (>> )
      if (trimmed.indexOf('>>') === 0) {
        var verseLines = [];
        var verseCite = '';
        while (i < lines.length && lines[i].trim().indexOf('>>') === 0) {
          var vContent = lines[i].trim().slice(2).trim();
          if (/^[—–-]\s*/.test(vContent)) {
            verseCite = vContent.replace(/^[—–-]\s*/, '');
          } else if (vContent) {
            verseLines.push(vContent);
          }
          i++;
        }
        var vHtml = '<div class="verse">';
        verseLines.forEach(function (vl) {
          vHtml += '<span class="line">' + inlineFormat(vl) + '</span>';
        });
        if (verseCite) {
          vHtml += '<cite>— ' + inlineFormat(verseCite) + '</cite>';
        }
        vHtml += '</div>';
        html.push(vHtml);
        continue;
      }

      // Blockquote (> )
      if (trimmed.indexOf('>') === 0) {
        var qParas = [];
        var qCite = '';
        while (i < lines.length && lines[i].trim().indexOf('>') === 0 && lines[i].trim().indexOf('>>') !== 0) {
          var qContent = lines[i].trim().slice(1).trim();
          if (/^[—–-]\s*/.test(qContent)) {
            qCite = qContent.replace(/^[—–-]\s*/, '');
          } else if (qContent) {
            qParas.push(qContent);
          }
          i++;
        }
        var qHtml = '<blockquote class="quote">';
        qParas.forEach(function (qp) {
          qHtml += '<p>' + inlineFormat(qp) + '</p>';
        });
        if (qCite) {
          qHtml += '<cite>— ' + inlineFormat(qCite) + '</cite>';
        }
        qHtml += '</blockquote>';
        html.push(qHtml);
        continue;
      }

      // Author note
      if (/^(NOTE:|குறிப்பு:)\s*/i.test(trimmed)) {
        var noteLabel = /^குறிப்பு:/i.test(trimmed) ? 'ஆசிரியர் குறிப்பு' : MC.t('authorNoteLabel');
        var noteBody = trimmed.replace(/^(NOTE:|குறிப்பு:)\s*/i, '');
        i++;
        while (i < lines.length && lines[i].trim() && !/^(#|>>|>|NOTE:|குறிப்பு:|---|\*\*\*)/.test(lines[i].trim())) {
          noteBody += ' ' + lines[i].trim();
          i++;
        }
        html.push('<aside class="note" data-label="' + MC.esc(noteLabel) + '"><p>' + inlineFormat(noteBody) + '</p></aside>');
        continue;
      }

      // Standard paragraph (collect consecutive non-blank prose lines)
      var pBuf = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#|>>|>|NOTE:|குறிப்பு:|---|\*\*\*)/.test(lines[i].trim())
      ) {
        pBuf.push(lines[i].trim());
        i++;
      }
      flushParagraph(pBuf);
    }

    return html.join('\n');
  };

  function makeHighlightSnippet(text, queryLower) {
    var clean = String(text || '').replace(/[#>*`]+/g, ' ').replace(/\s+/g, ' ').trim();
    var idx = clean.toLowerCase().indexOf(queryLower);
    if (idx < 0) return '';
    var start = Math.max(0, idx - 36);
    var end = Math.min(clean.length, idx + queryLower.length + 54);
    var before = (start > 0 ? '…' : '') + clean.slice(start, idx);
    var match = clean.slice(idx, idx + queryLower.length);
    var after = clean.slice(idx + queryLower.length, end) + (end < clean.length ? '…' : '');
    return MC.esc(before) + '<mark>' + MC.esc(match) + '</mark>' + MC.esc(after);
  }

  MC.searchBook = function (book, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return { matched: true, chapterIndex: null, snippetHtml: '' };

    var metaFields = [book.title, book.subtitle, book.author, book.synopsis, book.quote].join(' ').toLowerCase();
    if (metaFields.indexOf(q) >= 0) {
      return { matched: true, chapterIndex: null, snippetHtml: '' };
    }

    var chapters = book.chapters || [];
    for (var i = 0; i < chapters.length; i++) {
      var ch = chapters[i];
      var chTitle = (ch.title || '').toLowerCase();
      if (chTitle.indexOf(q) >= 0) {
        return {
          matched: true,
          chapterIndex: i,
          chapterNumber: ch.number || (i + 1),
          snippetHtml: makeHighlightSnippet(ch.title, q)
        };
      }
      var chBody = (ch.content || '').toLowerCase();
      if (chBody.indexOf(q) >= 0) {
        return {
          matched: true,
          chapterIndex: i,
          chapterNumber: ch.number || (i + 1),
          snippetHtml: makeHighlightSnippet(ch.content, q)
        };
      }
    }
    return { matched: false, chapterIndex: null, snippetHtml: '' };
  };
})(window.MC = window.MC || {});
