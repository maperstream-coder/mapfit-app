require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
const { verifyTelegramInitData } = require("./verifyTelegram");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const BOT_TOKEN = process.env.BOT_TOKEN;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!BOT_TOKEN || !SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Не заданы переменные окружения BOT_TOKEN / SUPABASE_URL / SUPABASE_SERVICE_KEY");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Middleware: достаём и проверяем Telegram-пользователя из заголовка
function requireTelegramUser(req, res, next) {
  const initData = req.header("X-Telegram-Init-Data");
  const user = verifyTelegramInitData(initData, BOT_TOKEN);
  if (!user) {
    return res.status(401).json({ error: "Не удалось подтвердить пользователя Telegram" });
  }
  req.telegramUser = user;
  next();
}

app.get("/health", (req, res) => res.json({ ok: true }));

// Получить сохранённое состояние пользователя
app.get("/api/state", requireTelegramUser, async (req, res) => {
  const userId = String(req.telegramUser.id);
  const { data, error } = await supabase
    .from("user_states")
    .select("state")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Ошибка чтения данных" });
  }

  res.json({ state: data ? data.state : null });
});

// Сохранить (перезаписать) состояние пользователя
app.put("/api/state", requireTelegramUser, async (req, res) => {
  const userId = String(req.telegramUser.id);
  const { state } = req.body;
  if (state === undefined) return res.status(400).json({ error: "Поле state обязательно" });

  const { error } = await supabase
    .from("user_states")
    .upsert(
      {
        user_id: userId,
        username: req.telegramUser.username || null,
        first_name: req.telegramUser.first_name || null,
        state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Ошибка сохранения данных" });
  }

  res.json({ ok: true });
});

// Простая статистика по пользователю — пригодится позже для команды /stats в боте
app.get("/api/stats/:userId", async (req, res) => {
  // Этот эндпоинт дергает сам бот (сервер-сервер), поэтому защищаем секретным ключом,
  // а не Telegram initData.
  const secret = req.header("X-Bot-Secret");
  if (secret !== process.env.BOT_INTERNAL_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const { data, error } = await supabase
    .from("user_states")
    .select("state, updated_at")
    .eq("user_id", req.params.userId)
    .maybeSingle();

  if (error) return res.status(500).json({ error: "Ошибка чтения данных" });
  if (!data) return res.json({ found: false });

  res.json({ found: true, state: data.state, updated_at: data.updated_at });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Сервер запущен на порту ${PORT}`));
