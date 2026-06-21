// Минимальный бот: отвечает на /start кнопкой, открывающей Mini App.
// Запускается отдельным процессом (можно на том же сервере, что и backend).

require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");

const token = process.env.BOT_TOKEN;
const webAppUrl = process.env.WEB_APP_URL; // URL вашего задеплоенного фронтенда, https://...

if (!token || !webAppUrl) {
  console.error("Заполните BOT_TOKEN и WEB_APP_URL в .env перед запуском бота");
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, "Добро пожаловать в MapFit — трекер привычек как путешествие 🧭", {
    reply_markup: {
      inline_keyboard: [[{ text: "Открыть MapFit", web_app: { url: webAppUrl } }]],
    },
  });
});

console.log("Бот запущен и слушает команды...");
