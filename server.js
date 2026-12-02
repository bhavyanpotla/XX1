/**
 * VEdu — plain Node HTTP server.
 *
 * Serves the static frontend from /public and exposes the same JSON endpoints
 * the original Next.js route handlers exposed (/api/translate, /api/tts,
 * /api/quiz, /api/lesson). No framework, no build step, no dependencies.
 *
 *   node server.js            # http://localhost:3000
 *   PORT=8080 node server.js
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

/* Minimal .env loader — KEY=value per line, no dependency needed. Real
   environment variables always win. */
(function loadEnv() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, ".env"), "utf8");
    raw.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return;
      const eq = trimmed.indexOf("=");
      if (eq === -1) return;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (key && process.env[key] === undefined) process.env[key] = value;
    });
  } catch {
    /* no .env file — fall back to the real environment */
  }
})();

const translate = require("./lib/routes/translate");
const tts = require("./lib/routes/tts");
const quiz = require("./lib/routes/quiz");
const lesson = require("./lib/routes/lesson");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

/* Clean URLs — the same paths the original app used, so every href in the
   markup keeps working unchanged. */
const PAGES = {
  "/": "index.html",
  "/translate": "translate.html",
  "/lesson": "lesson.html",
  "/quiz": "quiz.html",
  "/pdf": "pdf.html",
  "/dashboard": "dashboard.html",
  "/classroom": "classroom.html",
  "/classroom/teacher": "classroom-teacher.html",
  "/classroom/display": "classroom-display.html",
};

const API = {
  "/api/translate": translate,
  "/api/tts": tts,
  "/api/quiz": quiz,
  "/api/lesson": lesson,
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 12 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/";

  // --- API routes -----------------------------------------------------------
  const handler = API[pathname];
  if (handler) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { Allow: "POST, OPTIONS" });
      return res.end();
    }
    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }
    try {
      const body = await readJsonBody(req);
      const result = await handler(body);
      const { status = 200, ...payload } = result || {};
      return sendJson(res, status, payload);
    } catch (e) {
      return sendJson(res, 500, {
        error: e instanceof Error ? e.message : "Request failed",
      });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  // --- Pages (clean URLs) ---------------------------------------------------
  if (PAGES[pathname]) {
    return sendFile(res, path.join(PUBLIC_DIR, PAGES[pathname]));
  }

  // --- Static assets --------------------------------------------------------
  const safePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Forbidden");
  }

  fs.stat(safePath, (err, stat) => {
    if (!err && stat.isFile()) return sendFile(res, safePath);

    // "/translate.html" also works, and unknown paths fall back to 404.
    const withHtml = `${safePath}.html`;
    fs.stat(withHtml, (err2, stat2) => {
      if (!err2 && stat2.isFile()) return sendFile(res, withHtml);
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        '<!doctype html><meta charset="utf-8"><title>404 — VEdu</title>' +
          '<body style="font-family:system-ui;background:#08080a;color:#f1f1ef;display:grid;place-items:center;height:100vh;margin:0">' +
          '<div style="text-align:center"><h1 style="font-size:2rem;margin:0 0 .5rem">404</h1>' +
          '<p style="color:#8b8b92;margin:0 0 1.5rem">That page does not exist.</p>' +
          '<a href="/" style="color:#8ab4ff">Back to VEdu</a></div></body>'
      );
    });
  });
});

server.listen(PORT, () => {
  console.log(`VEdu running at http://localhost:${PORT}`);
});
