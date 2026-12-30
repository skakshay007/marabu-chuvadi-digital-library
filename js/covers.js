/* =====================================================================
   மரபுச் சுவடி — Hardcover 3D & Classical Embossed Cover Renderer
   ===================================================================== */
(function (MC) {
  'use strict';

  MC.PALETTES = [
    { key: 'kumkum', label: 'Kumkum Red' },
    { key: 'brass', label: 'Temple Brass' },
    { key: 'indigo', label: 'Midnight Indigo' },
    { key: 'forest', label: 'Vana Emerald' },
    { key: 'ebony', label: 'Sanctum Stone' },
    { key: 'terracotta', label: 'Terracotta' },
    { key: 'sandal', label: 'Sandalwood' }
  ];

  MC.renderCoverFace = function (book, fallbackAuthor) {
    var pal = book && book.coverPalette ? book.coverPalette : 'kumkum';
    var isEn = book && book.language === 'en';
    var title = (book && book.title) ? book.title : '';
    var sub = (book && book.subtitle) ? book.subtitle : '';
    var author = (book && book.author) ? book.author : (fallbackAuthor || '');
    var coverImg = book && (book.coverImageData || book.coverImageUrl || book.coverImage);

    if (coverImg) {
      return '<div class="cover-face cover-image pal-' + MC.esc(pal) + '" style="background-image:url(\'' +
        MC.esc(coverImg).replace(/'/g, '%27') + '\')" role="img" aria-label="' + MC.esc(title) + '"></div>';
    }

    var longTitle = title.length > 34 ? ' long' : '';
    var langCls = isEn ? ' is-en' : '';
    var corner = MC.svg('corner');

    return '<div class="cover-face pal-' + MC.esc(pal) + '">' +
      '<div class="cv-frame">' +
        '<span class="cv-corner tl" aria-hidden="true">' + corner + '</span>' +
        '<span class="cv-corner tr" aria-hidden="true">' + corner + '</span>' +
        '<span class="cv-corner bl" aria-hidden="true">' + corner + '</span>' +
        '<span class="cv-corner br" aria-hidden="true">' + corner + '</span>' +
        '<span class="cv-orn" aria-hidden="true">' + MC.svg('coverOrn') + '</span>' +
        '<span class="cv-imprint-top">' + (isEn ? 'SANATANA HERITAGE' : 'மரபுச் சுவடி') + '</span>' +
        '<div class="cv-title' + langCls + longTitle + '">' + MC.esc(title) + '</div>' +
        '<span class="cv-rule" aria-hidden="true">' + MC.svg('coverRule') + '</span>' +
        (sub ? '<div class="cv-sub' + langCls + '">' + MC.esc(sub) + '</div>' : '') +
        '<div class="cv-author' + langCls + '">' + MC.esc(author) + '</div>' +
        '<div class="cv-imprint">MARABU CHUVADI</div>' +
      '</div>' +
    '</div>';
  };

  MC.renderBook3D = function (book, fallbackAuthor) {
    var pal = book && book.coverPalette ? book.coverPalette : 'kumkum';
    return '<div class="book3d pal-' + MC.esc(pal) + '">' +
      '<div class="book">' +
        MC.renderCoverFace(book, fallbackAuthor) +
        '<div class="book-pages" aria-hidden="true"></div>' +
        '<div class="book-back" aria-hidden="true"></div>' +
        '<div class="book-shadow" aria-hidden="true"></div>' +
      '</div>' +
    '</div>';
  };
})(window.MC = window.MC || {});
