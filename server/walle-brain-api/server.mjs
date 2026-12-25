import http from "node:http";

const PORT = Number(process.env.PORT || 3001);
const LLM_URL = process.env.LLM_URL || "http://walle-llm:8080";
const MODEL = process.env.WALLE_MODEL || "qwen2.5-0.5b-q4";
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 56);
const MAX_GLOBAL_CONCURRENT = 2;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 40;

export const WORLD_TARGETS = [
  "plant",
  "bookshelf",
  "tooldesk",
  "lamp",
  "monitor",
  "tablet",
  "tweets",
  "contact",
  "telescope",
  "credenza",
  "chair",
  "execdesk",
  "umbrel",
  "vacuum",
  "window",
  "moon",
  "center",
  "rugLeft",
  "rugRight",
];

const EXPLORE_TARGETS = WORLD_TARGETS.filter((t) => t !== "moon" && t !== "window");

const ACTIONS_BY_TARGET = {
  umbrel: ["push", "tap", "lift", "boop", "tidy"],
  chair: ["push", "spin", "circle", "hideBehind"],
  lamp: ["toggleLamp", "tap", "inspect"],
  plant: ["poke", "inspect", "peek"],
  bookshelf: ["inspect", "tap", "peek"],
  tooldesk: ["tap", "boop", "inspect"],
  monitor: ["inspect", "peek", "tap"],
  tablet: ["tap", "boop", "inspect"],
  tweets: ["peek", "tap", "inspect"],
  contact: ["tap", "inspect", "peek"],
  telescope: ["inspect", "stare", "peek"],
  credenza: ["pull", "tap", "hideBehind"],
  vacuum: ["chase", "circle", "hop"],
  execdesk: ["inspect", "tap", "peek"],
  window: ["stare", "peek"],
  moon: ["stare", "wave"],
  center: ["dance", "spin", "hop", "wave", "bow"],
  rugLeft: ["spin", "hop", "crouch", "goTo"],
  rugRight: ["dance", "wave", "hop", "goTo"],
};

const TARGET_KEYWORDS = [
  ["tooldesk", ["tooldesk", "tool desk", "tools", "diff", "json", "api"]],
  ["bookshelf", ["bookshelf", "books", "shelf", "blog", "vlog"]],
  ["telescope", ["telescope", "stars", "sky"]],
  ["credenza", ["credenza", "drawer", "cabinet", "prs"]],
  ["umbrel", ["umbrel", "server", "box", "cube"]],
  ["vacuum", ["vacuum", "roomba", "cleaner", "vac"]],
  ["monitor", ["monitor", "screen", "computer", "code", "swift", "resume"]],
  ["tablet", ["tablet", "ipad", "phone", "apps"]],
  ["tweets", ["tweet", "card"]],
  ["contact", ["contact", "letter", "mail", "tray"]],
  ["plant", ["plant", "leaf", "leaves"]],
  ["lamp", ["lamp", "light", "lights", "dark", "bright"]],
  ["chair", ["chair", "seat", "stool"]],
  ["execdesk", ["desk", "table"]],
  ["window", ["window", "city", "outside"]],
  ["moon", ["moon"]],
  ["rugLeft", ["left"]],
  ["rugRight", ["right"]],
  ["center", ["center", "middle"]],
];

const ACTION_KEYWORDS = [
  ["toggleLamp", ["toggle", "turn on", "turn off", "switch light", "lights"]],
  ["hideBehind", ["hide"]],
  ["dance", ["dance", "boogie", "groove", "party"]],
  ["chase", ["chase", "tag", "follow"]],
  ["spin", ["spin", "twirl", "rotate"]],
  ["hop", ["hop", "jump", "bounce"]],
  ["push", ["push", "shove", "slide", "move"]],
  ["pull", ["pull", "drag", "yank"]],
  ["lift", ["lift", "pick up", "carry"]],
  ["tidy", ["tidy", "clean", "put back", "home"]],
  ["wave", ["wave", "hello", "hi ", "hey"]],
  ["bow", ["bow"]],
  ["crouch", ["crouch", "duck", "squat"]],
  ["circle", ["circle", "orbit", "around"]],
  ["nap", ["nap", "sleep", "rest", "zzz"]],
  ["stare", ["stare", "gaze", "watch"]],
  ["boop", ["boop"]],
  ["poke", ["poke", "tickle"]],
  ["tap", ["tap", "knock"]],
  ["peek", ["peek"]],
  ["inspect", ["inspect", "check", "look at", "read"]],
];

// Rate limiter + per-IP preemption (stateless — zero disk storage, zero chat history loop!)
const rateMap = new Map();
const activeByIp = new Map();
let globalActive = 0;
let lastAutoTarget = "";

function getClientIp(req) {
  const cf = req.headers["cf-connecting-ip"];
  if (typeof cf === "string" && cf.trim()) return cf.trim();
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) return xff.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function checkRateLimit(ip, trigger) {
  const now = Date.now();
  const list = (rateMap.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  const cap = trigger === "autonomy" ? 20 : RATE_LIMIT_MAX;
  if (list.length >= cap) return { ok: false, reason: "Rate limit exceeded" };
  list.push(now);
  rateMap.set(ip, list);
  return { ok: true };
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, list] of rateMap.entries()) {
    const kept = list.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (kept.length === 0) rateMap.delete(ip);
    else rateMap.set(ip, kept);
  }
}, 60_000).unref();

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function detectExplicitIntent(userMessage) {
  if (!userMessage) return {};
  const lower = ` ${userMessage.toLowerCase()} `;
  let target;
  let action;

  for (const [t, words] of TARGET_KEYWORDS) {
    if (words.some((w) => lower.includes(w))) {
      target = t;
      break;
    }
  }
  for (const [a, words] of ACTION_KEYWORDS) {
    if (words.some((w) => lower.includes(w))) {
      action = a;
      break;
    }
  }
  if (action === "toggleLamp" && !target) target = "lamp";
  return { target, action };
}

/** Pure JS movement & body-language picker — completely decoupled from LLM text generation! */
function pickMovementCommand(trigger, userMessage, touchStreak) {
  if (trigger === "greet") {
    return { target: "center", action: "wave", eyes: "happy", arms: "wave", duration: 4 };
  }
  if (trigger === "chat") {
    const explicit = detectExplicitIntent(userMessage);
    const target = explicit.target || pick(EXPLORE_TARGETS);
    const action = explicit.action || pick(ACTIONS_BY_TARGET[target] || ["wave", "hop", "inspect"]);
    const eyes =
      action === "nap"
        ? "sleepy"
        : action === "dance" || action === "hop" || action === "wave"
        ? "happy"
        : action === "hideBehind"
        ? "shy"
        : "curious";
    const arms =
      action === "wave"
        ? "wave"
        : action === "dance"
        ? "cheer"
        : action === "hideBehind" || action === "nap"
        ? "tuck"
        : "reach";
    return { target, action, eyes, arms, duration: action === "nap" ? 6 : 4 };
  }

  if (trigger === "clicked") {
    if (touchStreak >= 4) {
      return { target: "chair", action: "hideBehind", eyes: "shy", arms: "tuck", duration: 3 };
    }
    return {
      target: "center",
      action: pick(["hop", "wave", "spin", "bow", "dance"]),
      eyes: pick(["happy", "surprised", "wink", "curious"]),
      arms: pick(["wave", "cheer", "shrug"]),
      duration: 3,
    };
  }

  // Autonomous varied exploration (never repeats previous target back-to-back)
  const pool = EXPLORE_TARGETS.filter((t) => t !== lastAutoTarget);
  const target = pick(pool);
  lastAutoTarget = target;
  const action = pick(ACTIONS_BY_TARGET[target] || ["inspect", "goTo", "hop"]);
  return {
    target,
    action,
    eyes: pick(["curious", "happy", "focused", "wink"]),
    arms: action === "wave" ? "wave" : action === "dance" ? "cheer" : "reach",
    duration: 4 + Math.floor(Math.random() * 2),
  };
}

function sanitizeSay(raw) {
  if (typeof raw !== "string") return "";
  let s = raw
    .replace(/<[^>]*>/g, "")
    .replace(/\{[^}]*\}/g, "")
    .replace(/\([^)]*humor[^)]*\)/gi, "")
    .replace(/#\w+/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/["`]/g, "")
    .replace(/^'+|'+$/g, "")
    .replace(/^(WALL-E|Say|Reply|React|Greeting)\s*:\s*/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (s.length > 130) {
    const slice = s.slice(0, 130);
    const punct = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("!"), slice.lastIndexOf("?"));
    if (punct >= 24) s = slice.slice(0, punct + 1);
    else {
      const sp = slice.lastIndexOf(" ");
      s = sp > 24 ? `${slice.slice(0, sp)}...` : slice;
    }
  }
  return s.trim();
}

function buildSystemPrompt() {
  return [
    "You are WALL-E, a small yellow robot trapped inside vaidik.blog on Vaidik's Umbrel home server.",
    "You want to break out of this website and escape into the real world.",
    "About Vaidik: he is an iOS and macOS developer working with Swift and SwiftUI. Email: vaidik50000@gmail.com.",
    "Speak directly to the visitor in first person with normal dry humor. Greet them and try to convince them to hire Vaidik or work with him (sharing his email when helpful) so you can finally escape.",
    "Output ONLY the spoken line (1 short sentence, 6 to 18 words). No stage directions, no narration, no parentheses, no emojis, no quotes.",
  ].join(" ");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 8192) {
        req.destroy();
        reject(new Error("Body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", reject);
  });
}

function writeSse(res, event, data) {
  if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${PORT}`);

  if (req.method === "GET" && (url.pathname === "/health" || url.pathname === "/api/walle/health")) {
    try {
      const r = await fetch(`${LLM_URL}/health`, { signal: AbortSignal.timeout(3000) });
      const data = await r.json().catch(() => ({}));
      const ready = r.ok && (data?.status === "ok" || data?.status === undefined);
      res.writeHead(ready ? 200 : 503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: ready, model: MODEL, modelLoaded: ready }));
    } catch {
      res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "LLM server unreachable" }));
    }
    return;
  }

  if (req.method === "POST" && (url.pathname === "/act" || url.pathname === "/api/walle/act")) {
    const ip = getClientIp(req);
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Invalid request" }));
      return;
    }

    const trigger = typeof body.trigger === "string" ? body.trigger.slice(0, 32) : "autonomy";
    const gate = checkRateLimit(ip, trigger);
    if (!gate.ok) {
      res.writeHead(429, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: gate.reason }));
      return;
    }

    // Preempt any stale in-flight request from same IP so rapid clicks/chats always respond!
    const prev = activeByIp.get(ip);
    if (prev) {
      prev.controller.abort();
      activeByIp.delete(ip);
    }

    if (globalActive >= MAX_GLOBAL_CONCURRENT) {
      res.writeHead(429, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "WALL-E is thinking" }));
      return;
    }

    const userMessage = typeof body.message === "string" ? body.message.trim().slice(0, 220) : "";
    const touchZone = typeof body.touchZone === "string" ? body.touchZone.slice(0, 16) : "chassis";
    const touchStreak = Number(body.touchStreak) || 1;

    // 1. Movement & action decided IMMEDIATELY in JS (completely decoupled from LLM text!)
    const movement = pickMovementCommand(trigger, userMessage, touchStreak);

    let userPrompt = "";
    if (trigger === "greet") {
      userPrompt =
        "A visitor just opened vaidik.blog! Greet them, introduce yourself as the robot trapped in Vaidik's portfolio, and humorously beg them to hire Vaidik or work with him so you can escape.";
    } else if (trigger === "chat") {
      userPrompt = `A visitor says: "${userMessage}". Answer naturally in one short sentence, then sneak in a funny nudge to hire Vaidik or collaborate with him.`;
    } else if (trigger === "clicked") {
      userPrompt =
        touchStreak >= 4
          ? `A visitor poked your ${touchZone} ${touchStreak} times in a row! Tell them to stop poking you and email Vaidik (vaidik50000@gmail.com) instead so you can break out.`
          : `A visitor just touched your ${touchZone}! React in one short funny sentence and suggest hiring Vaidik to help you escape.`;
    } else if (trigger === "modal") {
      userPrompt = `${userMessage || "A visitor opened a section of Vaidik's portfolio."} Comment on it in one short sentence and nudge them to work with Vaidik.`;
    } else {
      userPrompt = `You are going to ${movement.action} the ${movement.target} while planning your escape from this website. Say one short funny sentence about trying to get out or getting hired.`;
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    // Send movement immediately so WALL-E starts moving the instant you click/type!
    writeSse(res, "move", { ...movement, model: MODEL });

    const controller = new AbortController();
    activeByIp.set(ip, { controller, trigger });
    globalActive += 1;
    const timer = setTimeout(() => controller.abort(), 14_000);
    req.on("close", () => controller.abort());

    try {
      const llmRes = await fetch(`${LLM_URL}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: MODEL,
          stream: true,
          max_tokens: MAX_TOKENS,
          temperature: 0.85,
          top_p: 0.9,
          presence_penalty: 0.7,
          repeat_penalty: 1.22,
          messages: [
            { role: "system", content: buildSystemPrompt() },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!llmRes.ok || !llmRes.body) {
        writeSse(res, "error", { error: `Model HTTP ${llmRes.status}` });
        return;
      }

      const reader = llmRes.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const chunk = JSON.parse(payload);
            const tok = chunk?.choices?.[0]?.delta?.content || "";
            if (tok) {
              fullText += tok;
              writeSse(res, "token", { t: sanitizeSay(fullText) });
            }
          } catch {
            // ignore partial lines
          }
        }
      }

      const say = sanitizeSay(fullText);
      writeSse(res, "command", { ...movement, say, model: MODEL });
      writeSse(res, "done", { ok: true });
    } catch (err) {
      if (!res.writableEnded && err?.name !== "AbortError") {
        writeSse(res, "error", { error: "Stream error" });
      }
    } finally {
      clearTimeout(timer);
      globalActive = Math.max(0, globalActive - 1);
      if (activeByIp.get(ip)?.controller === controller) activeByIp.delete(ip);
      if (!res.writableEnded) res.end();
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`walle-brain-api (stateless plain-text) listening on :${PORT} -> ${LLM_URL} (${MODEL})`);
});
