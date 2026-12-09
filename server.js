const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.OPENROUTER_API_KEY || "";
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/auto";
const PUBLIC_DIR = path.join(__dirname, "public");

const SYSTEM_PROMPT = `You are Robox AI, an expert Roblox game designer and Luau developer.
Turn the user's idea into a practical Roblox Studio implementation plan.
Include: game concept and core loop; a realistic first milestone; exact Roblox
Explorer paths; complete Luau scripts labelled Script, LocalScript, or
ModuleScript; required RemoteEvents/RemoteFunctions; server-side validation;
and a testing checklist. Keep currency, rewards, damage, purchases, and
inventory server-authoritative. Use valid Roblox APIs. Do not claim to edit,
run, or publish the user's Roblox place.`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 50000) throw new Error("Request is too large.");
  }
  return JSON.parse(raw || "{}");
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/api/status") {
    return json(res, 200, {
      ok: true,
      aiConnected: Boolean(API_KEY),
      model: API_KEY ? MODEL : null,
      message: API_KEY ? "AI is configured." : "Add an API key on your hosting service to enable generation."
    });
  }

  if (req.method === "POST" && url.pathname === "/api/generate") {
    try {
      const body = await readBody(req);
      const prompt = String(body.prompt || "").trim();
      if (!prompt) return json(res, 400, { error: "Describe your Roblox game idea first." });
      if (!API_KEY) {
        return json(res, 503, {
          error: "Robox AI is deployed, but its AI provider key has not been configured yet."
        });
      }

      const history = Array.isArray(body.history)
        ? body.history.slice(-6).filter(m => m && ["user", "assistant"].includes(m.role))
            .map(m => ({ role: m.role, content: String(m.content || "").slice(0, 6000) }))
        : [];

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
          "X-Title": "Robox AI"
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...history,
            { role: "user", content: prompt.slice(0, 10000) }
          ],
          temperature: 0.35
        }),
        signal: AbortSignal.timeout(45000)
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        return json(res, response.status, {
          error: result?.error?.message || "The AI provider request failed. Check the server configuration."
        });
      }
      const reply = result?.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) {
        return json(res, 502, { error: "The AI returned an empty response. Try again." });
      }
      return json(res, 200, { reply, model: MODEL });
    } catch (error) {
      return json(res, 502, {
        error: error.name === "TimeoutError" ? "The AI request timed out. Try again." : error.message
      });
    }
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return json(res, 400, { error: "Invalid path." }); }

  if (pathname === "/") pathname = "/index.html";
  const filePath = path.resolve(PUBLIC_DIR, "." + pathname);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return json(res, 403, { error: "Forbidden." });

  fs.readFile(filePath, (error, content) => {
    if (error) return json(res, 404, { error: "Not found." });
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Robox AI listening on port ${PORT}`);
});
