/* =========================================================
   FATHIMA HASNA — PORTFOLIO SERVER
   ---------------------------------------------------------
   A small, dependency-free Node.js server that:
     • serves index.html, script.js and /assets (including the compiled Tailwind CSS)
     • accepts contact-form messages at POST /api/contact
     • checks every field again on the server
     • blocks spam with a hidden field and a simple rate limit
     • saves each message to data/messages.json
     • emails each message through Resend when configured

   Run it with:   node server.js
   Then open:     http://localhost:3000

   Email settings live in .env (see .env.example).
   ========================================================= */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/* =========================================================
   1. SETTINGS
   ========================================================= */

/** Read a local .env file without needing any npm package. */
function loadEnvFile() {
  const file = path.join(__dirname, ".env");
  if (!fs.existsSync(file)) return;

  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const equals = trimmed.indexOf("=");
    if (equals === -1) continue;

    const key = trimmed.slice(0, equals).trim();
    let value = trimmed.slice(equals + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");

const CONTACT_TO = process.env.CONTACT_TO || "hasnafathii2398@gmail.com";
const CONTACT_FROM =
  process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>";
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";

const MAX_BODY_BYTES = 12 * 1024; // 12 KB is plenty for a message
const RATE_LIMIT = { windowMs: 15 * 60 * 1000, max: 8 };

/* =========================================================
   2. HELPERS
   ========================================================= */

function baseHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
      "img-src 'self' data:; " +
      "style-src 'self' https://fonts.googleapis.com; " +
      "font-src https://fonts.gstatic.com; " +
      "script-src 'self'; " +
      "connect-src 'self'; " +
      "base-uri 'self'; " +
      "form-action 'self'; " +
      "frame-ancestors 'none'"
  );
}

function sendJson(res, status, body) {
  baseHeaders(res);
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function sendText(res, status, text) {
  baseHeaders(res);
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    "Cache-Control": "no-store",
  });
  res.end(text);
}

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[character])
  );

/* =========================================================
   3. STATIC FILES
   Only these files/folders are public. server.js, .env,
   package.json and data/ can never be downloaded.
   ========================================================= */

const STATIC_FILES = new Set(["/index.html", "/script.js"]);

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
};

/** Turns a URL path into a real file path, or null if it isn't public. */
function findStaticFile(pathname) {
  if (pathname === "/") pathname = "/index.html";

  if (STATIC_FILES.has(pathname)) {
    return path.join(ROOT, pathname);
  }

  if (pathname.startsWith("/assets/")) {
    const assetsRoot = path.join(ROOT, "assets");
    const filePath = path.join(ROOT, pathname);
    const relative = path.relative(assetsRoot, filePath);

    // Reject ".." tricks that try to escape the assets folder.
    if (relative && !relative.startsWith("..") && !path.isAbsolute(relative)) {
      return filePath;
    }
  }

  return null;
}

function serveStatic(req, res, pathname) {
  const filePath = findStaticFile(pathname);
  if (!filePath) return sendText(res, 404, "Not found");

  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) return sendText(res, 404, "Not found");

    const extension = path.extname(filePath).toLowerCase();
    const type = CONTENT_TYPES[extension] || "application/octet-stream";

    // Pages and code are always re-checked, so edits show up immediately.
    // Images and the CV can be cached for a day.
    const shouldRevalidate = [".html", ".css", ".js"].includes(extension);

    baseHeaders(res);
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stat.size,
      "Cache-Control": shouldRevalidate
        ? "no-cache"
        : "public, max-age=86400",
    });

    if (req.method === "HEAD") return res.end();

    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!res.headersSent) sendText(res, 500, "Could not read the file");
      else res.destroy();
    });
    stream.pipe(res);
  });
}

/* =========================================================
   4. CONTACT FORM
   ========================================================= */

const requestLog = new Map();

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}

/** Allows up to 8 messages per 15 minutes from one connection. */
function isRateLimited(ip) {
  const now = Date.now();
  const recent = (requestLog.get(ip) || []).filter(
    (time) => now - time < RATE_LIMIT.windowMs
  );

  if (recent.length >= RATE_LIMIT.max) {
    requestLog.set(ip, recent);
    return true;
  }

  recent.push(now);
  requestLog.set(ip, recent);

  // Keep the map from growing forever.
  if (requestLog.size > 5000) requestLog.clear();

  return false;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      size += chunk.length;

      if (size > MAX_BODY_BYTES) {
        const error = new Error("Your message is too long.");
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }

      chunks.push(chunk);
    });

    req.on("end", () => {
      if (size === 0) {
        const error = new Error("The request was empty.");
        error.status = 400;
        return reject(error);
      }

      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          throw new Error("invalid");
        }
        resolve(body);
      } catch {
        const error = new Error("The request data was not valid.");
        error.status = 400;
        reject(error);
      }
    });

    req.on("error", () => {
      const error = new Error("The request was interrupted.");
      error.status = 400;
      reject(error);
    });
  });
}

function validateMessage(body) {
  const values = {
    name: clean(body.name),
    email: clean(body.email),
    subject: clean(body.subject),
    message: clean(body.message),
  };

  const errors = {};

  if (values.name.length < 2 || values.name.length > 80) {
    errors.name = "Please enter your name (2–80 characters).";
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (
    values.email.length > 254 ||
    !emailPattern.test(values.email)
  ) {
    errors.email = "Please enter a valid email address.";
  }

  if (values.subject.length < 3 || values.subject.length > 120) {
    errors.subject = "Please use a subject between 3 and 120 characters.";
  }

  if (values.message.length < 10 || values.message.length > 3000) {
    errors.message = "Please write a message between 10 and 3,000 characters.";
  }

  return { values, errors };
}

function saveMessage(entry) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });

    let messages = [];
    if (fs.existsSync(MESSAGES_FILE)) {
      try {
        const existing = JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf8"));
        if (Array.isArray(existing)) messages = existing;
      } catch {
        messages = [];
      }
    }

    messages.push(entry);

    // Keep the last 1,000 messages.
    if (messages.length > 1000) messages = messages.slice(-1000);

    fs.writeFileSync(
      MESSAGES_FILE,
      JSON.stringify(messages, null, 2),
      "utf8"
    );
    return true;
  } catch (error) {
    console.error("[contact] Could not save the message:", error.message);
    return false;
  }
}

/** Sends the message through Resend. Returns true when it was accepted. */
async function sendEmail(entry) {
  if (!RESEND_API_KEY) {
    console.warn(
      "[contact] RESEND_API_KEY is not set — message saved to data/messages.json only."
    );
    return false;
  }

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#15233B;line-height:1.6">
      <h2 style="margin:0 0 16px">New portfolio message</h2>
      <p><strong>Name:</strong> ${escapeHtml(entry.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(entry.email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(entry.subject)}</p>
      <hr style="border:none;border-top:1px solid #E2D4C0;margin:18px 0">
      <p style="white-space:pre-wrap">${escapeHtml(entry.message)}</p>
    </div>
  `;

  const text = [
    "New portfolio message",
    "",
    `Name: ${entry.name}`,
    `Email: ${entry.email}`,
    `Subject: ${entry.subject}`,
    "",
    entry.message,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: entry.email,
        subject: `[Portfolio] ${entry.subject}`,
        html,
        text,
      }),
    });

    if (!response.ok) {
      console.error(
        "[contact] Resend rejected the email:",
        response.status,
        await response.text()
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error("[contact] Could not reach Resend:", error.message);
    return false;
  }
}

async function handleContact(req, res) {
  const ip = getClientIp(req);

  if (isRateLimited(ip)) {
    return sendJson(res, 429, {
      ok: false,
      message:
        "Too many messages from this connection. Please try again in a few minutes.",
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return sendJson(res, error.status || 400, {
      ok: false,
      message: error.message || "The request could not be read.",
    });
  }

  // Hidden field filled in? It's a bot. Pretend it worked.
  if (clean(body.website)) {
    return sendJson(res, 200, {
      ok: true,
      message: "Thank you! Your message has been received.",
    });
  }

  const { values, errors } = validateMessage(body);

  if (Object.keys(errors).length > 0) {
    return sendJson(res, 400, {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      errors,
    });
  }

  const entry = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: values.name,
    email: values.email,
    subject: values.subject,
    message: values.message,
    emailed: false,
  };

  entry.emailed = await sendEmail(entry);
  const stored = saveMessage(entry);

  console.log(
    `[contact] ${entry.receivedAt} — ${entry.name} — "${entry.subject}" — emailed:${entry.emailed} stored:${stored}`
  );

  if (!entry.emailed && !stored) {
    return sendJson(res, 503, {
      ok: false,
      message:
        "The message could not be delivered. Please email me directly at hasnafathii2398@gmail.com.",
    });
  }

  return sendJson(res, 200, {
    ok: true,
    message: entry.emailed
      ? "Thank you! Your message has been sent. I'll get back to you soon."
      : "Thank you! Your message has been received. I'll get back to you soon.",
  });
}

/* =========================================================
   5. REQUEST ROUTER
   ========================================================= */

async function handleRequest(req, res) {
  let pathname;

  try {
    pathname = decodeURIComponent(
      new URL(req.url, `http://${req.headers.host || "localhost"}`).pathname
    );
  } catch {
    return sendJson(res, 400, { ok: false, message: "Bad request." });
  }

  if (pathname.includes("\0") || pathname.includes("\\")) {
    return sendJson(res, 400, { ok: false, message: "Bad request." });
  }

  if (pathname === "/api/health") {
    if (req.method !== "GET") {
      return sendJson(res, 405, { ok: false, message: "Method not allowed." });
    }
    return sendJson(res, 200, { ok: true, service: "portfolio" });
  }

  if (pathname === "/api/contact") {
    if (req.method !== "POST") {
      return sendJson(res, 405, {
        ok: false,
        message: "Use POST to send a message.",
      });
    }
    return handleContact(req, res);
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { ok: false, message: "Method not allowed." });
  }

  return serveStatic(req, res, pathname);
}

/* =========================================================
   6. START
   ========================================================= */

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error("[server] Unhandled error:", error);
    if (!res.headersSent) {
      sendJson(res, 500, {
        ok: false,
        message: "Something went wrong on the server.",
      });
    } else {
      res.destroy();
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Portfolio running at http://localhost:${PORT}`);
  console.log(
    RESEND_API_KEY
      ? `Email delivery is ON — messages go to ${CONTACT_TO}`
      : "Email delivery is OFF — messages are saved to data/messages.json"
  );
});
