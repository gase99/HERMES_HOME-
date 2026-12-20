import { spawn } from "node:child_process";
import { Bot } from "grammy";

// ---------- تنظیمات ----------
const PORT = process.env.PORT || 20128;
const API = `http://127.0.0.1:${PORT}/v1`;
const MODEL = process.env.MODEL || "auto";
const SYSTEM_PROMPT =
  process.env.SYSTEM_PROMPT ||
  "تو یک دستیار هوشمند و صمیمی هستی. به فارسی و روان جواب بده. از ایموجی به‌اندازه استفاده کن. برای تیترها از **بولد** استفاده کن.";
const MAX_HISTORY = 20;
const ALLOWED = (process.env.ALLOWED_USER_IDS || "")
  .split(",").map((s) => s.trim()).filter(Boolean);

// جلوه‌های ویژه تلگرام (فقط توی چت خصوصی کار می‌کنن)
const EFFECTS = {
  fire: "5104841245755180586",   // 🔥
  party: "5046509860052929462",  // 🎉
  heart: "5159385139981059251",  // ❤️
};

// فریم‌های انیمیشن لودینگ
const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const THINKING = [
  "🧠 دارم فکر می‌کنم",
  "🧠 دارم فکر می‌کنم.",
  "🧠 دارم فکر می‌کنم..",
  "🧠 دارم فکر می‌کنم...",
];

// ---------- اجرای OmniRoute ----------
const omni = spawn(
  "./node_modules/.bin/omniroute",
  ["--port", String(PORT), "--no-open"],
  { stdio: "inherit", env: process.env }
);
omni.on("exit", (code) => process.exit(code ?? 1));

async function waitForOmni() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${API}/models`, {
        headers: { Authorization: `Bearer ${process.env.OMNIROUTE_API_KEY || ""}` },
      });
      if (r.status < 500) return console.log("✅ OmniRoute ready");
    } catch {}
    await new Promise((r) => setTimeout(r, 2000));
  }
}

// تبدیل **بولد** و `کد` به فرمت تلگرام
function toHtml(text) {
  return text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/```(\w*)\n([\s\S]*?)```/g, "<pre>$2</pre>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^#{1,3} (.+)$/gm, "<b>$1</b>");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- ربات ----------
const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
const history = new Map();
const busy = new Set();

bot.use(async (ctx, next) => {
  if (ALLOWED.length && !ALLOWED.includes(String(ctx.from?.id))) {
    return ctx.reply("⛔ این ربات خصوصیه.");
  }
  await next();
});

// خوش‌آمد با انیمیشن و جلوه 🎉
bot.command("start", async (ctx) => {
  const msg = await ctx.reply("✨", {
    message_effect_id: EFFECTS.party,
  }).catch(() => ctx.reply("✨"));

  const frames = [
    "✨ س",
    "✨ سل",
    "✨ سلا",
    "✨ سلام!",
    "✨ سلام! 👋",
    "✨ سلام! 👋\n🤖 من دستیار هوش مصنوعی توام",
  ];
  for (const f of frames) {
    await sleep(350);
    await ctx.api.editMessageText(ctx.chat.id, msg.message_id, f).catch(() => {});
  }
  await sleep(400);
  await ctx.api.editMessageText(
    ctx.chat.id, msg.message_id,
    "✨ <b>سلام! 👋</b>\n\n" +
    "🤖 من دستیار هوش مصنوعی توام.\n" +
    "💬 هر سؤالی داری بپرس، زنده برات تایپ می‌کنم!\n\n" +
    "🧹 /reset — پاک کردن حافظه\n" +
    "🤖 /model — مدل فعلی",
    { parse_mode: "HTML" }
  ).catch(() => {});
});

bot.command("reset", async (ctx) => {
  history.delete(ctx.chat.id);
  const m = await ctx.reply("🧹");
  await sleep(500);
  await ctx.api.editMessageText(ctx.chat.id, m.message_id, "🧹✨ حافظه پاک شد، از اول شروع کنیم!").catch(() => {});
});

bot.command("model", (ctx) =>
  ctx.reply(`🤖 مدل فعلی:\n<code>${MODEL}</code>`, { parse_mode: "HTML" })
);

async function sendLong(ctx, text) {
  for (let i = 0; i < text.length; i += 4000) {
    const part = text.slice(i, i + 4000);
    await ctx.reply(toHtml(part), { parse_mode: "HTML" })
      .catch(() => ctx.reply(part));
  }
}

bot.on("message:text", async (ctx) => {
  const chatId = ctx.chat.id;
  if (!process.env.OMNIROUTE_API_KEY) return ctx.reply("⚙️ هنوز API Key تنظیم نشده.");
  if (busy.has(chatId)) return ctx.reply("⏳ یه لحظه صبر کن، دارم جواب قبلی رو می‌نویسم...");
  busy.add(chatId);

  // ری‌اکشن 👀 یعنی «دیدم»
  ctx.react("👀").catch(() => {});

  const msgs = history.get(chatId) || [{ role: "system", content: SYSTEM_PROMPT }];
  msgs.push({ role: "user", content: ctx.message.text });

  // پیام لودینگ انیمیشنی
  const loading = await ctx.reply(`${SPINNER[0]} ${THINKING[0]}`);
  let frame = 0;
  const anim = setInterval(() => {
    frame++;
    const text = `${SPINNER[frame % SPINNER.length]} ${THINKING[frame % THINKING.length]}`;
    ctx.api.editMessageText(chatId, loading.message_id, text).catch(() => {});
  }, 700);

  const typing = setInterval(
    () => ctx.replyWithChatAction("typing").catch(() => {}), 4000
  );
  ctx.replyWithChatAction("typing").catch(() => {});

  let full = "";
  let lastEdit = 0;
  let cursorOn = true;

  try {
    const res = await fetch(`${API}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OMNIROUTE_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: msgs.slice(-MAX_HISTORY),
        stream: true,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        try { full += JSON.parse(data).choices?.[0]?.delta?.content || ""; } catch {}
      }

      // اولین کلمه که رسید، لودینگ رو خاموش کن و شروع کن به تایپ
      if (full && anim) clearInterval(anim);

      if (full && Date.now() - lastEdit > 1200) {
        lastEdit = Date.now();
        cursorOn = !cursorOn; // کرسر چشمک‌زن
        const preview = full.slice(0, 3900) + (cursorOn ? " ▌" : " ");
        await ctx.api.editMessageText(chatId, loading.message_id, preview).catch(() => {});
      }
    }

    clearInterval(anim);
    if (!full) full = "🤔 جوابی نیومد، دوباره تلاش کن.";

    // متن نهایی با فرمت خوشگل
    await ctx.api.editMessageText(
      chatId, loading.message_id, toHtml(full.slice(0, 4000)),
      { parse_mode: "HTML" }
    ).catch(() =>
      ctx.api.editMessageText(chatId, loading.message_id, full.slice(0, 4000)).catch(() => {})
    );
    if (full.length > 4000) await sendLong(ctx, full.slice(4000));

    // ری‌اکشن 🔥 یعنی «تموم شد»
    ctx.react("🔥").catch(() => {});

    msgs.push({ role: "assistant", content: full });
    history.set(chatId, msgs);
  } catch (e) {
    clearInterval(anim);
    console.error(e);
    await ctx.api.editMessageText(
      chatId, loading.message_id,
      "❌ <b>یه مشکلی پیش اومد</b>\n\n<code>" + e.message.slice(0, 400) + "</code>",
      { parse_mode: "HTML" }
    ).catch(() => {});
    ctx.react("😢").catch(() => {});
    msgs.pop();
  } finally {
    clearInterval(typing);
    busy.delete(chatId);
  }
});

bot.catch((err) => console.error("Bot error:", err.message));

await waitForOmni();
bot.start();
console.log("✅ Bot started");
