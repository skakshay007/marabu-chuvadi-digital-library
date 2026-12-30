/* =====================================================================
   மரபுச் சுவடி — Persistent Storage (IndexedDB + LocalStorage)
   ===================================================================== */
(function (MC) {
  'use strict';

  var DB_NAME = 'MarabuChuvadiDB';
  var DB_VERSION = 1;
  var LS_PREFIX = 'mc_';

  var DEFAULT_AUTHOR = {
    nameTa: 'முனைவர் க. சுந்தரமூர்த்தி',
    nameEn: 'Dr. K. Sundaramoorthy',
    penName: 'மரபுவழி · Marabuvazhi',
    dedicationTa: 'இந்து நாகரிகத்தின் ஐயாயிரம் ஆண்டுத் தொடர்ச்சியையும், அதன் தமிழ்–சம்ஸ்கிருத மெய்ஞ்ஞான மரபுகளையும் தலைமுறைகளுக்குக் கையளிக்கும் ஆய்வுப் பணி.',
    dedicationEn: 'Dedicated to preserving the five-millennia continuum of Hindu Civilization and its intertwined Tamil and Sanskrit heritage for future generations.',
    bioTa: 'முப்பது ஆண்டுகளுக்கும் மேலாகத் தமிழ் இலக்கியம், இந்தியத் தத்துவம், ஆலயக் கட்டிடக்கலை மற்றும் ஆகம மரபுகளில் ஆழ்ந்த ஆய்வுகளை மேற்கொண்டு வரும் முதுபெரும் அறிஞர். சிந்து–சரஸ்வதி நதிக்கரைத் தொல்லியல் முதல் சங்க இலக்கியம், பல்லவ–சோழர் திருக்கோவில்கள் மற்றும் உபநிடத மெய்ஞ்ஞானம் வரை ஒருங்கிணைந்த பார்வையில் தொடர்ந்து எழுதி வருகிறார்.\n\nகடினமான சாஸ்திரங்களையும் கல்வெட்டுச் செய்திகளையும் சாமானிய வாசகரும் எளிதில் சுவைத்துப் புரிந்துகொள்ளும் வகையில் தெளிவான, செம்மையான தமிழ் நடையிலும் ஆங்கிலத்திலும் நூல்கள் படைப்பதே இவரது தனிச்சிறப்பு.',
    bioEn: 'A lifelong scholar of Tamil classical literature, Indology, temple architecture, and Agama traditions with over three decades of independent research and archival study. His writing bridges archaeological findings from the Indus–Sarasvati valleys and Keezhadi with the living philosophies of the Upanishads, Sangam poetry, and the temple cities of Tamil Nadu.\n\nGuided by the conviction that heritage scholarship belongs to every household rather than behind academic walls, he writes in both luminous Tamil and accessible English so that readers across generations can enter the inner sanctum of Sanatana Dharma.',
    quote: 'நம் முன்னோர்கள் கற்களிலும் சுவடிகளிலும் எழுதி வைத்தது வெறும் கடந்த கால வரலாறு அல்ல; அது நிகழ்காலம் வழிநடப்பதற்கான கலங்கரை விளக்கம்.',
    themes: [
      'சிந்துவெளி & தொல்லியல்',
      'வேத–உபநிடத தரிசனம்',
      'சங்க இலக்கியம்',
      'ஆலய வாஸ்து & ஆகமம்',
      'புனித பூமி & தீர்த்த மரபு',
      'பாரத அறிவியல் வரலாறு'
    ],
    photoDataUrl: ''
  };

  var DEFAULT_PREFS = {
    fontSize: 19,
    spacing: 'comfortable',
    theme: 'parchment'
  };

  var idb = null;
  var cache = {
    books: [],
    author: clone(DEFAULT_AUTHOR),
    featuredId: null,
    progress: {},
    bookmarks: [],
    prefs: clone(DEFAULT_PREFS)
  };
  var objectUrlCache = {};

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function lsGet(key, fallback) {
    try {
      var raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function lsSet(key, val) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(val));
    } catch (e) {}
  }

  function openIDB() {
    return new Promise(function (resolve) {
      if (!window.indexedDB) { resolve(null); return; }
      try {
        var req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          var d = e.target.result;
          if (!d.objectStoreNames.contains('books')) {
            d.createObjectStore('books', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('files')) {
            d.createObjectStore('files', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('meta')) {
            d.createObjectStore('meta', { keyPath: 'key' });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
  }

  function txReq(storeName, mode, fn) {
    return new Promise(function (resolve, reject) {
      if (!idb) { resolve(null); return; }
      try {
        var tx = idb.transaction(storeName, mode);
        var store = tx.objectStore(storeName);
        var req = fn(store);
        if (!req) {
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error); };
          return;
        }
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) {
        reject(e);
      }
    });
  }

  function getAllStore(storeName) {
    return txReq(storeName, 'readonly', function (s) { return s.getAll(); }).then(function (r) {
      return r || [];
    });
  }

  function putStore(storeName, val) {
    return txReq(storeName, 'readwrite', function (s) { return s.put(val); });
  }

  function delStore(storeName, key) {
    return txReq(storeName, 'readwrite', function (s) { return s.delete(key); });
  }

  function clearStore(storeName) {
    return txReq(storeName, 'readwrite', function (s) { return s.clear(); });
  }

  function getMeta(key) {
    if (!idb) return Promise.resolve(lsGet('meta_' + key, null));
    return txReq('meta', 'readonly', function (s) { return s.get(key); }).then(function (row) {
      return row ? row.value : null;
    });
  }

  function setMeta(key, value) {
    lsSet('meta_' + key, value);
    if (!idb) return Promise.resolve();
    return putStore('meta', { key: key, value: value });
  }

  function seedInitialData() {
    var deployed = window.MC_DEPLOYED;
    if (deployed && Array.isArray(deployed.books) && deployed.books.length) {
      return importPayload(deployed, 'replace');
    }

    var seeds = Array.isArray(window.MC_SEED) ? window.MC_SEED : [];
    var now = Date.now();
    var books = seeds.map(function (b, idx) {
      var copy = clone(b);
      copy.author = copy.author || DEFAULT_AUTHOR.nameTa;
      copy.order = idx;
      copy.createdAt = now - (seeds.length - idx) * 1000;
      return copy;
    });

    cache.books = books;
    cache.author = clone(DEFAULT_AUTHOR);
    cache.featuredId = books[0] ? books[0].id : null;

    if (!idb) {
      lsSet('books_fallback', books);
      lsSet('author_fallback', cache.author);
      lsSet('featured_fallback', cache.featuredId);
      lsSet('initialized', true);
      return Promise.resolve();
    }

    return Promise.all(books.map(function (b) { return putStore('books', b); }))
      .then(function () { return setMeta('author', cache.author); })
      .then(function () { return setMeta('featuredId', cache.featuredId); })
      .then(function () { return setMeta('initialized', true); });
  }

  function importPayload(payload, mode) {
    mode = mode || 'replace';
    var incomingBooks = Array.isArray(payload.books) ? payload.books : [];
    var incomingFiles = Array.isArray(payload.files) ? payload.files : [];

    var prep = Promise.resolve();
    if (mode === 'replace') {
      if (idb) {
        prep = Promise.all([clearStore('books'), clearStore('files')]);
      }
      cache.books = [];
    }

    return prep.then(function () {
      var filePromises = incomingFiles.map(function (f) {
        if (!f || !f.id) return Promise.resolve();
        var record = {
          id: f.id,
          name: f.name || '',
          mime: f.mime || 'application/octet-stream',
          size: f.size || 0,
          dataType: f.dataType || 'dataUrl',
          data: f.dataType === 'arrayBufferB64' ? MC.base64ToArrayBuffer(f.data) : f.data
        };
        if (idb) return putStore('files', record);
        return Promise.resolve();
      });
      return Promise.all(filePromises);
    }).then(function () {
      var byId = {};
      cache.books.forEach(function (b) { byId[b.id] = b; });
      incomingBooks.forEach(function (b, idx) {
        var copy = clone(b);
        if (typeof copy.order !== 'number') copy.order = idx;
        byId[copy.id] = copy;
      });
      var merged = Object.keys(byId).map(function (k) { return byId[k]; });
      merged.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      cache.books = merged;

      if (idb) {
        return Promise.all(merged.map(function (b) { return putStore('books', b); }));
      } else {
        lsSet('books_fallback', merged);
      }
    }).then(function () {
      var p = [];
      if (payload.author && (mode === 'replace' || !cache.author)) {
        cache.author = Object.assign(clone(DEFAULT_AUTHOR), payload.author);
        p.push(setMeta('author', cache.author));
      }
      if (payload.featuredId) {
        cache.featuredId = payload.featuredId;
        p.push(setMeta('featuredId', cache.featuredId));
      } else if (cache.books[0] && !cache.featuredId) {
        cache.featuredId = cache.books[0].id;
        p.push(setMeta('featuredId', cache.featuredId));
      }
      if (Array.isArray(payload.bookmarks)) {
        cache.bookmarks = payload.bookmarks;
        lsSet('bookmarks', cache.bookmarks);
      }
      if (payload.progress && typeof payload.progress === 'object') {
        cache.progress = Object.assign({}, cache.progress, payload.progress);
        lsSet('progress', cache.progress);
      }
      p.push(setMeta('initialized', true));
      return Promise.all(p);
    });
  }

  MC.db = {
    init: function () {
      cache.progress = lsGet('progress', {});
      cache.bookmarks = lsGet('bookmarks', []);
      cache.prefs = Object.assign(clone(DEFAULT_PREFS), lsGet('prefs', {}));

      return openIDB().then(function (dbInstance) {
        idb = dbInstance;
        return getMeta('initialized');
      }).then(function (initFlag) {
        if (!initFlag) {
          return seedInitialData();
        }
        if (!idb) {
          cache.books = lsGet('books_fallback', []);
          cache.author = Object.assign(clone(DEFAULT_AUTHOR), lsGet('author_fallback', {}));
          cache.featuredId = lsGet('featured_fallback', null);
          return;
        }
        return Promise.all([
          getAllStore('books'),
          getMeta('author'),
          getMeta('featuredId')
        ]).then(function (res) {
          cache.books = (res[0] || []).sort(function (a, b) {
            return (a.order != null ? a.order : 999) - (b.order != null ? b.order : 999);
          });
          cache.author = Object.assign(clone(DEFAULT_AUTHOR), res[1] || {});
          cache.featuredId = res[2] || (cache.books[0] ? cache.books[0].id : null);
          if (!cache.books.length) {
            return seedInitialData();
          }
        });
      });
    },

    getBooks: function () {
      return cache.books.slice();
    },

    getBook: function (id) {
      for (var i = 0; i < cache.books.length; i++) {
        if (cache.books[i].id === id) return cache.books[i];
      }
      return null;
    },

    saveBook: function (book, pdfFileObj) {
      var isNew = !MC.db.getBook(book.id);
      var record = clone(book);
      if (typeof record.order !== 'number') {
        record.order = isNew ? cache.books.length : 0;
      }
      record.updatedAt = Date.now();
      if (!record.createdAt) record.createdAt = record.updatedAt;

      var fileSave = Promise.resolve();
      if (pdfFileObj && pdfFileObj.buffer) {
        var fileId = record.pdfFileId || ('pdf-' + record.id);
        record.pdfFileId = fileId;
        record.pdfName = pdfFileObj.name;
        record.pdfSize = pdfFileObj.size;
        if (objectUrlCache[fileId]) {
          URL.revokeObjectURL(objectUrlCache[fileId]);
          delete objectUrlCache[fileId];
        }
        if (idb) {
          fileSave = putStore('files', {
            id: fileId,
            name: pdfFileObj.name,
            mime: 'application/pdf',
            size: pdfFileObj.size,
            dataType: 'arrayBuffer',
            data: pdfFileObj.buffer
          });
        }
      }

      return fileSave.then(function () {
        var idx = -1;
        for (var i = 0; i < cache.books.length; i++) {
          if (cache.books[i].id === record.id) { idx = i; break; }
        }
        if (idx >= 0) cache.books[idx] = record;
        else cache.books.push(record);

        if (!cache.featuredId) {
          cache.featuredId = record.id;
          setMeta('featuredId', cache.featuredId);
        }

        if (idb) return putStore('books', record);
        lsSet('books_fallback', cache.books);
      }).then(function () {
        return record;
      });
    },

    deleteBook: function (id) {
      var book = MC.db.getBook(id);
      cache.books = cache.books.filter(function (b) { return b.id !== id; });
      if (cache.featuredId === id) {
        cache.featuredId = cache.books[0] ? cache.books[0].id : null;
        setMeta('featuredId', cache.featuredId);
      }
      delete cache.progress[id];
      lsSet('progress', cache.progress);
      cache.bookmarks = cache.bookmarks.filter(function (bm) { return bm.bookId !== id; });
      lsSet('bookmarks', cache.bookmarks);

      if (!idb) {
        lsSet('books_fallback', cache.books);
        return Promise.resolve();
      }
      var ops = [delStore('books', id)];
      if (book && book.pdfFileId) {
        if (objectUrlCache[book.pdfFileId]) {
          URL.revokeObjectURL(objectUrlCache[book.pdfFileId]);
          delete objectUrlCache[book.pdfFileId];
        }
        ops.push(delStore('files', book.pdfFileId));
      }
      return Promise.all(ops);
    },

    getPdfObjectUrl: function (book) {
      if (!book) return Promise.resolve(null);
      if (book.pdfUrl) return Promise.resolve(book.pdfUrl);
      if (!book.pdfFileId) return Promise.resolve(null);
      if (objectUrlCache[book.pdfFileId]) {
        return Promise.resolve(objectUrlCache[book.pdfFileId]);
      }
      if (!idb) return Promise.resolve(null);
      return txReq('files', 'readonly', function (s) { return s.get(book.pdfFileId); }).then(function (file) {
        if (!file || !file.data) return null;
        var blob = new Blob([file.data], { type: file.mime || 'application/pdf' });
        var url = URL.createObjectURL(blob);
        objectUrlCache[book.pdfFileId] = url;
        return url;
      });
    },

    getPdfBuffer: function (book) {
      if (!book || !book.pdfFileId || !idb) return Promise.resolve(null);
      return txReq('files', 'readonly', function (s) { return s.get(book.pdfFileId); }).then(function (file) {
        return file && file.data ? file.data : null;
      });
    },

    getAuthor: function () {
      return clone(cache.author);
    },

    saveAuthor: function (author) {
      cache.author = Object.assign(clone(DEFAULT_AUTHOR), author);
      if (!idb) {
        lsSet('author_fallback', cache.author);
        return Promise.resolve(cache.author);
      }
      return setMeta('author', cache.author).then(function () { return cache.author; });
    },

    getFeaturedId: function () {
      return cache.featuredId;
    },

    setFeaturedId: function (id) {
      cache.featuredId = id;
      return setMeta('featuredId', id);
    },

    getProgress: function (bookId) {
      return cache.progress[bookId] || null;
    },

    saveProgress: function (bookId, data) {
      cache.progress[bookId] = Object.assign({}, cache.progress[bookId] || {}, data, { updatedAt: Date.now() });
      lsSet('progress', cache.progress);
    },

    getBookmarks: function (bookId) {
      return cache.bookmarks.filter(function (b) { return !bookId || b.bookId === bookId; });
    },

    addBookmark: function (bm) {
      var item = Object.assign({ id: MC.uid('bm'), createdAt: Date.now() }, bm);
      cache.bookmarks.unshift(item);
      lsSet('bookmarks', cache.bookmarks);
      return item;
    },

    removeBookmark: function (bmId) {
      cache.bookmarks = cache.bookmarks.filter(function (b) { return b.id !== bmId; });
      lsSet('bookmarks', cache.bookmarks);
    },

    getReaderPrefs: function () {
      return clone(cache.prefs);
    },

    saveReaderPrefs: function (prefs) {
      cache.prefs = Object.assign(clone(DEFAULT_PREFS), prefs);
      lsSet('prefs', cache.prefs);
    },

    getStorageSummary: function () {
      var books = cache.books;
      var chapters = 0;
      var pdfs = 0;
      books.forEach(function (b) {
        if (b.contentType === 'pdf') pdfs++;
        else chapters += (b.chapters || []).length;
      });
      var filesPromise = idb ? getAllStore('files') : Promise.resolve([]);
      return filesPromise.then(function (files) {
        var totalBytes = 0;
        files.forEach(function (f) { totalBytes += f.size || 0; });
        return {
          books: books.length,
          chapters: chapters,
          pdfs: pdfs,
          filesCount: files.length,
          filesBytes: totalBytes
        };
      });
    },

    exportLibraryJSON: function () {
      var filesPromise = idb ? getAllStore('files') : Promise.resolve([]);
      return filesPromise.then(function (files) {
        var serializedFiles = files.map(function (f) {
          if (f.data instanceof ArrayBuffer) {
            return {
              id: f.id, name: f.name, mime: f.mime, size: f.size,
              dataType: 'arrayBufferB64',
              data: MC.arrayBufferToBase64(f.data)
            };
          }
          return f;
        });
        return {
          schema: 'marabu-chuvadi-v1',
          exportedAt: new Date().toISOString(),
          featuredId: cache.featuredId,
          author: cache.author,
          books: cache.books,
          files: serializedFiles,
          bookmarks: cache.bookmarks,
          progress: cache.progress
        };
      });
    },

    importLibraryJSON: function (payload, mode) {
      if (!payload || !Array.isArray(payload.books)) {
        return Promise.reject(new Error('Invalid library archive format'));
      }
      return importPayload(payload, mode || 'replace');
    },

    resetToSeed: function () {
      cache.progress = {};
      cache.bookmarks = [];
      lsSet('progress', {});
      lsSet('bookmarks', []);
      var clearOps = idb
        ? Promise.all([clearStore('books'), clearStore('files'), clearStore('meta')])
        : Promise.resolve();
      return clearOps.then(function () {
        var savedDeployed = window.MC_DEPLOYED;
        window.MC_DEPLOYED = null;
        return seedInitialData().then(function () {
          window.MC_DEPLOYED = savedDeployed;
        });
      });
    }
  };
})(window.MC = window.MC || {});
