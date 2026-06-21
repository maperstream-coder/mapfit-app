import { useEffect, useRef, useState } from "react";

/* ============================================================
   ИНТЕГРАЦИЯ С TELEGRAM MINI APP

   Этот хук делает три вещи:
   1. Инициализирует Telegram WebApp SDK (растягивает на весь экран,
      сообщает Telegram что приложение готово).
   2. При первом запуске загружает ранее сохранённое состояние с сервера.
   3. Каждый раз, когда state меняется, отправляет его на сервер
      (с небольшой задержкой — debounce, чтобы не слать запрос на
      каждое мелкое изменение).
============================================================ */

// Адрес вашего бэкенда. После деплоя backend на Render/Railway,
// замените на реальный URL вида https://your-backend.onrender.com
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function getInitData(): string {
  // @ts-ignore — Telegram кладёт свой объект в window при открытии внутри клиента
  const tg = window.Telegram?.WebApp;
  return tg?.initData || "";
}

export function useTelegramReady() {
  useEffect(() => {
    // @ts-ignore
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand(); // открыть на полную высоту экрана
      tg.setHeaderColor?.("#FBFAFE");
      tg.setBackgroundColor?.("#EDE7FA");
    }
  }, []);
}

export function useTelegramSync<T>(state: T, setState: (s: any) => void) {
  const [loaded, setLoaded] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstLoadDone = useRef(false);

  // Шаг 1: при монтировании — загрузить сохранённое состояние
  useEffect(() => {
    const initData = getInitData();

    if (!initData) {
      // Приложение открыто не в Telegram (например, для разработки в браузере) —
      // просто работаем локально без сохранения на сервере.
      console.warn("Telegram initData отсутствует — синхронизация с сервером отключена");
      setLoaded(true);
      firstLoadDone.current = true;
      return;
    }

    fetch(`${API_URL}/api/state`, {
      headers: { "X-Telegram-Init-Data": initData },
    })
      .then((r) => {
        if (!r.ok) throw new Error("Сервер вернул ошибку " + r.status);
        return r.json();
      })
      .then((data) => {
        if (data.state) {
          setState(data.state);
        }
        firstLoadDone.current = true;
        setLoaded(true);
      })
      .catch((err) => {
        console.error("Не удалось загрузить сохранённые данные:", err);
        setSyncError("Не удалось загрузить сохранённые данные. Работаем локально.");
        firstLoadDone.current = true;
        setLoaded(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Шаг 2: при каждом изменении state — сохранить на сервер (с debounce)
  useEffect(() => {
    if (!firstLoadDone.current) return; // не сохраняем до того как загрузили начальное состояние

    const initData = getInitData();
    if (!initData) return;

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch(`${API_URL}/api/state`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Telegram-Init-Data": initData,
        },
        body: JSON.stringify({ state }),
      }).catch((err) => {
        console.error("Не удалось сохранить данные:", err);
        setSyncError("Не удалось сохранить данные. Проверьте подключение.");
      });
    }, 800); // ждём 800мс после последнего изменения перед отправкой

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return { loaded, syncError };
}
