/* =====================================================================
   மரபுச் சுவடி — Bilingual UI Strings, Categories, Eras & Themes
   ===================================================================== */
(function (MC) {
  'use strict';

  var LANG_KEY = 'mc_lang';
  MC.lang = (function () {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'ta';
    } catch (e) {
      return 'ta';
    }
  })();

  MC.CATEGORIES = [
    { key: 'all', ta: 'அனைத்தும்', en: 'All Volumes' },
    { key: 'vedic', ta: 'வேத காலம் & தத்துவம்', en: 'Vedic Philosophy' },
    { key: 'temple', ta: 'கோவில் கட்டிடக்கலை', en: 'Temple Architecture' },
    { key: 'cultural', ta: 'பண்பாட்டு வரலாறு', en: 'Cultural History' },
    { key: 'sacred', ta: 'புனித பூமி', en: 'Sacred Geography' }
  ];

  MC.ERAS = [
    {
      dateTa: 'கி.மு. 3300 – 1900',
      dateEn: 'c. 3300 – 1900 BCE',
      nameTa: 'சிந்து–சரஸ்வதி காலம்',
      nameEn: 'Indus–Sarasvati Era',
      descTa: 'திட்டமிட்ட நகரங்கள், பெருங்குளம், யோக முத்திரைகள் மற்றும் அக்னி குண்டங்கள்.',
      descEn: 'Planned brick cities, ritual bathing tanks, yogic seals & fire altars.'
    },
    {
      dateTa: 'கி.மு. 1500 – 500',
      dateEn: 'c. 1500 – 500 BCE',
      nameTa: 'வேத & உபநிடத காலம்',
      nameEn: 'Vedic & Upanishadic Age',
      descTa: 'சுருதி மரபு, ரிதம் எனும் பிரபஞ்ச ஒழுங்கு, பிரம்மம்-ஆத்மன் தேடல்.',
      descEn: 'Oral transmission, cosmic order of Rta, and the inward turn of the Upanishads.'
    },
    {
      dateTa: 'கி.மு. 500 – கி.பி. 300',
      dateEn: '500 BCE – 300 CE',
      nameTa: 'சங்க & இதிகாச காலம்',
      nameEn: 'Sangam & Epic Age',
      descTa: 'தொல்காப்பிய ஐந்திணைத் தெய்வங்கள், கீழடி, இராமாயண-பாரத அறம்.',
      descEn: 'Tolkappiyam landscape deities, Keezhadi, and the dharma of the great epics.'
    },
    {
      dateTa: 'கி.பி. 300 – 900',
      dateEn: '300 – 900 CE',
      nameTa: 'பல்லவ–பக்தி மறுமலர்ச்சி',
      nameEn: 'Pallava & Bhakti Dawn',
      descTa: 'குடைவரைக் கோவில்கள், நாயன்மார் தேவாரம், ஆழ்வார் திவ்யப் பிரபந்தம்.',
      descEn: 'Rock-cut shrines of Mamallapuram and the devotional songs of Nayanmars & Alvars.'
    },
    {
      dateTa: 'கி.பி. 900 – 1300',
      dateEn: '900 – 1300 CE',
      nameTa: 'சோழர் பெருங்கோவில் காலம்',
      nameEn: 'Imperial Temple Age',
      descTa: 'தஞ்சைப் பெருவுடையார் கோவில், ஆகமம், செப்புத் திருமேனிகள், சிந்தனைத் தரிசனங்கள்.',
      descEn: 'Brihadisvara at Thanjavur, Agama liturgy, bronzes & classical Vedanta.'
    },
    {
      dateTa: 'கி.பி. 1300 – இன்று',
      dateEn: '1300 CE – Present',
      nameTa: 'மரபின் உயிர்த் தொடர்ச்சி',
      nameEn: 'The Living Continuum',
      descTa: 'ஆலய நகரங்கள், தீர்த்த யாத்திரை மற்றும் நவீன மறுவாசிப்பு.',
      descEn: 'Temple cities, sacred pilgrimage networks & contemporary scholarship.'
    }
  ];

  MC.THEMES = [
    {
      cat: 'vedic',
      num: 'I',
      icon: 'vedic',
      ta: 'வேத காலம் & தத்துவம்',
      en: 'Vedic Philosophy',
      descTa: 'ரிக் வேத மந்திரங்கள், உபநிடத வினாக்கள் மற்றும் ஆறு தரிசனங்களின் மெய்யியல் அடித்தளம்.',
      descEn: 'Rigvedic hymns, Upanishadic inquiry, and the six classical schools of philosophy.'
    },
    {
      cat: 'temple',
      num: 'II',
      icon: 'temple',
      ta: 'கோவில் கட்டிடக்கலை',
      en: 'Temple Architecture',
      descTa: 'வாஸ்து புருஷ மண்டலம், பல்லவ-சோழர் கருங்கல் கலை மற்றும் ஆகம பூஜை மரபுகள்.',
      descEn: 'Vastu Purusha Mandala, Pallava & Chola stone mastery, and Agama rituals.'
    },
    {
      cat: 'cultural',
      num: 'III',
      icon: 'cultural',
      ta: 'பண்பாட்டு வரலாறு',
      en: 'Cultural History',
      descTa: 'சிந்துவெளி முதல் சங்க இலக்கியம் வரை நீளும் பண்பாட்டு, சமூக மற்றும் இலக்கியத் தொடர்ச்சி.',
      descEn: 'From Indus cities to Sangam poetics — the unbroken river of cultural memory.'
    },
    {
      cat: 'sacred',
      num: 'IV',
      icon: 'sacred',
      ta: 'புனித பூமி',
      en: 'Sacred Geography',
      descTa: 'புண்ணிய நதிகள், ஜோதிர்லிங்கங்கள், சக்தி பீடங்கள் மற்றும் பாரதத்தின் தீர்த்த வரைபடம்.',
      descEn: 'Sacred rivers, Jyotirlingas, Shakti Pithas, and the pilgrim geography of Bharata.'
    }
  ];

  MC.STRINGS = {
    ta: {
      est: 'ஆவணக் காப்பகம் · நிறுவப்பட்டது 2024',
      menu: 'பட்டியல்',
      navLibrary: 'நூலகம்',
      navEras: 'காலகட்டங்கள்',
      navAbout: 'ஆசிரியர் பற்றி',
      navStudio: 'புத்தகம் சேர்க்க',
      libEyebrow: 'நூல் அடுக்கு · The Archive Shelf',
      libTitle: 'நூலகம்',
      libLede: 'இந்து நாகரிகத்தின் வேர்களையும் விழுதுகளையும் தேடும் நூல்களின் தொகுப்பு.',
      searchLabel: 'தேடுக',
      searchPlaceholder: 'நூல், அத்தியாயம் அல்லது சொல் தேடுக…',
      erasEyebrow: 'கருப்பொருள்கள் · Themes & Eras',
      erasTitle: 'காலகட்டங்கள்',
      erasLede: 'சிந்துவெளி முதல் இன்றுவரை — ஐயாயிரம் ஆண்டுத் தொடர்ச்சியின் வரைபடம்.',
      backToLibrary: 'நூலகத்திற்குத் திரும்புக',
      contents: 'பொருளடக்கம்',
      chapter: 'அத்தியாயம்',
      fontSize: 'எழுத்தளவு',
      lineSpacing: 'வரி இடைவெளி',
      compact: 'நெருக்கம்',
      comfortable: 'இயல்பு',
      wide: 'விரிவு',
      theme: 'வண்ணம்',
      bookmark: 'அடையாளம்',
      bookmarked: 'சேமிக்கப்பட்டது',
      savedBookmarks: 'சேமித்த அடையாளங்கள்',
      studioSub: 'AUTHOR STUDIO · புத்தகம் பதிவேற்றம் & நிர்வாகம்',
      tabBooks: 'நூல்கள் நிர்வாகம்',
      tabNew: 'புதிய நூல்',
      tabAuthor: 'ஆசிரியர் விவரம்',
      tabBackup: 'காப்புப் பிரதி',
      featuredVolume: 'சிறப்புப் பதிப்பு · Featured Volume',
      beginReading: 'வாசிக்கத் தொடங்குக',
      continueReading: 'தொடர்ந்து வாசிக்க',
      exploreLibrary: 'அனைத்து நூல்கள்',
      chaptersLabel: 'அத்தியாயங்கள்',
      readingTimeLabel: 'வாசிப்பு நேரம்',
      yearLabel: 'பதிப்பாண்டு',
      minutes: 'நிமிடங்கள்',
      pdfEdition: 'PDF பதிப்பு',
      readVolume: 'நூலை வாசிக்க',
      editManage: 'திருத்துக',
      continueCh: 'தொடர்க · அத்.',
      continuePage: 'தொடர்க · ப.',
      matchInChapter: 'பொருந்தும் அத்தியாயம்',
      showingBooks: 'மொத்தம் {n} நூல்கள் காட்டப்படுகின்றன',
      showingFiltered: '{total} நூல்களில் {n} பொருந்துகின்றன',
      noBooksTitle: 'பொருந்தும் நூல்கள் இல்லை',
      noBooksBody: 'வேறு தேடல் சொல் அல்லது பிரிவைத் தேர்ந்தெடுக்கவும், அல்லது ஆசிரியர் அரங்கத்தில் புதிய நூலைச் சேர்க்கவும்.',
      clearFilter: 'அனைத்தையும் காட்டுக',
      volumesCount: '{n} நூல்கள்',
      aboutEyebrow: 'நூலாசிரியர் · About the Author',
      aboutPortraitLabel: 'நூலாசிரியர் திருவுருவம்',
      uploadPhoto: 'புகைப்படம் பதிவேற்றுக',
      bioTaTab: 'தமிழ் வாழ்க்கைக் குறிப்பு',
      bioEnTab: 'English Biography',
      keyThemes: 'முதன்மை ஆய்வுத் தளங்கள்',
      statBooks: 'வெளியிட்ட நூல்கள்',
      statChapters: 'மொத்த அத்தியாயங்கள்',
      statPdfs: 'PDF ஆவணங்கள்',
      statLanguages: 'மொழிகள்',
      prevChapter: 'முந்தைய அத்தியாயம்',
      nextChapter: 'அடுத்த அத்தியாயம்',
      startOfBook: 'நூலின் தொடக்கம்',
      endOfBook: 'நூலின் நிறைவு',
      chapterPrefix: 'அத்தியாயம்',
      noBookmarks: 'இந்த நூலில் இன்னும் அடையாளங்கள் சேமிக்கப்படவில்லை.',
      bookmarkAdded: 'அடையாளம் சேமிக்கப்பட்டது',
      bookmarkRemoved: 'அடையாளம் நீக்கப்பட்டது',
      cancel: 'ரத்து செய்',
      confirm: 'உறுதி செய்',
      delete: 'நீக்கு',
      save: 'சேமி',
      pdfRenderError: 'PDF பக்கத்தை ஏற்ற முடியவில்லை; கீழே உள்ள பதிவிறக்க இணைப்பைப் பயன்படுத்தலாம்.',
      downloadPdf: 'PDF பதிவிறக்கம்',
      pageOf: 'பக்கம் {p} / {t}',
      prevPage: 'முந்தைய பக்கம்',
      nextPage: 'அடுத்த பக்கம்',
      mastheadCount: '{books} நூல்கள் · {chapters} அத்தியாயங்கள்',
      footerCopy: 'மரபுச் சுவடி · குடும்ப இலக்கிய ஆவணக் காப்பகம்',
      authorNoteLabel: 'ஆசிரியர் குறிப்பு'
    },
    en: {
      est: 'HERITAGE ARCHIVE · EST. 2024',
      menu: 'Menu',
      navLibrary: 'The Library',
      navEras: 'Themes & Eras',
      navAbout: 'About the Author',
      navStudio: 'Author Studio',
      libEyebrow: 'நூல் அடுக்கு · The Archive Shelf',
      libTitle: 'The Library',
      libLede: 'Volumes tracing the philosophical, architectural, and sacred continuum of Hindu Civilization.',
      searchLabel: 'Search',
      searchPlaceholder: 'Search by title, chapter, or keyword…',
      erasEyebrow: 'கருப்பொருள்கள் · Themes & Eras',
      erasTitle: 'Themes & Eras',
      erasLede: 'From the Indus–Sarasvati river valleys to the living temples of today.',
      backToLibrary: 'Back to Library',
      contents: 'Table of Contents',
      chapter: 'Chapter',
      fontSize: 'Font Size',
      lineSpacing: 'Spacing',
      compact: 'Compact',
      comfortable: 'Comfortable',
      wide: 'Wide',
      theme: 'Theme',
      bookmark: 'Bookmark',
      bookmarked: 'Bookmarked',
      savedBookmarks: 'Saved Bookmarks',
      studioSub: 'AUTHOR STUDIO · UPLOAD, EDIT & ARCHIVE MANAGEMENT',
      tabBooks: 'Manage Books',
      tabNew: 'New Book',
      tabAuthor: 'Author Profile',
      tabBackup: 'Backup & Export',
      featuredVolume: 'Featured Volume',
      beginReading: 'Begin Reading',
      continueReading: 'Continue Reading',
      exploreLibrary: 'Explore Library',
      chaptersLabel: 'Chapters',
      readingTimeLabel: 'Reading Time',
      yearLabel: 'Published',
      minutes: 'min',
      pdfEdition: 'PDF Edition',
      readVolume: 'Read Volume',
      editManage: 'Edit / Manage',
      continueCh: 'Continue Ch.',
      continuePage: 'Continue p.',
      matchInChapter: 'Match in Chapter',
      showingBooks: 'Showing all {n} volumes in the archive',
      showingFiltered: 'Showing {n} of {total} volumes',
      noBooksTitle: 'No matching volumes found',
      noBooksBody: 'Try another keyword or category filter, or publish a new volume in the Author Studio.',
      clearFilter: 'Show All Volumes',
      volumesCount: '{n} Volumes',
      aboutEyebrow: 'நூலாசிரியர் · About the Author',
      aboutPortraitLabel: 'Author Portrait',
      uploadPhoto: 'Upload Portrait Photo',
      bioTaTab: 'தமிழ் (Tamil)',
      bioEnTab: 'English Biography',
      keyThemes: 'Primary Research Pillars',
      statBooks: 'Published Volumes',
      statChapters: 'Total Chapters',
      statPdfs: 'PDF Manuscripts',
      statLanguages: 'Languages',
      prevChapter: 'Previous Chapter',
      nextChapter: 'Next Chapter',
      startOfBook: 'Beginning of Volume',
      endOfBook: 'End of Volume',
      chapterPrefix: 'Chapter',
      noBookmarks: 'No bookmarks saved in this volume yet.',
      bookmarkAdded: 'Bookmark saved at current position',
      bookmarkRemoved: 'Bookmark removed',
      cancel: 'Cancel',
      confirm: 'Confirm',
      delete: 'Delete',
      save: 'Save',
      pdfRenderError: 'Unable to render PDF canvas; use the embedded viewer or download button.',
      downloadPdf: 'Download PDF',
      pageOf: 'Page {p} / {t}',
      prevPage: 'Prev Page',
      nextPage: 'Next Page',
      mastheadCount: '{books} Volumes · {chapters} Chapters',
      footerCopy: 'Marabu Chuvadi · Heritage Literary Archive',
      authorNoteLabel: 'Author Note'
    }
  };

  MC.t = function (key, vars) {
    var dict = MC.STRINGS[MC.lang] || MC.STRINGS.ta;
    var val = dict[key] != null ? dict[key] : (MC.STRINGS.ta[key] || key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        val = val.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return val;
  };

  MC.catLabel = function (catKey) {
    for (var i = 0; i < MC.CATEGORIES.length; i++) {
      if (MC.CATEGORIES[i].key === catKey) {
        return MC.CATEGORIES[i][MC.lang] + ' · ' + MC.CATEGORIES[i][MC.lang === 'ta' ? 'en' : 'ta'];
      }
    }
    return catKey || '';
  };

  MC.catShort = function (catKey) {
    for (var i = 0; i < MC.CATEGORIES.length; i++) {
      if (MC.CATEGORIES[i].key === catKey) return MC.CATEGORIES[i][MC.lang];
    }
    return catKey || '';
  };

  MC.setLang = function (lang) {
    MC.lang = lang === 'en' ? 'en' : 'ta';
    try { localStorage.setItem(LANG_KEY, MC.lang); } catch (e) {}
    MC.applyI18n();
  };

  MC.applyI18n = function () {
    document.documentElement.lang = MC.lang;
    document.body.classList.toggle('lang-en', MC.lang === 'en');
    MC.qsa('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      el.textContent = MC.t(k);
    });
    var search = MC.qs('#searchInput');
    if (search) search.placeholder = MC.t('searchPlaceholder');

    MC.qsa('[data-lang]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === MC.lang ? 'true' : 'false');
    });
  };
})(window.MC = window.MC || {});
