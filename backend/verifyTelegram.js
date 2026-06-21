// Проверка подлинности initData, которую присылает Telegram Mini App.
// Это защищает от подделки: без этой проверки кто угодно мог бы прислать
// "я — пользователь с id 12345" и читать/менять чужие данные.
// Алгоритм описан в официальной документации Telegram:
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app

const crypto = require("crypto");

function verifyTelegramInitData(initData, botToken) {
  if (!initData || !botToken) return null;

  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get("hash");
  if (!hash) return null;

  urlParams.delete("hash");

  // Строим строку для проверки: все поля кроме hash, отсортированные по ключу
  const dataCheckArr = [];
  for (const [key, value] of urlParams.entries()) {
    dataCheckArr.push(`${key}=${value}`);
  }
  dataCheckArr.sort();
  const dataCheckString = dataCheckArr.join("\n");

  // Секретный ключ — HMAC-SHA256 от строки "WebAppData" с ключом = токен бота
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const computedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  if (computedHash !== hash) return null;

  // Проверка свежести данных (защита от replay-атак) — не старше 24 часов
  const authDate = parseInt(urlParams.get("auth_date") || "0", 10);
  const now = Math.floor(Date.now() / 1000);
  if (now - authDate > 86400) return null;

  const userRaw = urlParams.get("user");
  if (!userRaw) return null;

  try {
    const user = JSON.parse(userRaw);
    return user; // { id, first_name, last_name, username, ... }
  } catch {
    return null;
  }
}

module.exports = { verifyTelegramInitData };
