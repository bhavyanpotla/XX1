# VEdu — Vernacular Education & Real-Time Translation Platform

> An AI-supported education platform for mother-tongue learning, translation, lesson assistance and interactive learning activities.

**Tech focus:** Web • Generative AI • Prompt Engineering • Analytics

---

## 1. Problem Statement

**Vernacular Education & Real-Time Translation Platform**

India has hundreds of millions of school students, yet most high-quality study material and a large share of classroom teaching is delivered in English or Hindi. For a child whose home language is Tamil, Telugu, Bengali, Marathi, Gujarati or Kannada, this creates a double burden: they must learn the *subject* and the *language of instruction* at the same time.

The result is familiar in many classrooms:

- Students understand concepts better when taught in their mother tongue, but learning material in that language is limited.
- A teacher speaking in one language cannot easily serve a class whose students are most comfortable in different languages.
- Printed and PDF study material is often available in only one language.
- Teachers have little time to prepare level-appropriate explanations and quizzes for every topic.
- There is little visibility into how students are actually learning.

**The challenge:** build a web platform that uses Generative AI to translate, explain and assess content in Indian languages, in real time, at the right grade level.

---

## 2. Our Solution

VEdu is a web application that brings multilingual learning tools together in one place. It uses Generative AI with carefully designed prompts to:

- **Translate** text and study material between English and seven Indian languages.
- **Explain** any topic as a friendly teacher would, in the student's mother tongue, at the right grade level.
- **Assess** understanding with automatically generated multiple-choice quizzes.
- **Translate a teacher's speech live** so every student can follow the lesson in their own language.
- **Track** learning activity through a simple analytics dashboard.

### Supported languages

| Language | Native name |
|---|---|
| English | English |
| Hindi | हिन्दी |
| Bengali | বাংলা |
| Marathi | मराठी |
| Telugu | తెలుగు |
| Tamil | தமிழ் |
| Gujarati | ગુજરાતી |
| Kannada | ಕನ್ನಡ |

---

## 3. Why It Matters (Importance)

| Impact area | How VEdu helps |
|---|---|
| **Better understanding** | Students learn concepts in the language they think in, instead of decoding a second language first. |
| **Equity of access** | Rural and regional-language students get the same quality of explanations as English-medium students. |
| **Teacher support** | Teachers get instant explanations, examples and quizzes instead of spending hours preparing them. |
| **Inclusive classrooms** | One teacher can teach one lesson while each student reads it in their preferred language. |
| **Preserving mother tongues** | Technical subjects are taught in native scripts, supporting the use of regional languages in education. |
| **Data-driven learning** | Analytics show what students are practising and where to focus. |
| **Low barrier to entry** | Runs in a normal browser. No app install, no special hardware. |

---

## 4. Key Features

### 4.1 Text Translation (`/translate`)
Translate text across all eight languages. Translated output can be played back as speech using text-to-speech, with a fallback to the browser's built-in voice.

### 4.2 AI Lesson Explainer (`/lesson`)
Enter a **topic**, choose a **language** and a **grade**, and optionally ask a specific question. The AI returns:
- a short, grade-appropriate explanation,
- key points to remember,
- a relatable real-life example.

Everything is written in the native script (no transliteration), and technical terms are kept accurate, with the English term in brackets where no common word exists.

### 4.3 AI Quiz Generator (`/quiz`)
Generates multiple-choice questions on any topic, in any supported language and grade, with instant scoring so students can check their understanding.

### 4.4 PDF Translator (`/pdf`)
Upload a PDF and translate it page by page, making textbooks and worksheets usable in a student's mother tongue.

### 4.5 Live Classroom with Real-Time Translation
- The **teacher console** (`/classroom/teacher`) converts speech to text and sends each sentence to the class as it is spoken.
- The **student display** (`/classroom/display`) shows the lesson live. Each student picks their language and sees the translation as the teacher speaks.
- Each class is an isolated room identified by a code (for example `K7QM2X`), so many classes can run at once on different devices.

### 4.6 Accounts and Classes (`/login`, `/classes`)
- Sign up as a **teacher** or **student** with email verification (6-digit OTP).
- Teachers create classes and share the join code or link (`/join/CODE`).
- Students join using the code.

### 4.7 Learning Analytics Dashboard (`/dashboard`)
Visualises learning activity (translations, lessons, quizzes) so users can see their progress over time.

---

## 5. How It Works

```
 Student / Teacher (browser)
          │
          │  HTML + CSS + JavaScript (no framework, no build step)
          ▼
 ┌─────────────────────────────────────────────────────┐
 │                 Node.js server (server.js)          │
 │                                                     │
 │  Static pages ──────────────────────────► /public   │
 │  AI routes: /api/translate /api/lesson              │
 │             /api/quiz      /api/tts                 │
 │  Auth + classes + live sync (SSE) ──► lib/*         │
 └───────────────┬─────────────────────────────────────┘
                 │ prompts
                 ▼
     Generative AI providers
     Sarvam AI (primary)  →  Google Gemini (fallback)
```

### Step-by-step flow

1. **Input:** The user enters text, a topic, a PDF or speaks in the classroom.
2. **Prompt engineering:** The server builds a structured prompt that includes the topic, target language, grade level and strict output rules (native script, accurate terms, JSON format).
3. **AI generation:** The request goes to Sarvam AI first. If it fails or a key is exhausted, it falls back to Google Gemini. Several API keys can be rotated automatically.
4. **Validation:** The server checks and cleans the AI's JSON response before sending it to the page.
5. **Display:** The page renders the translation, lesson or quiz, and can read it aloud.
6. **Live classroom:** Each sentence from the teacher is posted to the server and pushed over Server-Sent Events to *only* the students in that class, where it is translated for each student's chosen language.
7. **Analytics:** Activity is recorded locally and shown on the dashboard.

### Prompt engineering highlights
- Role prompting: the model acts as an encouraging school teacher for a specific grade.
- Constrained output: responses must be valid JSON with fixed fields (explanation, key points, example, quiz options).
- Language control: native script only, no transliteration, technical terms preserved.
- Grade adaptation: vocabulary and depth change with the student's grade.

---

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Plain HTML, CSS, JavaScript; Tailwind utilities (prebuilt) |
| Backend | Node.js (zero dependencies) |
| Generative AI | Sarvam AI (primary), Google Gemini (fallback) |
| Speech | Browser speech recognition, Sarvam TTS with browser-voice fallback |
| Real-time | Server-Sent Events (SSE), scoped per class |
| Auth | scrypt password hashing, HttpOnly session cookies, email OTP |
| Storage | JSON file store (`DATA_DIR/db.json`) |
| Deployment | Docker, any Node host, or Netlify/Vercel for AI pages only |

---

## 7. Getting Started

### Requirements
Node.js 18 or newer. No packages to install.

### Run locally

```bash
cp .env.example .env     # add your API keys
node server.js           # http://localhost:3000
```

### Environment variables

```
SARVAM_KEYS=key1,key2    # comma-separate to rotate
GEMINI_KEYS=key1
SMTP_HOST=smtp.gmail.com # leave empty to print OTP codes in the terminal
SMTP_PORT=465
SMTP_USER=yourname@gmail.com
SMTP_PASS=your-app-password
MAIL_FROM=VEdu <yourname@gmail.com>
DATA_DIR=./data
```

At least one of `SARVAM_KEYS` or `GEMINI_KEYS` is needed for the AI features.

### Share it publicly from your own computer (free)

```bash
node server.js
cloudflared tunnel --url http://localhost:3000
```

This gives a public HTTPS link that works for the full app, including login and live classes, while your computer is on.

---

## 8. Deployment Options

| Target | AI pages | Login + live classes | Notes |
|---|---|---|---|
| Local + Cloudflare Tunnel | Yes | Yes | Free, only while your computer is on |
| Docker / VPS / Render / Railway / Fly.io | Yes | Yes | Needs a persistent disk at `DATA_DIR` |
| Netlify / Vercel | Yes | No | Serverless functions cannot hold live connections |

Live classroom sync needs one long-running Node process, which is why a plain static or serverless host is not enough for the full app.

---

## 9. Project Structure

```
server.js              Node HTTP server: static files, clean URLs, JSON API
lib/routes/            Handlers for translate, lesson, quiz and TTS
lib/                   Auth, classes, mailer, store, key pool, prompts, languages
api/                   Vercel handlers
netlify/functions/     Netlify handlers
public/                HTML pages, CSS and JavaScript
Dockerfile             Image for any Node host
```

---

## 10. Security and Privacy

- Passwords are hashed with scrypt and a per-user salt.
- Sessions use random tokens in HttpOnly, SameSite=Lax cookies.
- OTP codes are HMAC-hashed and rate limited.
- Login, OTP and class-join attempts are rate limited.
- POST requests must be same-origin JSON.
- API keys live in environment variables and are never committed.

---

## 11. Future Scope

- More Indian languages (Malayalam, Punjabi, Odia, Assamese, Urdu and others).
- Offline mode for low-connectivity schools.
- Teacher-curated lesson libraries and class-wide progress reports.
- Voice-based answers and pronunciation practice.
- Handwriting and textbook-image translation (OCR).
- Move the data store to a managed database for large-scale use.

---

## 12. License

MIT
