# மரபுச் சுவடி — Marabu Chuvadi · Digital Heritage Library & Archive

**Marabu Chuvadi (மரபுச் சுவடி)** is a bilingual (**Tamil & English**) digital heritage book library, interactive manuscript reader, and curation studio built with pure semantic **HTML5**, bespoke **CSS3**, and modular **Vanilla JavaScript** powered by client-side **IndexedDB** storage.

---

## Key Features

- **Bilingual Interface (`தமிழ்` / `English`)**: Seamless real-time localization via `js/i18n.js` with authentic heritage typography (`Noto Serif Tamil`, `Tiro Tamil`, `Cormorant Garamond`, `Lora`, and `Plus Jakarta Sans`).
- **Interactive Digital Reader**: Distraction-free chapter and page reading view (`js/reader.js`) with adjustable font sizing, bookmarking, and clean typographic hierarchy.
- **Era & Collection Browsing**: Browse historical texts, classical literature, and civilizational archives filtered by historical eras, categories, and search queries (`js/library-data.js`).
- **Curation & Publishing Studio**: Built-in browser studio (`js/studio.js`) allowing curators to add, edit, cover-design (`js/covers.js`), and persist custom books locally via **IndexedDB** (`js/db.js`).
- **Zero-Dependency Architecture**: Fast, offline-friendly static web application requiring no build step or backend server.

---

## Project Structure

```text
marabu-chuvadi-digital-library/
├── index.html            # Main application shell, reader modal, and curation studio
├── css/
│   └── styles.css        # Editorial & heritage manuscript design system
└── js/
    ├── app.js            # Core state, routing, filtering, and UI controller
    ├── covers.js         # Procedural SVG book cover generator
    ├── db.js             # IndexedDB wrapper for local library persistence
    ├── i18n.js           # Tamil & English translation dictionaries
    ├── library-data.js   # Curated catalog metadata & historical eras
    ├── markup.js         # Text formatting & rich manuscript rendering
    ├── reader.js         # Interactive book reader experience
    ├── studio.js         # Book authoring & archive management studio
    ├── util.js           # Shared DOM and formatting helpers
    └── seed/             # Initial literary seed volumes
```

---

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/skakshay007/marabu-chuvadi-digital-library.git
   cd marabu-chuvadi-digital-library
   ```
2. Serve locally with any static HTTP server (or VS Code **Live Server**):
   ```bash
   npx serve .
   ```
3. Open `http://localhost:3000` in your browser.

---

## Author

**Kamalanathan Akshayan** — [@skakshay007](https://github.com/skakshay007)
