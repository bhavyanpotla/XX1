# VEdu — plain HTML / CSS / JavaScript

An AI-powered multilingual education platform for Indian classrooms, ported from a
Next.js 16 + React 19 + TypeScript codebase into **plain HTML, CSS and JavaScript**
with no framework, no bundler and no build step. The design, layout, copy, icons,
colours and animations are unchanged from the original.

> Translate, explain, quiz and caption — in eight Indian languages.

---

## Run it

```bash
node server.js          # http://localhost:3000
PORT=8080 node server.js
```

Only Node 18+ is required. There is nothing to install to run the app.

To make the AI features work, copy `.env.example` to `.env` and add keys:

```bash
cp .env.example .env
# then edit:
# SARVAM_KEYS=key1,key2
# GEMINI_KEYS=key1
```

Both providers are optional but at least one is needed: translation and lessons
try Sarvam first and fall back to Gemini. Speech synthesis uses Sarvam and falls
back to the browser's own voice. Without keys the pages still load and render
normally; only the AI calls return an error.

## Pages

| Route | File | What it does |
|---|---|---|
| `/` | `public/index.html` | Landing page with the animated language dial |
| `/translate` | `public/translate.html` | Text translation across 8 languages |
| `/lesson` | `public/lesson.html` | AI lesson explainer by topic, language and grade |
| `/quiz` | `public/quiz.html` | AI-generated multiple-choice quiz with scoring |
| `/pdf` | `public/pdf.html` | Upload a PDF, translate it page by page |
| `/dashboard` | `public/dashboard.html` | Learning analytics from local activity |
| `/classroom` | `public/classroom.html` | Live classroom overview |
| `/classroom/teacher` | `public/classroom-teacher.html` | Speech-to-text teacher console |
| `/classroom/display` | `public/classroom-display.html` | Full-screen student display |

The teacher console and the student display talk to each other over a browser
`BroadcastChannel` (`vedu-classroom`), so open both in two tabs of the same
browser.

## How it is put together

```
server.js              Node HTTP server: static files, clean URLs, JSON API
api/                   POST /api/translate, /api/tts, /api/quiz, /api/lesson
lib/                   server helpers: key pool, Sarvam/Gemini chat, prompts
public/
  *.html               one file per route
  css/base.css         fonts, resets, body defaults
  css/navbar.css       shared navbar (verbatim from the original component)
  css/tailwind.css     prebuilt Tailwind utilities used by the pages
  css/<page>.css       each page's own styles, verbatim from its <style> block
  js/shared.js         window.VEdu: languages, activity tracker, speech,
                       BroadcastChannel, PDF text extraction
  js/navbar.js         injects the shared navbar into #navbar
  js/<page>.js         each page's behaviour
```

### Styling

Each page keeps its original `class` names and its original `<style>` block,
copied byte for byte into `css/<page>.css`. Tailwind utilities are loaded twice:
from the Tailwind Play CDN (so nothing has to be built) and from
`css/tailwind.css`, a prebuilt copy of exactly the utilities these pages use. The
prebuilt sheet means the design still renders correctly when the CDN is blocked
or the site is opened offline.

If you add new Tailwind classes, regenerate that sheet:

```bash
npm install
npm run build:css
```

### What changed in the port

* React components became plain markup plus a small IIFE per page; `useState` and
  `useEffect` became variables and explicit render calls. Behaviour, timings and
  thresholds are unchanged.
* `next/font` became a Google Fonts `<link>` with the same Noto Sans families and
  the same `--f-en … --f-te` CSS variables.
* `next/link` became `<a href>`; the server maps clean URLs (`/quiz`) to files.
* `recharts` was not needed — the dashboard draws its own inline SVG, as the
  original did.
* `pdfjs-dist` is loaded from a CDN inside `VEdu.extractPages` instead of being
  bundled.
* Server route handlers were rewritten as plain Node handlers returning the same
  JSON shapes and the same error messages.

### Notes

* `app/api/dashboard/page.tsx` in the original was an older duplicate of the
  dashboard page served at `/api/dashboard`. It was not ported; the current
  dashboard is `/dashboard`.
* The navbar is `position: absolute` and overlays the top of every page, exactly
  as in the original — on the light PDF page it therefore sits over the heading.

## License

MIT.
