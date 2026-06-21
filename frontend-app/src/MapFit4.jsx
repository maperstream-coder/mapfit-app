import React, { useState, useEffect, useMemo } from "react";
import {
  Plus, X, Check, Flame, Trophy, Users, Settings,
  Trash2, Bell, ChevronRight, ChevronLeft, Palette,
  User, MoreHorizontal, Lock, MapPin, Footprints,
  Mountain, Gem, ArrowLeft, Compass, Star, Crown, Zap,
  Target, Medal, Sunrise, Moon, ShieldCheck, Backpack,
  ScrollText, Sparkles, Rocket, TrendingUp, CheckCircle2,
  Diamond, Swords, Map as MapIcon, Telescope, Anchor,
  BarChart3, Calendar, Snowflake, Award, Shield
} from "lucide-react";
import { useTelegramReady, useTelegramSync } from "./useTelegramSync";

/* ============================================================
   MAPFIT — трекер привычек как путешествие
   Привычка = маршрут. День = пройденный отрезок пути.
   Светлая палитра: белые карточки, мягкие фиолетовые тени,
   насыщенные акценты — вдохновлено референсом, не копия.
============================================================ */

const ROUTE_ICONS = ["🏔️", "🌊", "🌙", "🌿", "🔥", "⚡", "🧭", "☀️", "🍃", "💧", "🚭", "📵", "📚", "🏃", "🧘", "🥗"];

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];

const RANKS = [
  { level: 1,  name: "Новичок пути",     min: 0 },
  { level: 2,  name: "Странник",          min: 20 },
  { level: 3,  name: "Следопыт",          min: 60 },
  { level: 4,  name: "Покоритель",        min: 150 },
  { level: 5,  name: "Скиталец вершин",   min: 300 },
  { level: 6,  name: "Хранитель пути",    min: 500 },
  { level: 7,  name: "Мастер троп",       min: 750 },
  { level: 8,  name: "Легенда тропы",     min: 1100 },
  { level: 9,  name: "Покоритель горизонта", min: 1600 },
  { level: 10, name: "Дух странствий",    min: 2200 },
];

// Светлая палитра: primary — насыщенный акцент (используется и как фон кнопок,
// и как цвет текста/иконок поверх белых карточек), deep — тёмный край градиента,
// onPrimary — цвет текста ПОВЕРХ primary-фона (всегда белый для контраста).
const THEMES = {
  violet:  { key: "violet",  name: "Сумерки",   price: 0,   primary: "#7C5CE6", deep: "#5436B0", onPrimary: "#FFFFFF", glow: "rgba(124,92,230,0.35)" },
  orchid:  { key: "orchid",  name: "Орхидея",   price: 120, primary: "#C44FE0", deep: "#8E2EA8", onPrimary: "#FFFFFF", glow: "rgba(196,79,224,0.32)" },
  indigo:  { key: "indigo",  name: "Индиго",    price: 180, primary: "#4C5BD4", deep: "#32379E", onPrimary: "#FFFFFF", glow: "rgba(76,91,212,0.32)" },
  magenta: { key: "magenta", name: "Магнолия",  price: 180, primary: "#E0479F", deep: "#A22871", onPrimary: "#FFFFFF", glow: "rgba(224,71,159,0.32)" },
  lilac:   { key: "lilac",   name: "Лаванда",   price: 240, primary: "#9B6CF2", deep: "#6840BE", onPrimary: "#FFFFFF", glow: "rgba(155,108,242,0.32)" },
  ember:   { key: "ember",   name: "Закат",     price: 260, primary: "#F0744A", deep: "#C2451F", onPrimary: "#FFFFFF", glow: "rgba(240,116,74,0.32)" },
  mint:    { key: "mint",    name: "Ледник",    price: 260, primary: "#1FB3A6", deep: "#0E7E76", onPrimary: "#FFFFFF", glow: "rgba(31,179,166,0.32)" },
};

const MARKER_SKINS = {
  flag:    { key: "flag",    name: "Флаг",      price: 0,   char: "⚑" },
  compass: { key: "compass", name: "Компас",    price: 90,  char: "✦" },
  peak:    { key: "peak",    name: "Вершина",   price: 140, char: "▲" },
  spark:   { key: "spark",   name: "Искра",     price: 200, char: "✺" },
  star:    { key: "star",    name: "Полярная",  price: 260, char: "★" },
  bolt:    { key: "bolt",    name: "Молния",    price: 320, char: "⚡" },
};

// Титулы путника — чисто косметическая надпись под именем в профиле
const PROFILE_TITLES = {
  wanderer:  { key: "wanderer",  name: "Путник",            price: 0   },
  steadfast: { key: "steadfast", name: "Непоколебимый",     price: 80  },
  windborn:  { key: "windborn",  name: "Рождённый ветром",  price: 150 },
  ironwill:  { key: "ironwill",  name: "Железная воля",     price: 220 },
  stargazer: { key: "stargazer", name: "Звездочёт троп",    price: 300 },
  legend:    { key: "legend",    name: "Живая легенда",     price: 420 },
};

// Заморозка серии — расходник: спасает streak, если пропущен один день.
// Сгорает автоматически при первом пропущенном дне после покупки.
const STREAK_FREEZE_PRICE = 60;

// Тиры наград — определяют визуальный ранг значка (цвет, металл, сияние).
// Цвета затемнены относительно исходных пастельных, чтобы хорошо читаться на белом.
const TIERS = {
  bronze:   { name: "Бронза",     color: "#C2773A", glow: "rgba(194,119,58,0.35)" },
  silver:   { name: "Серебро",    color: "#6B7290", glow: "rgba(107,114,144,0.30)" },
  gold:     { name: "Золото",     color: "#D9A22C", glow: "rgba(217,162,44,0.35)" },
  platinum: { name: "Платина",    color: "#1F8F84", glow: "rgba(31,143,132,0.35)" },
  mythic:   { name: "Мифический", color: "#A855D9", glow: "rgba(168,85,217,0.35)" },
};

const BADGES = [
  // --- серия пройденных дней подряд ---
  { id: "b_streak3",   name: "Первая искра",     desc: "Серия из 3 дней подряд",          icon: Flame,        tier: "bronze",   target: 3,   type: "streak" },
  { id: "b_streak7",   name: "Неделя огня",       desc: "Серия из 7 дней подряд",          icon: Flame,        tier: "silver",   target: 7,   type: "streak" },
  { id: "b_streak14",  name: "Две недели стали",  desc: "Серия из 14 дней подряд",         icon: ShieldCheck,  tier: "silver",   target: 14,  type: "streak" },
  { id: "b_streak30",  name: "Месяц без срывов",  desc: "Серия из 30 дней подряд",         icon: Crown,        tier: "gold",     target: 30,  type: "streak" },
  { id: "b_streak60",  name: "Железная воля",     desc: "Серия из 60 дней подряд",         icon: Swords,       tier: "platinum", target: 60,  type: "streak" },
  { id: "b_streak100", name: "Несгибаемый",       desc: "Серия из 100 дней подряд",        icon: Diamond,      tier: "mythic",   target: 100, type: "streak" },
  // --- суммарный пройденный путь ---
  { id: "b_first",     name: "Первый шаг",        desc: "Пройди первый отрезок пути",      icon: Footprints,   tier: "bronze",   target: 1,   type: "checkins" },
  { id: "b_10",        name: "Разогрев",          desc: "10 отрезков пройдено",            icon: TrendingUp,   tier: "bronze",   target: 10,  type: "checkins" },
  { id: "b_50",        name: "Ветеран троп",      desc: "50 отрезков пройдено",            icon: Medal,        tier: "silver",   target: 50,  type: "checkins" },
  { id: "b_100",       name: "Сотня дорог",       desc: "100 отрезков пройдено",           icon: Star,         tier: "gold",     target: 100, type: "checkins" },
  { id: "b_250",       name: "Бесконечный путь",  desc: "250 отрезков пройдено",           icon: Rocket,       tier: "platinum", target: 250, type: "checkins" },
  { id: "b_500",       name: "Хозяин маршрутов",  desc: "500 отрезков пройдено",           icon: Trophy,       tier: "mythic",   target: 500, type: "checkins" },
  // --- маршруты ---
  { id: "b_routes3",   name: "Картограф",         desc: "Проложи 3 маршрута",              icon: MapIcon,      tier: "bronze",   target: 3,   type: "routes" },
  { id: "b_routes6",   name: "Исследователь",     desc: "Проложи 6 маршрутов",             icon: Telescope,    tier: "silver",   target: 6,   type: "routes" },
  { id: "b_routes10",  name: "Покоритель карты",  desc: "Проложи 10 маршрутов",            icon: Compass,      tier: "gold",     target: 10,  type: "routes" },
  // --- завершённые цели ---
  { id: "b_goal",      name: "Цель на горизонте", desc: "Заверши маршрут полностью",       icon: Target,       tier: "silver",   target: 1,   type: "goalsReached" },
  { id: "b_goal3",     name: "Трижды у вершины",  desc: "Заверши 3 маршрута полностью",    icon: Mountain,     tier: "gold",     target: 3,   type: "goalsReached" },
  { id: "b_goal6",     name: "Коллекционер вершин", desc: "Заверши 6 маршрутов полностью", icon: Crown,        tier: "platinum", target: 6,   type: "goalsReached" },
  // --- особые условия ---
  { id: "b_early",     name: "Рассветный путник", desc: "Отметься до 8 утра",              icon: Sunrise,      tier: "bronze",   target: 1,   type: "earlyCheckins" },
  { id: "b_night",     name: "Дитя полуночи",     desc: "Отметься после 22:00",            icon: Moon,         tier: "bronze",   target: 1,   type: "nightCheckins" },
  { id: "b_weekend",   name: "Без выходных",      desc: "Пройди маршрут в субботу и воскресенье", icon: Anchor, tier: "silver",   target: 1,   type: "weekendDone" },
  // --- задания и лавка ---
  { id: "b_quests10",  name: "Охотник заданий",   desc: "Выполни 10 ежедневных заданий",   icon: Backpack,     tier: "silver",   target: 10,  type: "questsDone" },
  { id: "b_quests30",  name: "Мастер заданий",    desc: "Выполни 30 ежедневных заданий",   icon: ScrollText,   tier: "gold",     target: 30,  type: "questsDone" },
  { id: "b_collector", name: "Коллекционер",      desc: "Купи 3 предмета в лавке",         icon: Sparkles,     tier: "bronze",   target: 3,   type: "purchases" },
  { id: "b_freeze",    name: "Хладнокровный",      desc: "Спаси серию заморозкой",          icon: Snowflake,    tier: "bronze",   target: 1,   type: "freezesUsed" },
];

// Пул ежедневных заданий — каждый день выбирается несколько случайных
const QUEST_POOL = [
  { id: "q_any1",      label: "Пройди любой отрезок пути",       icon: Footprints,  reward: 15, check: (ctx) => ctx.todayCheckins >= 1 },
  { id: "q_any2",      label: "Пройди 2 отрезка за сегодня",      icon: Zap,         reward: 25, check: (ctx) => ctx.todayCheckins >= 2 },
  { id: "q_all",       label: "Закрой все маршруты на сегодня",   icon: CheckCircle2, reward: 35, check: (ctx) => ctx.allDoneToday },
  { id: "q_streak",    label: "Удержи серию хотя бы 3 дня",       icon: Flame,       reward: 20, check: (ctx) => ctx.maxStreak >= 3 },
  { id: "q_morning",   label: "Отметься до полудня",               icon: Sunrise,     reward: 15, check: (ctx) => ctx.morningCheckin },
  { id: "q_open",      label: "Открой свой профиль путника",       icon: User,        reward: 10, check: (ctx) => ctx.openedProfile },
  { id: "q_journal",   label: "Загляни в журнал пути",             icon: ScrollText,  reward: 10, check: (ctx) => ctx.openedJournal },
];

const XP_PER_CHECKIN = 4;
const COINS_PER_CHECKIN = 6;
const COINS_PER_GOAL = 90;
const COINS_PER_QUEST_SET_BONUS = 30; // бонус за выполнение всех заданий дня
const TIER_COIN_REWARD = { bronze: 25, silver: 45, gold: 75, platinum: 120, mythic: 200 };
const DAILY_COIN_CAP = 80; // дневной потолок заработка кристаллов — защита от фарма

/* ---------- утилиты дат ---------- */

function todayKey(d = new Date()) { return d.toISOString().slice(0, 10); }
function daysAgoKey(n) { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); }
function humanDate(d) { return `${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()}`; }
function weekdayShort(d) { return WEEKDAYS[(d.getDay() + 6) % 7]; }
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function computeStreak(checkinSet, frozenSet) {
  let streak = 0;
  let cursor = new Date();
  const counts = (k) => checkinSet.has(k) || (frozenSet && frozenSet.has(k));
  if (!counts(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (counts(todayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function rankFor(xp) {
  let current = RANKS[0];
  for (const r of RANKS) if (xp >= r.min) current = r;
  const next = RANKS.find(r => r.min > xp);
  return { current, next };
}

// Простой детерминированный псевдослучайный выбор на основе даты,
// чтобы задания дня были одинаковыми при перерендере, но менялись каждый день
function seededPick(seedStr, pool, count) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  const arr = [...pool];
  const picked = [];
  for (let i = 0; i < count && arr.length > 0; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const idx = seed % arr.length;
    picked.push(arr[idx]);
    arr.splice(idx, 1);
  }
  return picked;
}

function getDailyQuests() {
  return seededPick(todayKey(), QUEST_POOL, 3);
}

/* ============================================================
   ШАПКА БРЕНДА
============================================================ */

function BrandHeader() {
  return (
    <div className="flex items-center justify-center pt-6 pb-3 shrink-0 select-none">
      <div className="flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-[9px] flex items-center justify-center text-[14px] font-black"
          style={{ background: "linear-gradient(135deg, #8B7CF6, #5E46D6)", color: "#FFFFFF" }}
        >
          M
        </div>
        <span
          className="text-[19px] font-black tracking-tight"
          style={{
            background: "linear-gradient(90deg, #5E46D6, #8B5CF6)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          MapFit
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   МЕЛКИЕ UI-БЛОКИ
============================================================ */

function TabBar({ active, onChange, theme }) {
  const tabs = [
    { id: "trail",   label: "Маршруты",   Icon: Compass },
    { id: "stats",   label: "Статистика", Icon: BarChart3 },
    { id: "journal", label: "Журнал",     Icon: Footprints },
    { id: "you",     label: "Профиль",    Icon: User },
  ];
  return (
    <div className="absolute bottom-4 left-3 right-3 flex justify-center z-30 shrink-0">
      <div className="flex items-stretch w-full max-w-full gap-0.5 bg-white/95 backdrop-blur-xl border border-[#7C5CE6]/12 rounded-full p-1.5 shadow-[0_10px_30px_rgba(124,92,230,0.18)]">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="flex-1 min-w-0 flex items-center justify-center gap-1 rounded-full px-1.5 py-2.5 transition-all duration-300"
              style={{ background: isActive ? theme.primary : "transparent", color: isActive ? theme.onPrimary : "#9D98B8" }}
            >
              <Icon size={15} strokeWidth={2.4} className="shrink-0" />
              <span className="text-[10.5px] font-bold whitespace-nowrap truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CoinPill({ coins, onClick }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 bg-[#F1ECFF] border border-[#7C5CE6]/15 rounded-full px-3.5 py-2 active:scale-95 transition-transform">
      <Gem size={13} className="text-[#E3A23B]" strokeWidth={2.5} />
      <span className="text-[13px] font-bold text-[#332C52]">{coins}</span>
    </button>
  );
}

function Toast({ msg, theme }) {
  if (!msg) return null;
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[70] animate-[toastIn_0.25s_ease]">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-full shadow-xl whitespace-nowrap" style={{ background: theme.primary, color: theme.onPrimary, boxShadow: `0 8px 24px ${theme.glow}` }}>
        <span className="text-[13px] font-bold">{msg}</span>
      </div>
    </div>
  );
}

/* ============================================================
   ПЕРЕИСПОЛЬЗУЕМЫЕ ГРАФИКИ
============================================================ */

function RingStat({ percent, size = 88, stroke = 9, color, track = "#EFEAFB", children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, percent || 0));
  const dash = (c * clamped) / 100;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

function WeekBars({ data, color, track = "#EFEAFB", height = 96 }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="flex items-end justify-between gap-2" style={{ height }}>
      {data.map((d, i) => {
        const innerH = height - 20;
        const h = d.value > 0 ? Math.max(7, Math.round((d.value / max) * innerH)) : 0;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
            <div className="w-full rounded-full flex items-end justify-center overflow-hidden" style={{ height: innerH, background: track }}>
              <div className="w-full rounded-full transition-all duration-500" style={{ height: h, background: d.isToday ? color : `${color}9A` }} />
            </div>
            <span className="text-[10px] font-bold" style={{ color: d.isToday ? color : "#ACA8C9" }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   КОНФЕТТИ — короткая вспышка при завершении цели маршрута
============================================================ */

function ConfettiBurst({ active, theme }) {
  const pieces = useMemo(() => {
    if (!active) return [];
    const colors = [theme.primary, theme.deep, "#FFD37A", "#FFFFFF"];
    return Array.from({ length: 26 }, (_, i) => ({
      id: i,
      left: 4 + Math.random() * 92,
      delay: Math.random() * 0.25,
      duration: 1.1 + Math.random() * 0.6,
      rotate: Math.random() * 360,
      size: 6 + Math.random() * 6,
      color: colors[i % colors.length],
      drift: (Math.random() - 0.5) * 90,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!active) return null;
  return (
    <div className="absolute inset-0 z-[95] pointer-events-none overflow-hidden">
      {pieces.map(p => (
        <span
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.4,
            background: p.color,
            animation: `confettiFall ${p.duration}s ease-in ${p.delay}s forwards`,
            // @ts-ignore custom property used by keyframes for horizontal drift
            "--drift": `${p.drift}px`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   МОДАЛКА РАЗБЛОКИРОВКИ ЗНАЧКА
============================================================ */

function BadgeUnlockModal({ badge, theme, coinsAwarded, onClose }) {
  if (!badge) return null;
  const tier = TIERS[badge.tier] || TIERS.bronze;
  const Icon = badge.icon;
  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-[#1E1A33]/60 backdrop-blur-sm px-8" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-[320px] rounded-[28px] p-7 flex flex-col items-center text-center animate-[popIn_0.35s_cubic-bezier(0.34,1.56,0.64,1)]"
        style={{
          background: `linear-gradient(165deg, ${tier.color}1F, #FFFFFF 65%)`,
          border: `1.5px solid ${tier.color}55`,
          boxShadow: `0 20px 60px ${tier.glow}`,
        }}
      >
        <p className="text-[12px] font-bold uppercase tracking-[0.2em] mb-1" style={{ color: tier.color }}>
          {tier.name} · новая награда
        </p>
        <div
          className="relative w-24 h-24 rounded-full flex items-center justify-center mb-5 mt-3 animate-[badgePulse_1.6s_ease-in-out_infinite]"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${tier.color}33, #FFFFFF 75%)`,
            border: `2px solid ${tier.color}`,
            boxShadow: `0 0 36px ${tier.glow}`,
          }}
        >
          <Icon size={38} color={tier.color} strokeWidth={2.1} />
        </div>
        <h3 className="text-[22px] font-black text-[#1E1A33] mb-1.5">{badge.name}</h3>
        <p className="text-[14px] text-[#6B6588] leading-relaxed mb-5">{badge.desc}</p>
        <div className="flex items-center gap-1.5 bg-[#F1ECFF] rounded-full px-4 py-2 mb-6">
          <Gem size={14} className="text-[#E3A23B]" />
          <span className="text-[14px] font-bold text-[#1E1A33]">+{coinsAwarded} кристаллов</span>
        </div>
        <button
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl font-bold text-[15px]"
          style={{ background: theme.primary, color: theme.onPrimary, boxShadow: `0 8px 24px ${theme.glow}` }}
        >
          Отлично!
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   ТРОПА — визуализация прогресса на карточке
============================================================ */

function TrailStrip({ checkins, theme, days = 14 }) {
  const points = Array.from({ length: days }, (_, i) => {
    const n = days - 1 - i;
    const key = daysAgoKey(n);
    return { key, done: !!checkins[key], isToday: n === 0 };
  });
  const w = 280, h = 36;
  const stepX = w / (days - 1);
  const amp = 7;
  const coords = points.map((p, i) => ({ x: i * stepX, y: h / 2 + Math.sin(i * 0.9) * amp, ...p }));
  const pathD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  let lastDoneIdx = -1;
  coords.forEach((c, i) => { if (c.done) lastDoneIdx = i; });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-9" preserveAspectRatio="none">
      <path d={pathD} fill="none" stroke="#EDE7FA" strokeWidth="2.5" strokeLinecap="round" />
      {lastDoneIdx >= 0 && (
        <path d={coords.slice(0, lastDoneIdx + 1).map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ")}
          fill="none" stroke={theme.primary} strokeWidth="2.5" strokeLinecap="round" />
      )}
      {coords.map((c, i) => (
        <circle key={c.key + i} cx={c.x} cy={c.y} r={c.isToday ? 5 : 3.4}
          fill={c.done ? theme.primary : "#DCD4F2"}
          stroke={c.isToday ? theme.primary : "transparent"} strokeWidth={c.isToday ? 1.5 : 0} strokeOpacity={0.5} />
      ))}
    </svg>
  );
}

/* ============================================================
   ЭКРАН: МАРШРУТЫ (главная)
============================================================ */

function RouteCard({ route, theme, onOpen, onToggleToday }) {
  const checkinSet = useMemo(() => new Set(Object.keys(route.checkins).filter(k => route.checkins[k])), [route.checkins]);
  const frozenSet = useMemo(() => new Set(Object.keys(route.frozen || {})), [route.frozen]);
  const streak = computeStreak(checkinSet, frozenSet);
  const total = checkinSet.size;
  const doneToday = !!route.checkins[todayKey()];
  const progressPct = route.goalDays ? Math.min(100, Math.round((total / route.goalDays) * 100)) : null;
  const isGoalReached = !!route.goalDays && total >= route.goalDays;

  return (
    <div
      onClick={() => onOpen(route.id)}
      className="relative rounded-[26px] p-5 cursor-pointer active:scale-[0.98] transition-all duration-300 bg-white"
      style={{
        border: isGoalReached ? `1.5px solid ${theme.primary}66` : "1px solid rgba(124,92,230,0.10)",
        boxShadow: isGoalReached ? `0 14px 34px ${theme.glow}` : "0 6px 24px rgba(124,92,230,0.08)",
        // приподнимаем завершённую карточку над соседями, чтобы её свечение
        // и значок-лента не перекрывались следующими элементами списка
        zIndex: isGoalReached ? 1 : 0,
        isolation: "isolate",
      }}
    >
      {isGoalReached && (
        <div
          className="flex items-center gap-1.5 -mx-5 -mt-5 mb-4 px-5 py-2 rounded-t-[26px]"
          style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.deep})` }}
        >
          <Crown size={13} color={theme.onPrimary} strokeWidth={2.6} />
          <span className="text-[11px] font-black tracking-wide" style={{ color: theme.onPrimary }}>ЦЕЛЬ ДОСТИГНУТА</span>
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0" style={{ background: `${theme.primary}17` }}>
            {route.icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-[#1E1A33] leading-tight truncate">{route.title}</h3>
            <p className="text-[13px] font-medium text-[#8985A6]">{route.cadence}</p>
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleToday(route.id); }}
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 active:scale-90"
          style={{ background: doneToday ? theme.primary : `${theme.primary}14`, boxShadow: doneToday ? `0 6px 16px ${theme.glow}` : "none" }}
        >
          <Check size={18} strokeWidth={3} color={doneToday ? theme.onPrimary : theme.primary} />
        </button>
      </div>

      <TrailStrip checkins={route.checkins} theme={theme} />

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-3 text-[12px] font-bold text-[#8985A6]">
          <span className="flex items-center gap-1">
            <Flame size={13} style={{ color: theme.primary }} fill={streak > 0 ? theme.primary : "none"} />
            {streak} дн.
          </span>
          {progressPct !== null && (
            <span style={{ color: isGoalReached ? theme.primary : "#8985A6" }}>{isGoalReached ? "цель пройдена" : `${progressPct}% цели`}</span>
          )}
        </div>
        <span className="text-[12px] font-bold" style={{ color: theme.primary }}>{total} всего</span>
      </div>
    </div>
  );
}

function TrailScreen({ routes, theme, rankInfo, onOpenRoute, onToggleToday, onAddRoute, onOpenShop, coins, dailyQuests, completedQuestIds, questBonusClaimed, earnedToday, dailyCap }) {
  const active = routes.filter(r => !r.archived);
  const { current, next } = rankInfo;
  const xpIntoLevel = rankInfo.xp - current.min;
  const xpForNext = next ? next.min - current.min : null;
  const levelPct = next ? Math.min(100, Math.round((xpIntoLevel / xpForNext) * 100)) : 100;
  const capPct = Math.min(100, Math.round((earnedToday / dailyCap) * 100));

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-[28px] font-black text-[#1E1A33] tracking-tight">Маршруты</h1>
        <div className="flex items-center gap-2">
          <CoinPill coins={coins} onClick={onOpenShop} />
          <button onClick={onAddRoute} className="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-transform" style={{ background: theme.primary, boxShadow: `0 8px 20px ${theme.glow}` }}>
            <Plus size={20} color={theme.onPrimary} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="rounded-[24px] p-5 mb-6 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.deep})`, boxShadow: `0 14px 32px ${theme.glow}` }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-white/75">Уровень {current.level}</p>
            <p className="text-[18px] font-black text-white">{current.name}</p>
          </div>
          <Mountain size={26} className="text-white/85" />
        </div>
        {next ? (
          <>
            <div className="h-2 bg-white/25 rounded-full overflow-hidden mb-1.5">
              <div className="h-full rounded-full transition-all duration-500 bg-white" style={{ width: `${levelPct}%` }} />
            </div>
            <p className="text-[12px] font-semibold text-white/85">{xpIntoLevel} / {xpForNext} опыта до «{next.name}»</p>
          </>
        ) : (
          <p className="text-[12px] font-semibold text-white/85">Максимальный уровень достигнут</p>
        )}
        <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-white/20">
          <Gem size={12} className="text-[#FFD37A] shrink-0" />
          <div className="flex-1 h-1.5 bg-white/25 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${capPct}%`, background: "#FFD37A" }} />
          </div>
          <span className="text-[11px] font-bold text-white/85 shrink-0">{earnedToday}/{dailyCap} за день</span>
        </div>
      </div>

      {dailyQuests && (
        <QuestsCard quests={dailyQuests} completedIds={completedQuestIds} theme={theme} allClaimed={questBonusClaimed} />
      )}

      {active.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center px-6">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4" style={{ background: `${theme.primary}17` }}>
            <Compass size={28} style={{ color: theme.primary }} />
          </div>
          <p className="text-[#1E1A33] font-bold text-[17px] mb-1.5">Маршрутов пока нет</p>
          <p className="text-[#8985A6] text-[14px] leading-relaxed mb-5">Заложи первый маршрут — привычку, которую хочешь выработать или от которой хочешь отказаться</p>
          <button onClick={onAddRoute} className="px-6 py-3 rounded-full font-bold text-[14px]" style={{ background: theme.primary, color: theme.onPrimary, boxShadow: `0 8px 20px ${theme.glow}` }}>
            Проложить маршрут
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pt-1.5">
          {active.map(r => <RouteCard key={r.id} route={r} theme={theme} onOpen={onOpenRoute} onToggleToday={onToggleToday} />)}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ЭКРАН: СТАТИСТИКА
============================================================ */

function StatisticsScreen({ routes, theme, progress, unlockedCount, totalBadges }) {
  const active = useMemo(() => routes.filter(r => !r.archived), [routes]);

  const weekData = useMemo(() => {
    const days = [];
    for (let n = 6; n >= 0; n--) {
      const key = daysAgoKey(n);
      const d = new Date();
      d.setDate(d.getDate() - n);
      const value = active.reduce((sum, r) => sum + (r.checkins[key] ? 1 : 0), 0);
      days.push({ label: weekdayShort(d), value, isToday: n === 0 });
    }
    return days;
  }, [active]);

  const weekTotal = weekData.reduce((s, d) => s + d.value, 0);
  const weekPossible = active.length * 7;
  const weekPct = weekPossible > 0 ? Math.min(100, Math.round((weekTotal / weekPossible) * 100)) : 0;

  const quickStats = [
    { icon: Flame,      color: "#F0744A", value: progress.streak,             label: "лучшая серия, дн." },
    { icon: Footprints, color: "#4C8DFF", value: progress.checkins,           label: "отрезков пройдено" },
    { icon: Target,     color: "#1FB3A6", value: progress.goalsReached,       label: "целей достигнуто" },
    { icon: Trophy,     color: "#D9A22C", value: `${unlockedCount}/${totalBadges}`, label: "наград открыто" },
  ];

  function routeWeekPct(route) {
    let done = 0;
    for (let n = 0; n < 7; n++) { if (route.checkins[daysAgoKey(n)]) done++; }
    return Math.round((done / 7) * 100);
  }

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-[28px] font-black text-[#1E1A33] tracking-tight">Статистика</h1>
        <div className="flex items-center gap-1.5 bg-[#F1ECFF] rounded-full px-3.5 py-2">
          <Calendar size={13} style={{ color: theme.primary }} />
          <span className="text-[12px] font-bold text-[#332C52]">7 дней</span>
        </div>
      </div>

      <div
        className="rounded-[24px] p-5 mb-5 flex items-center justify-between bg-white"
        style={{ border: `1px solid ${theme.primary}2E`, boxShadow: "0 8px 24px rgba(124,92,230,0.08)" }}
      >
        <div className="min-w-0 pr-3">
          <p className="text-[11px] font-bold uppercase tracking-wide mb-1.5" style={{ color: theme.primary }}>Прогресс недели</p>
          <p className="text-[26px] font-black text-[#1E1A33] mb-1 leading-none">{weekPct}%</p>
          <p className="text-[12.5px] font-semibold text-[#8985A6] leading-snug">маршрутов пройдено за 7 дней</p>
        </div>
        <RingStat percent={weekPct} size={84} stroke={9} color={theme.primary} track="#EFEAFB">
          <span className="text-[16px] font-black" style={{ color: theme.primary }}>{weekPct}%</span>
        </RingStat>
      </div>

      <div className="rounded-[24px] p-5 mb-5 bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 20px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15px] font-black text-[#1E1A33]">Выполнено за неделю</h3>
          <span className="text-[12px] font-bold" style={{ color: theme.primary }}>{weekTotal} отметок</span>
        </div>
        <WeekBars data={weekData} color={theme.primary} />
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#F1ECFF]">
          <span className="w-2 h-2 rounded-full" style={{ background: theme.primary }} />
          <span className="text-[12px] font-semibold text-[#8985A6]">{active.length} активных маршрутов на неделе</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        {quickStats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="rounded-2xl p-4 bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: `${s.color}1C` }}>
                <Icon size={16} color={s.color} strokeWidth={2.3} />
              </div>
              <p className="text-[20px] font-black text-[#1E1A33] leading-none mb-1">{s.value}</p>
              <p className="text-[11.5px] font-semibold text-[#8985A6] leading-tight">{s.label}</p>
            </div>
          );
        })}
      </div>

      <h3 className="text-[15px] font-black text-[#1E1A33] mb-3">По маршрутам</h3>
      {active.length === 0 ? (
        <div className="rounded-2xl p-6 bg-white text-center" style={{ border: "1px solid rgba(124,92,230,0.10)" }}>
          <p className="text-[13px] font-semibold text-[#8985A6]">Заложи маршрут, чтобы увидеть статистику по нему</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {active.map(r => {
            const pct = routeWeekPct(r);
            return (
              <div key={r.id} className="rounded-2xl p-4 bg-white flex items-center gap-3" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 16px rgba(124,92,230,0.05)" }}>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0" style={{ background: `${theme.primary}14` }}>{r.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-[#1E1A33] truncate">{r.title}</p>
                  <p className="text-[12px] font-semibold text-[#8985A6]">{r.cadence}</p>
                </div>
                <RingStat percent={pct} size={46} stroke={5} color={theme.primary} track="#EFEAFB">
                  <span className="text-[11px] font-black" style={{ color: theme.primary }}>{pct}%</span>
                </RingStat>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ЭКРАН: ДЕТАЛИ МАРШРУТА
============================================================ */

function RouteDetailScreen({ route, theme, onBack, onToggleToday, onArchive, onDelete, onExtendGoal, streakFreezes, onUseFreeze }) {
  const [viewMonth, setViewMonth] = useState(() => new Date());
  const [menuOpen, setMenuOpen] = useState(false);
  const checkinSet = useMemo(() => new Set(Object.keys(route.checkins).filter(k => route.checkins[k])), [route.checkins]);
  const frozenSet = useMemo(() => new Set(Object.keys(route.frozen || {})), [route.frozen]);
  const streak = computeStreak(checkinSet, frozenSet);
  const total = checkinSet.size;
  const doneToday = !!route.checkins[todayKey()];
  const progressPct = route.goalDays ? Math.min(100, Math.round((total / route.goalDays) * 100)) : 0;

  // если вчера пропущен (и не отмечен сегодня позже него), предложить заморозку,
  // чтобы спасти серию — но только один свежий пропуск, не вереницу дней
  const yesterdayKey = daysAgoKey(1);
  const canFreezeYesterday = !checkinSet.has(yesterdayKey) && !frozenSet.has(yesterdayKey) && checkinSet.has(daysAgoKey(2)) && streakFreezes > 0;

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const todayD = new Date();
  const isCurrentMonth = todayD.getFullYear() === year && todayD.getMonth() === month;
  function dayKey(d) { return todayKey(new Date(year, month, d)); }
  function changeMonth(delta) { const nd = new Date(viewMonth); nd.setMonth(nd.getMonth() + delta); setViewMonth(nd); }

  return (
    <div className="flex-1 overflow-y-auto pb-32">
      <div className="flex items-center justify-between px-5 pt-1 pb-2 relative">
        <button onClick={onBack} className="w-9 h-9 flex items-center justify-center text-[#1E1A33] -ml-1.5">
          <ArrowLeft size={20} />
        </button>
        <button onClick={() => setMenuOpen(v => !v)} className="w-9 h-9 flex items-center justify-center text-[#6B6588]">
          <MoreHorizontal size={20} />
        </button>
        {menuOpen && (
          <div className="absolute right-5 top-12 z-40 bg-white border border-[#7C5CE6]/15 rounded-2xl overflow-hidden shadow-[0_12px_30px_rgba(124,92,230,0.18)] w-48">
            <button onClick={() => { setMenuOpen(false); onArchive(route.id); }} className="w-full text-left px-4 py-3 text-[14px] font-semibold text-[#1E1A33] flex items-center gap-2 active:bg-[#F6F3FF]">
              <Trash2 size={15} /> Свернуть маршрут
            </button>
            <button onClick={() => { setMenuOpen(false); onDelete(route.id); }} className="w-full text-left px-4 py-3 text-[14px] font-semibold text-[#E0566B] flex items-center gap-2 active:bg-[#FDF1F2] border-t border-[#F1ECFF]">
              <X size={15} /> Удалить навсегда
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center mt-2 px-6">
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl mb-4" style={{ background: `${theme.primary}17` }}>
          {route.icon}
        </div>
        <h2 className="text-[22px] font-black text-[#1E1A33] text-center">{route.title}</h2>
        <p className="text-[14px] font-semibold text-[#8985A6] mt-1">{route.cadence}</p>
      </div>

      {canFreezeYesterday && (
        <div className="px-5 mt-5">
          <div
            className="flex items-center justify-between gap-2.5 rounded-2xl px-4 py-3"
            style={{ background: "#EAF6FB", border: "1px solid #B9E3F1" }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Snowflake size={18} color="#1F8FB3" className="shrink-0" />
              <p className="text-[12.5px] font-bold leading-snug text-[#175E76]">Вчера пропущен день — спасти серию заморозкой?</p>
            </div>
            <button
              onClick={() => onUseFreeze(route.id, yesterdayKey)}
              className="shrink-0 px-3 py-2 rounded-xl text-[12px] font-bold active:scale-95 transition-transform text-white"
              style={{ background: "#1F8FB3" }}
            >
              Заморозить
            </button>
          </div>
        </div>
      )}

      {route.goalDays > 0 && (
        <div className="px-5 mt-5">
          {total >= route.goalDays && (
            <div
              className="flex items-center justify-between gap-2.5 rounded-2xl px-4 py-3 mb-3"
              style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.deep})`, boxShadow: `0 10px 24px ${theme.glow}` }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Crown size={18} color={theme.onPrimary} strokeWidth={2.4} className="shrink-0" />
                <p className="text-[13px] font-bold leading-snug" style={{ color: theme.onPrimary }}>Цель достигнута</p>
              </div>
              <button
                onClick={() => onExtendGoal(route.id)}
                className="shrink-0 px-3 py-2 rounded-xl text-[12px] font-bold active:scale-95 transition-transform"
                style={{ background: "rgba(255,255,255,0.22)", color: theme.onPrimary }}
              >
                Продлить путь
              </button>
            </div>
          )}
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] font-bold text-[#6B6588]">Путь к цели</span>
            <span className="text-[12px] font-bold" style={{ color: theme.primary }}>{total} / {route.goalDays} дн.</span>
          </div>
          <div className="h-2.5 bg-[#EFEAFB] rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%`, background: `linear-gradient(90deg, ${theme.deep}, ${theme.primary})` }} />
          </div>
        </div>
      )}

      <div className="flex gap-3 px-5 mt-5">
        <div className="flex-1 rounded-2xl px-5 py-4 bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
          <div className="flex items-center justify-between">
            <span className="text-[24px] font-black text-[#1E1A33]">{streak}</span>
            <Flame size={18} style={{ color: theme.primary }} fill={streak > 0 ? theme.primary : "none"} />
          </div>
          <p className="text-[12px] font-semibold mt-0.5 flex items-center gap-1" style={{ color: frozenSet.size > 0 ? "#1F8FB3" : "#8985A6" }}>
            Серия подряд {frozenSet.size > 0 && <Snowflake size={11} strokeWidth={2.5} />}
          </p>
        </div>
        <div className="flex-1 rounded-2xl px-5 py-4 bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
          <div className="flex items-center justify-between">
            <span className="text-[24px] font-black text-[#1E1A33]">{total}</span>
            <Footprints size={18} style={{ color: theme.primary }} />
          </div>
          <p className="text-[12px] font-semibold text-[#8985A6] mt-0.5">Пройдено дней</p>
        </div>
      </div>

      <div className="px-5 mt-7">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => changeMonth(-1)} className="w-8 h-8 flex items-center justify-center text-[#8985A6] active:text-[#1E1A33]"><ChevronLeft size={18} /></button>
          <p className="text-[16px] font-black text-[#1E1A33]">{MONTHS[month]} {year}</p>
          <button onClick={() => changeMonth(1)} className="w-8 h-8 flex items-center justify-center text-[#8985A6] active:text-[#1E1A33]"><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-7 gap-y-2 mb-2">
          {WEEKDAYS.map(w => <div key={w} className="text-center text-[11px] font-bold text-[#ACA8C9]">{w}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-y-2">
          {cells.map((d, i) => {
            if (d === null) return <div key={i} />;
            const key = dayKey(d);
            const done = !!route.checkins[key];
            const frozen = !done && !!(route.frozen && route.frozen[key]);
            const isToday = isCurrentMonth && d === todayD.getDate();
            const isFuture = new Date(year, month, d) > todayD;
            return (
              <div key={i} className="flex justify-center">
                <button
                  disabled={isFuture}
                  onClick={() => onToggleToday(route.id, key)}
                  className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[13px] font-bold transition-all active:scale-90"
                  style={{
                    background: done ? theme.primary : frozen ? "#EAF6FB" : `${theme.primary}0F`,
                    color: done ? theme.onPrimary : frozen ? "#1F8FB3" : isFuture ? "#C7C2DE" : "#332C52",
                    boxShadow: frozen ? "inset 0 0 0 1.5px #B9E3F1" : isToday && !done ? `inset 0 0 0 1.5px ${theme.primary}` : "none",
                    opacity: isFuture ? 0.6 : 1,
                  }}
                >
                  {frozen ? <Snowflake size={14} strokeWidth={2.4} /> : d}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-5 mt-8">
        <button
          onClick={() => onToggleToday(route.id)}
          className="w-full py-4 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          style={{ background: doneToday ? `${theme.primary}14` : theme.primary, color: doneToday ? theme.primary : theme.onPrimary, border: doneToday ? `1px solid ${theme.primary}44` : "none", boxShadow: doneToday ? "none" : `0 10px 26px ${theme.glow}` }}
        >
          <Check size={17} strokeWidth={3} />
          {doneToday ? "Сегодня пройдено · нажми, чтобы отменить" : "Отметить сегодняшний отрезок"}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   МОДАЛКА: НОВЫЙ МАРШРУТ
============================================================ */

const CADENCE_PRESETS = ["Каждый день", "По будням", "3 раза в неделю", "По выходным"];

const GOAL_PRESETS = [
  { days: 7,  label: "Неделя",     hint: "быстрый старт" },
  { days: 21, label: "21 день",    hint: "закрепить привычку" },
  { days: 30, label: "Месяц",      hint: "классика" },
  { days: 50, label: "50 дней",    hint: "серьёзный вызов" },
  { days: 90, label: "90 дней",    hint: "полная трансформация" },
  { days: 0,  label: "Без финиша", hint: "бесконечный маршрут" },
];

function NewRouteModal({ onClose, onCreate, theme }) {
  const [icon, setIcon] = useState(ROUTE_ICONS[0]);
  const [title, setTitle] = useState("");
  const [cadence, setCadence] = useState(CADENCE_PRESETS[0]);
  const [goal, setGoal] = useState(30);

  function submit() {
    if (!title.trim()) return;
    onCreate({ id: uid(), icon, title: title.trim(), cadence, createdAt: todayKey(), goalDays: goal, checkins: {}, frozen: {}, archived: false, goalCelebrated: false, halfwayCelebrated: false });
  }

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1E1A33]/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full rounded-t-[32px] flex flex-col bg-white"
        style={{ borderTop: `1px solid ${theme.primary}33`, maxHeight: "92%", boxShadow: "0 -16px 40px rgba(124,92,230,0.18)" }}
      >
        {/* шапка — закреплена, не скроллится */}
        <div className="shrink-0 px-6 pt-4 pb-3">
          <div className="w-10 h-1.5 rounded-full mx-auto mb-4" style={{ background: `${theme.primary}33` }} />
          <div className="flex items-center justify-between">
            <h3 className="text-[19px] font-black text-[#1E1A33]">Новый маршрут</h3>
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition-transform" style={{ background: `${theme.primary}17` }}>
              <X size={16} color={theme.primary} />
            </button>
          </div>
        </div>

        {/* тело — единственная скроллящаяся область */}
        <div className="flex-1 overflow-y-auto px-6 min-h-0">
          <p className="text-[12px] font-bold text-[#8985A6] mb-2 uppercase tracking-wide">Метка маршрута</p>
          <div className="flex flex-wrap gap-2 mb-6">
            {ROUTE_ICONS.map(e => (
              <button
                key={e}
                onClick={() => setIcon(e)}
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg transition-all active:scale-90"
                style={{ background: icon === e ? `${theme.primary}26` : "#F6F3FF", border: icon === e ? `1.5px solid ${theme.primary}` : "1px solid transparent" }}
              >
                {e}
              </button>
            ))}
          </div>

          <p className="text-[12px] font-bold text-[#8985A6] mb-2 uppercase tracking-wide">Название</p>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="например: без сахара, бег по утрам"
            className="w-full rounded-2xl px-4 py-3.5 text-[16px] text-[#1E1A33] placeholder-[#ACA8C9] mb-5 outline-none transition-all"
            style={{ background: "#F6F3FF", border: `1.5px solid ${theme.primary}26`, caretColor: theme.primary }}
            onFocus={e => { e.target.style.border = `1.5px solid ${theme.primary}`; }}
            onBlur={e => { e.target.style.border = `1.5px solid ${theme.primary}26`; }}
          />

          <p className="text-[12px] font-bold text-[#8985A6] mb-2 uppercase tracking-wide">Периодичность</p>
          <div className="flex flex-wrap gap-2 mb-6">
            {CADENCE_PRESETS.map(c => (
              <button
                key={c}
                onClick={() => setCadence(c)}
                className="px-3.5 py-2.5 rounded-xl font-bold text-[12.5px] transition-all active:scale-95"
                style={{ background: cadence === c ? theme.primary : "#F6F3FF", color: cadence === c ? theme.onPrimary : "#332C52" }}
              >
                {c}
              </button>
            ))}
          </div>

          <p className="text-[12px] font-bold text-[#8985A6] mb-2 uppercase tracking-wide">Длина маршрута</p>
          <div className="flex flex-col gap-2 mb-4">
            {GOAL_PRESETS.map(g => {
              const active = goal === g.days;
              return (
                <button
                  key={g.days}
                  onClick={() => setGoal(g.days)}
                  className="w-full flex items-center justify-between rounded-2xl px-4 py-3 transition-all active:scale-[0.98]"
                  style={{ background: active ? `${theme.primary}17` : "#F9F7FF", border: active ? `1.5px solid ${theme.primary}` : "1px solid transparent" }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-black" style={{ background: active ? theme.primary : `${theme.primary}1A`, color: active ? theme.onPrimary : theme.primary }}>
                      {g.days}
                    </div>
                    <div className="text-left">
                      <p className="text-[13.5px] font-bold text-[#1E1A33] leading-tight">{g.label}</p>
                      <p className="text-[11px] font-semibold text-[#9D98B8]">{g.hint}</p>
                    </div>
                  </div>
                  {active && <Check size={16} color={theme.primary} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* подвал — закреплён, всегда виден и кликабелен независимо от скролла/клавиатуры */}
        <div className="shrink-0 px-6 pt-3" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
          <button
            onClick={submit}
            disabled={!title.trim()}
            className="w-full py-4 rounded-2xl font-bold text-[16px] disabled:opacity-40 transition-all active:scale-[0.98]"
            style={{ background: theme.primary, color: theme.onPrimary, boxShadow: title.trim() ? `0 10px 26px ${theme.glow}` : "none" }}
          >
            Проложить маршрут
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ЭКРАН: ЖУРНАЛ
============================================================ */

function JournalScreen({ events, theme }) {
  const grouped = useMemo(() => {
    const map = new Map();
    events.forEach(ev => {
      if (!map.has(ev.dateLabel)) map.set(ev.dateLabel, []);
      map.get(ev.dateLabel).push(ev);
    });
    return Array.from(map.entries());
  }, [events]);

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <h1 className="text-[28px] font-black text-[#1E1A33] tracking-tight mb-6">Журнал пути</h1>

      {grouped.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center px-6">
          <ScrollText size={30} style={{ color: theme.primary }} className="mb-3" />
          <p className="text-[#8985A6] text-[14px] leading-relaxed font-medium">Каждый пройденный отрезок и заработанная награда будут отмечены здесь</p>
        </div>
      ) : (
        grouped.map(([label, evs]) => (
          <div key={label} className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-wide mb-3" style={{ color: theme.primary }}>{label}</p>
            <div className="flex flex-col gap-4">
              {evs.map(ev => {
                const isBadge = ev.kind === "badge";
                const tier = isBadge ? (TIERS[ev.badgeTier] || TIERS.bronze) : null;
                const BadgeIcon = isBadge ? ev.badgeIcon : null;
                return (
                  <div key={ev.id} className="flex items-start gap-3 bg-white rounded-2xl p-3" style={{ border: "1px solid rgba(124,92,230,0.08)", boxShadow: "0 4px 14px rgba(124,92,230,0.05)" }}>
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-base shrink-0"
                      style={{ background: isBadge ? `${tier.color}1F` : `${theme.primary}17`, border: isBadge ? `1px solid ${tier.color}44` : "none" }}
                    >
                      {isBadge ? <BadgeIcon size={17} color={tier.color} strokeWidth={2.2} /> : ev.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[14px] font-bold text-[#1E1A33]">{isBadge ? "Новая награда" : "Отрезок пройден"}</p>
                        <span className="text-[12px] font-semibold text-[#ACA8C9]">{ev.time}</span>
                      </div>
                      <p className="text-[14px] font-semibold" style={{ color: isBadge ? tier.color : theme.primary }}>{ev.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* ============================================================
   ЭКРАН: ПРОФИЛЬ
============================================================ */

function ProfileScreen({ coins, rankInfo, badges, unlockedBadges, theme, onOpenShop, onOpenBadges, onOpenArchive, routes, activeTitle, streakFreezes }) {
  const earned = unlockedBadges.length;
  const { current } = rankInfo;
  const recentBadges = useMemo(() => {
    return badges.filter(b => unlockedBadges.includes(b.id)).slice(-4).reverse();
  }, [badges, unlockedBadges]);

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <div className="flex items-center justify-between mb-7">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: `${theme.primary}1C` }}>
            <Mountain size={22} style={{ color: theme.primary }} />
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-black text-[#1E1A33] leading-tight truncate">{activeTitle ? activeTitle.name : "Путник"}</h1>
            <p className="text-[13px] font-bold" style={{ color: theme.primary }}>{current.name} · уровень {current.level}</p>
          </div>
        </div>
        {streakFreezes > 0 && (
          <div className="shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1.5" style={{ background: "#EAF6FB" }}>
            <Snowflake size={12} color="#1F8FB3" />
            <span className="text-[12px] font-bold" style={{ color: "#1F8FB3" }}>{streakFreezes}</span>
          </div>
        )}
      </div>

      <button onClick={onOpenShop} className="w-full text-left relative rounded-[26px] p-6 mb-5 overflow-hidden active:scale-[0.98] transition-transform"
        style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.deep})`, boxShadow: `0 16px 36px ${theme.glow}` }}>
        <div className="absolute top-4 left-6 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide bg-white/20 text-white">
          ЛАВКА СНАРЯЖЕНИЯ
        </div>
        <div className="flex items-center justify-between mt-7">
          <div>
            <h3 className="text-[18px] font-black text-white mb-2 leading-tight">Обнови облик<br/>за кристаллы</h3>
            <div className="flex flex-col gap-1.5 text-[13px] font-semibold text-white/85">
              <span className="flex items-center gap-1.5"><Palette size={13} /> Цветовые темы</span>
              <span className="flex items-center gap-1.5"><MapPin size={13} /> Метки маршрутов</span>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-white/20 rounded-full px-3 py-1.5">
            <Gem size={13} className="text-[#FFD37A]" />
            <span className="text-[14px] font-bold text-white">{coins}</span>
          </div>
        </div>
      </button>

      <button onClick={onOpenBadges} className="w-full rounded-2xl p-4 mb-3 active:opacity-80 transition-opacity bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3"><Trophy size={19} style={{ color: theme.primary }} /><span className="text-[15px] font-bold text-[#1E1A33]">Награды</span></div>
          <div className="flex items-center gap-2"><span className="text-[13px] font-bold text-[#8985A6]">{earned}/{badges.length}</span><ChevronRight size={17} style={{ color: theme.primary }} /></div>
        </div>
        {recentBadges.length > 0 ? (
          <div className="flex gap-2">
            {recentBadges.map(b => {
              const tier = TIERS[b.tier];
              const Icon = b.icon;
              return (
                <div key={b.id} className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${tier.color}1C`, border: `1px solid ${tier.color}44` }}>
                  <Icon size={17} color={tier.color} strokeWidth={2.2} />
                </div>
              );
            })}
            {earned > 4 && (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-bold" style={{ background: `${theme.primary}14`, color: theme.primary }}>
                +{earned - 4}
              </div>
            )}
          </div>
        ) : (
          <p className="text-[12px] font-semibold text-[#ACA8C9] text-left">Пройди первый отрезок, чтобы получить награду</p>
        )}
      </button>

      <div className="rounded-2xl px-5 py-4 mb-3 flex items-center justify-between bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center gap-3"><Users size={19} style={{ color: theme.primary }} /><span className="text-[15px] font-bold text-[#1E1A33]">Попутчики</span></div>
        <ChevronRight size={17} style={{ color: theme.primary }} />
      </div>

      <div className="rounded-2xl px-5 py-4 mb-3 flex items-center justify-between bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center gap-3"><Bell size={19} style={{ color: theme.primary }} /><span className="text-[15px] font-bold text-[#1E1A33]">Напоминания</span></div>
        <ChevronRight size={17} style={{ color: theme.primary }} />
      </div>

      <button onClick={onOpenArchive} className="w-full rounded-2xl px-5 py-4 mb-3 flex items-center justify-between active:opacity-80 transition-opacity bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center gap-3"><Trash2 size={19} style={{ color: theme.primary }} /><span className="text-[15px] font-bold text-[#1E1A33]">Свёрнутые маршруты</span></div>
        <div className="flex items-center gap-2"><span className="text-[13px] font-bold text-[#8985A6]">{routes.filter(r => r.archived).length}</span><ChevronRight size={17} style={{ color: theme.primary }} /></div>
      </button>

      <div className="rounded-2xl px-5 py-4 flex items-center justify-between bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 18px rgba(124,92,230,0.06)" }}>
        <div className="flex items-center gap-3"><Settings size={19} style={{ color: theme.primary }} /><span className="text-[15px] font-bold text-[#1E1A33]">Настройки</span></div>
        <ChevronRight size={17} style={{ color: theme.primary }} />
      </div>
    </div>
  );
}

/* ============================================================
   ЭКРАН: ЛАВКА
============================================================ */

function ShopScreen({ coins, theme, activeThemeKey, activeMarkerKey, ownedThemes, ownedMarkers, onBuyTheme, onBuyMarker, onSelectTheme, onSelectMarker, activeTitleKey, ownedTitles, onBuyTitle, onSelectTitle, streakFreezes, onBuyFreeze, onBack }) {
  const [tab, setTab] = useState("themes");
  const shopTabs = [
    { id: "themes",  label: "Темы",     Icon: Palette },
    { id: "markers", label: "Метки",    Icon: MapPin },
    { id: "titles",  label: "Титулы",   Icon: Award },
    { id: "gear",    label: "Снаряжение", Icon: Shield },
  ];
  return (
    <div className="flex-1 overflow-y-auto pb-32">
      <div className="flex items-center justify-between px-5 pt-1 pb-4">
        <button onClick={onBack} className="flex items-center gap-1 text-[14px] font-bold text-[#332C52]"><ArrowLeft size={16} /> Назад</button>
        <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-[#F1ECFF]"><Gem size={13} className="text-[#E3A23B]" /><span className="text-[13px] font-bold text-[#1E1A33]">{coins}</span></div>
      </div>

      <div className="px-5 mb-6">
        <h1 className="text-[26px] font-black text-[#1E1A33] mb-1">Лавка снаряжения</h1>
        <p className="text-[13px] font-semibold text-[#8985A6]">Зарабатывай кристаллы, проходя маршруты, и меняй облик приложения</p>
      </div>

      <div className="px-5 flex gap-1.5 mb-6">
        {shopTabs.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)} className="flex-1 min-w-0 py-2.5 rounded-full font-bold text-[11.5px] flex items-center justify-center gap-1 px-1"
            style={{ background: tab === id ? theme.primary : "#F6F3FF", color: tab === id ? theme.onPrimary : "#332C52" }}>
            <Icon size={13} className="shrink-0" /> <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {tab === "themes" && (
        <div className="px-5 grid grid-cols-2 gap-3">
          {Object.values(THEMES).map(t => {
            const owned = ownedThemes.includes(t.key);
            const active = activeThemeKey === t.key;
            return (
              <button key={t.key} onClick={() => owned ? onSelectTheme(t.key) : onBuyTheme(t.key, t.price)} disabled={!owned && coins < t.price}
                className="rounded-2xl p-4 flex flex-col items-start gap-3 active:scale-[0.97] transition-transform disabled:opacity-40 bg-white"
                style={{ border: active ? `2px solid ${t.primary}` : `1px solid ${t.primary}2E`, boxShadow: `0 6px 16px ${t.primary}1A` }}>
                <div className="w-9 h-9 rounded-full" style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.deep})` }} />
                <div className="text-left">
                  <p className="text-[14px] font-bold text-[#1E1A33]">{t.name}</p>
                  {active ? <p className="text-[12px] font-bold mt-0.5" style={{ color: t.primary }}>Активна</p>
                    : owned ? <p className="text-[12px] font-semibold text-[#8985A6] mt-0.5">Выбрать</p>
                    : <p className="text-[12px] font-semibold text-[#8985A6] mt-0.5 flex items-center gap-1"><Gem size={11} className="text-[#E3A23B]" /> {t.price}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === "markers" && (
        <div className="px-5 grid grid-cols-2 gap-3">
          {Object.values(MARKER_SKINS).map(m => {
            const owned = ownedMarkers.includes(m.key);
            const active = activeMarkerKey === m.key;
            return (
              <button key={m.key} onClick={() => owned ? onSelectMarker(m.key) : onBuyMarker(m.key, m.price)} disabled={!owned && coins < m.price}
                className="rounded-2xl p-4 flex flex-col items-start gap-3 active:scale-[0.97] transition-transform disabled:opacity-40 bg-white"
                style={{ border: active ? `2px solid ${theme.primary}` : `1px solid ${theme.primary}26`, boxShadow: "0 6px 16px rgba(124,92,230,0.06)" }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold" style={{ background: `${theme.primary}17`, color: theme.primary }}>{m.char}</div>
                <div className="text-left">
                  <p className="text-[14px] font-bold text-[#1E1A33]">{m.name}</p>
                  {active ? <p className="text-[12px] font-bold mt-0.5" style={{ color: theme.primary }}>Активна</p>
                    : owned ? <p className="text-[12px] font-semibold text-[#8985A6] mt-0.5">Выбрать</p>
                    : <p className="text-[12px] font-semibold text-[#8985A6] mt-0.5 flex items-center gap-1"><Gem size={11} className="text-[#E3A23B]" /> {m.price}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === "titles" && (
        <div className="px-5 flex flex-col gap-3">
          {Object.values(PROFILE_TITLES).map(t => {
            const owned = ownedTitles.includes(t.key);
            const active = activeTitleKey === t.key;
            return (
              <button key={t.key} onClick={() => owned ? onSelectTitle(t.key) : onBuyTitle(t.key, t.price)} disabled={!owned && coins < t.price}
                className="w-full rounded-2xl p-4 flex items-center justify-between active:scale-[0.98] transition-transform disabled:opacity-40 bg-white"
                style={{ border: active ? `2px solid ${theme.primary}` : `1px solid ${theme.primary}26`, boxShadow: "0 6px 16px rgba(124,92,230,0.06)" }}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${theme.primary}17` }}>
                    <Award size={18} style={{ color: theme.primary }} />
                  </div>
                  <p className="text-[14px] font-bold text-[#1E1A33] truncate text-left">{t.name}</p>
                </div>
                <div className="shrink-0 text-right">
                  {active ? <p className="text-[12px] font-bold" style={{ color: theme.primary }}>Активен</p>
                    : owned ? <p className="text-[12px] font-semibold text-[#8985A6]">Выбрать</p>
                    : <p className="text-[12px] font-semibold text-[#8985A6] flex items-center gap-1"><Gem size={11} className="text-[#E3A23B]" /> {t.price}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === "gear" && (
        <div className="px-5">
          <div className="rounded-2xl p-5 mb-3 bg-white" style={{ border: "1px solid #B9E3F1", boxShadow: "0 6px 16px rgba(31,143,179,0.08)" }}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "#EAF6FB" }}>
                  <Snowflake size={20} color="#1F8FB3" />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-[#1E1A33]">Заморозка серии</p>
                  <p className="text-[12px] font-semibold text-[#8985A6]">Спасает streak, если пропустил один день</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold" style={{ color: "#1F8FB3" }}>В запасе: {streakFreezes}</span>
              <button onClick={onBuyFreeze} disabled={coins < STREAK_FREEZE_PRICE}
                className="px-4 py-2.5 rounded-xl font-bold text-[13px] flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-40 text-white"
                style={{ background: "#1F8FB3" }}>
                <Gem size={12} /> {STREAK_FREEZE_PRICE} · купить
              </button>
            </div>
          </div>
          <p className="text-[12px] font-semibold text-[#ACA8C9] px-1">Заморозку можно применить из карточки маршрута, если вчера был пропущен день</p>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ЭКРАН: ЗНАЧКИ
============================================================ */

function BadgesScreen({ badges, unlocked, progress, theme, onBack }) {
  const tierCounts = useMemo(() => {
    const counts = {};
    Object.keys(TIERS).forEach(t => { counts[t] = { total: 0, done: 0 }; });
    badges.forEach(b => {
      counts[b.tier].total += 1;
      if (unlocked.includes(b.id)) counts[b.tier].done += 1;
    });
    return counts;
  }, [badges, unlocked]);

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <div className="flex items-center justify-between mb-5">
        <button onClick={onBack} className="flex items-center gap-1 text-[14px] font-bold text-[#1E1A33]"><ArrowLeft size={16} /> Назад</button>
        <h1 className="text-[17px] font-black text-[#1E1A33]">Награды</h1>
        <div className="w-14" />
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {Object.entries(TIERS).map(([key, t]) => {
          const c = tierCounts[key];
          return (
            <div key={key} className="flex flex-col items-center gap-1.5 rounded-2xl px-3.5 py-3 shrink-0 bg-white" style={{ border: `1px solid ${t.color}40`, boxShadow: "0 4px 14px rgba(124,92,230,0.06)" }}>
              <Medal size={18} color={t.color} />
              <span className="text-[11px] font-bold whitespace-nowrap" style={{ color: t.color }}>{c.done}/{c.total}</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        {badges.map(b => {
          const isUnlocked = unlocked.includes(b.id);
          const current = Math.min(progress[b.type] || 0, b.target);
          const pct = Math.round((current / b.target) * 100);
          const tier = TIERS[b.tier];
          const Icon = b.icon;
          return (
            <div
              key={b.id}
              className="relative rounded-2xl p-4 flex items-center gap-4 overflow-hidden"
              style={{
                background: isUnlocked ? `linear-gradient(120deg, ${tier.color}14, #FFFFFF 75%)` : "#FFFFFF",
                border: isUnlocked ? `1px solid ${tier.color}55` : "1px solid rgba(124,92,230,0.10)",
                boxShadow: "0 6px 16px rgba(124,92,230,0.05)",
              }}
            >
              <div
                className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  background: isUnlocked ? `radial-gradient(circle at 35% 30%, ${tier.color}33, #FFFFFF 70%)` : "#F6F3FF",
                  border: isUnlocked ? `1.5px solid ${tier.color}` : "1px solid transparent",
                }}
              >
                {isUnlocked ? <Icon size={22} color={tier.color} strokeWidth={2.1} /> : <Lock size={17} style={{ color: "#B7B2D4" }} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-bold text-[#1E1A33] truncate">{b.name}</p>
                  {isUnlocked && (
                    <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full shrink-0" style={{ background: `${tier.color}1F`, color: tier.color }}>
                      {tier.name}
                    </span>
                  )}
                </div>
                <p className="text-[12px] font-semibold text-[#8985A6] mb-1.5">{b.desc}</p>
                {!isUnlocked && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "#EFEAFB" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: theme.primary }} />
                    </div>
                    <span className="text-[10px] font-bold text-[#ACA8C9] shrink-0">{current}/{b.target}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   ЭКРАН: АРХИВ
============================================================ */

function ArchiveScreen({ routes, theme, onBack, onRestore, onDeleteForever }) {
  const archived = routes.filter(r => r.archived);
  return (
    <div className="flex-1 overflow-y-auto px-5 pb-32 pt-1">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="flex items-center gap-1 text-[14px] font-bold text-[#332C52]"><ArrowLeft size={16} /> Назад</button>
        <h1 className="text-[17px] font-black text-[#1E1A33]">Свёрнутые маршруты</h1>
        <div className="w-14" />
      </div>
      {archived.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center px-6">
          <Trash2 size={26} style={{ color: theme.primary }} className="mb-3" />
          <p className="text-[#8985A6] text-[14px] font-medium">Здесь пока ничего нет</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {archived.map(r => (
            <div key={r.id} className="rounded-2xl p-4 flex items-center justify-between bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 16px rgba(124,92,230,0.05)" }}>
              <div><p className="text-[14px] font-bold text-[#1E1A33]">{r.title} {r.icon}</p><p className="text-[12px] font-semibold text-[#8985A6]">{r.cadence}</p></div>
              <div className="flex gap-2">
                <button onClick={() => onRestore(r.id)} className="px-3 py-2 rounded-xl text-[12px] font-bold" style={{ background: `${theme.primary}1A`, color: theme.primary }}>Вернуть</button>
                <button onClick={() => onDeleteForever(r.id)} className="px-3 py-2 rounded-xl text-[12px] font-bold text-[#E0566B]" style={{ background: "rgba(224,86,107,0.10)" }}>Удалить</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ЭКРАН ПРИВЕТСТВИЯ / ЗАГРУЗКИ
   Показывается при каждом входе в приложение.
   Единственный полностраничный градиентный экран в приложении —
   яркий акцент в духе референса, на фоне которого всё остальное светлое.
============================================================ */

function SplashScreen({ onDone }) {
  const [stage, setStage] = useState(0); // 0: появление, 1: пульс, 2: уход

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 120);
    const t2 = setTimeout(() => setStage(2), 1900);
    const t3 = setTimeout(() => onDone(), 2350);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="absolute inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-500"
      style={{
        background: "radial-gradient(120% 90% at 50% 18%, #9B7CF6 0%, #6C4FE0 55%, #4C34AE 100%)",
        opacity: stage === 2 ? 0 : 1,
      }}
    >
      {/* фоновое сияние */}
      <div
        className="absolute w-[420px] h-[420px] rounded-full blur-3xl transition-all duration-[1800ms]"
        style={{
          background: "radial-gradient(circle, #FFFFFF 0%, transparent 70%)",
          opacity: stage >= 1 ? 0.22 : 0,
          transform: stage >= 1 ? "scale(1.15)" : "scale(0.6)",
        }}
      />
      {/* мерцающие звёзды-точки пути */}
      {[...Array(18)].map((_, i) => {
        const left = (i * 53.7) % 100;
        const top = (i * 31.3) % 100;
        const delay = (i % 6) * 0.25;
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${left}%`, top: `${top}%`,
              width: i % 3 === 0 ? 4 : 2, height: i % 3 === 0 ? 4 : 2,
              background: "#FFFFFF",
              opacity: stage >= 1 ? 0.65 : 0,
              transition: `opacity 0.6s ease ${delay}s`,
              boxShadow: "0 0 6px rgba(255,255,255,0.8)",
            }}
          />
        );
      })}

      <div
        className="relative flex flex-col items-center transition-all duration-700"
        style={{
          opacity: stage >= 1 ? 1 : 0,
          transform: stage >= 1 ? "translateY(0) scale(1)" : "translateY(14px) scale(0.94)",
        }}
      >
        {/* компас-эмблема */}
        <div className="relative w-24 h-24 mb-7 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: "1.5px solid rgba(255,255,255,0.35)",
              animation: stage >= 1 ? "splashSpin 7s linear infinite" : "none",
            }}
          />
          <div
            className="absolute inset-[10px] rounded-full"
            style={{
              border: "1px dashed rgba(255,255,255,0.3)",
              animation: stage >= 1 ? "splashSpin 11s linear infinite reverse" : "none",
            }}
          />
          <div
            className="w-16 h-16 rounded-[22px] flex items-center justify-center shadow-2xl bg-white"
            style={{
              boxShadow: "0 14px 40px rgba(76,52,174,0.45)",
              animation: stage >= 1 ? "splashPulse 2.4s ease-in-out infinite" : "none",
            }}
          >
            <Compass size={30} color="#6C4FE0" strokeWidth={2.3} />
          </div>
        </div>

        <h1
          className="text-[23px] font-black text-center tracking-tight leading-snug px-10 mb-2 text-white"
          style={{ textShadow: "0 2px 24px rgba(0,0,0,0.15)" }}
        >
          Стань лучшей<br />версией себя
        </h1>

        <div className="flex items-center gap-2 mt-1">
          <span className="h-px w-6" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7))" }} />
          <span className="text-[15px] font-black tracking-[0.18em] uppercase text-white/90">
            MapFit
          </span>
          <span className="h-px w-6" style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.7), transparent)" }} />
        </div>
      </div>

      {/* индикатор загрузки */}
      <div className="absolute bottom-16 flex items-center gap-1.5">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-white"
            style={{
              animation: stage >= 1 ? `splashDot 1.2s ease-in-out ${i * 0.18}s infinite` : "none",
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes splashSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes splashPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.07); } }
        @keyframes splashDot { 0%, 100% { opacity: 0.3; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }
      `}</style>
    </div>
  );
}

/* ============================================================
   КАРТОЧКА ЕЖЕДНЕВНЫХ ЗАДАНИЙ
============================================================ */

function QuestsCard({ quests, completedIds, theme, allClaimed }) {
  const doneCount = quests.filter(q => completedIds.includes(q.id)).length;
  return (
    <div className="rounded-[22px] p-5 mb-6 bg-white" style={{ border: "1px solid rgba(124,92,230,0.10)", boxShadow: "0 6px 20px rgba(124,92,230,0.06)" }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Backpack size={16} style={{ color: theme.primary }} />
          <h3 className="text-[15px] font-black text-[#1E1A33]">Задания дня</h3>
        </div>
        <span className="text-[12px] font-bold" style={{ color: theme.primary }}>{doneCount}/{quests.length}</span>
      </div>
      <div className="flex flex-col gap-3">
        {quests.map(q => {
          const done = completedIds.includes(q.id);
          const QIcon = q.icon;
          return (
            <div key={q.id} className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300"
                style={{ background: done ? theme.primary : `${theme.primary}14`, boxShadow: done ? `0 6px 14px ${theme.glow}` : "none" }}
              >
                {done ? <Check size={16} strokeWidth={3} color={theme.onPrimary} /> : <QIcon size={15} color={theme.primary} strokeWidth={2.2} />}
              </div>
              <p className="flex-1 text-[13px] font-semibold leading-snug" style={{ color: done ? "#ACA8C9" : "#332C52", textDecoration: done ? "line-through" : "none" }}>
                {q.label}
              </p>
              <span className="flex items-center gap-1 text-[12px] font-bold shrink-0" style={{ color: done ? "#C7C2DE" : "#E3A23B" }}>
                <Gem size={11} /> {q.reward}
              </span>
            </div>
          );
        })}
      </div>
      {allClaimed && (
        <div className="mt-4 pt-3 border-t border-[#F1ECFF] flex items-center gap-2">
          <Sparkles size={14} style={{ color: theme.primary }} />
          <p className="text-[12px] font-bold" style={{ color: theme.primary }}>Все задания дня выполнены — бонус начислен</p>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ГЛАВНОЕ ПРИЛОЖЕНИЕ
============================================================ */

export default function App() {
  // Надёжное измерение реальной высоты вьюпорта.
  // 100dvh/100vh иногда дают неверное значение в некоторых мобильных WebView
  // при переключении вкладок (адресная строка/safe area пересчитываются с опозданием),
  // из-за чего контент визуально "сжимался" до половины экрана. Меряем сами и фиксируем.
  const [viewportH, setViewportH] = useState(() => (typeof window !== "undefined" ? window.innerHeight : 800));
  useEffect(() => {
    function updateHeight() {
      const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      setViewportH(h);
    }
    updateHeight();
    window.addEventListener("resize", updateHeight);
    window.addEventListener("orientationchange", updateHeight);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", updateHeight);
    return () => {
      window.removeEventListener("resize", updateHeight);
      window.removeEventListener("orientationchange", updateHeight);
      if (window.visualViewport) window.visualViewport.removeEventListener("resize", updateHeight);
    };
  }, []);

  const [routes, setRoutes] = useState([]); // пользователь добавляет сам, стартового набора нет
  const [tab, setTab] = useState("trail");
  const [view, setView] = useState("list");
  const [activeRouteId, setActiveRouteId] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [coins, setCoins] = useState(30);
  const [toast, setToast] = useState(null);
  const [badgePopup, setBadgePopup] = useState(null); // { badge, coinsAwarded }
  const [showSplash, setShowSplash] = useState(true);
  const [confettiActive, setConfettiActive] = useState(false);

  const [activeThemeKey, setActiveThemeKey] = useState("violet");
  const [ownedThemes, setOwnedThemes] = useState(["violet"]);
  const [activeMarkerKey, setActiveMarkerKey] = useState("flag");
  const [ownedMarkers, setOwnedMarkers] = useState(["flag"]);
  const [activeTitleKey, setActiveTitleKey] = useState("wanderer");
  const [ownedTitles, setOwnedTitles] = useState(["wanderer"]);
  const [streakFreezes, setStreakFreezes] = useState(0);
  const [freezesUsed, setFreezesUsed] = useState(0);

  const [unlockedBadges, setUnlockedBadges] = useState([]);
  const [events, setEvents] = useState([]);
  const badgeQueueRef = React.useRef([]);

  // доп. счётчики для специальных значков
  const [earlyCheckins, setEarlyCheckins] = useState(0);
  const [nightCheckins, setNightCheckins] = useState(0);
  const [weekendDays, setWeekendDays] = useState([]); // ключи дней с отметкой в выходные
  const [purchaseCount, setPurchaseCount] = useState(0);
  const [openedProfile, setOpenedProfile] = useState(false);
  const [openedJournal, setOpenedJournal] = useState(false);

  // ежедневные задания: какие выполнены в текущем дне
  const [questDay, setQuestDay] = useState(todayKey());
  const [completedQuestIds, setCompletedQuestIds] = useState([]);
  const [questsDoneTotal, setQuestsDoneTotal] = useState(0);
  const [questBonusClaimed, setQuestBonusClaimed] = useState(false);
  const dailyQuests = useMemo(() => getDailyQuests(), [questDay]);

  // защита от фарма кристаллов: сколько уже заработано сегодня и потолок на день
  const [earnedTodayKey, setEarnedTodayKey] = useState(todayKey());
  const [earnedToday, setEarnedToday] = useState(0);

  /* ----------------------------------------------------------
     СИНХРОНИЗАЦИЯ С TELEGRAM И СЕРВЕРОМ

     Всё, что нужно сохранять между сессиями, собирается в один
     объект persistedState. Хук useTelegramSync сам решает когда
     загрузить (при старте) и когда сохранить (при изменениях)
     это состояние через бэкенд.

     ВАЖНО: namespace-поля вроде showSplash, toast, view, badgePopup,
     confettiActive — не сохраняем, это временный UI-стейт сессии,
     не данные пользователя.
  ---------------------------------------------------------- */
  useTelegramReady();

  const persistedState = useMemo(() => ({
    routes, coins,
    activeThemeKey, ownedThemes,
    activeMarkerKey, ownedMarkers,
    activeTitleKey, ownedTitles,
    streakFreezes, freezesUsed,
    unlockedBadges, events,
    earlyCheckins, nightCheckins, weekendDays,
    purchaseCount,
    questDay, completedQuestIds, questsDoneTotal, questBonusClaimed,
    earnedTodayKey, earnedToday,
  }), [
    routes, coins,
    activeThemeKey, ownedThemes,
    activeMarkerKey, ownedMarkers,
    activeTitleKey, ownedTitles,
    streakFreezes, freezesUsed,
    unlockedBadges, events,
    earlyCheckins, nightCheckins, weekendDays,
    purchaseCount,
    questDay, completedQuestIds, questsDoneTotal, questBonusClaimed,
    earnedTodayKey, earnedToday,
  ]);

  function applyPersistedState(saved) {
    if (!saved) return;
    if (saved.routes) setRoutes(saved.routes);
    if (typeof saved.coins === "number") setCoins(saved.coins);
    if (saved.activeThemeKey) setActiveThemeKey(saved.activeThemeKey);
    if (saved.ownedThemes) setOwnedThemes(saved.ownedThemes);
    if (saved.activeMarkerKey) setActiveMarkerKey(saved.activeMarkerKey);
    if (saved.ownedMarkers) setOwnedMarkers(saved.ownedMarkers);
    if (saved.activeTitleKey) setActiveTitleKey(saved.activeTitleKey);
    if (saved.ownedTitles) setOwnedTitles(saved.ownedTitles);
    if (typeof saved.streakFreezes === "number") setStreakFreezes(saved.streakFreezes);
    if (typeof saved.freezesUsed === "number") setFreezesUsed(saved.freezesUsed);
    if (saved.unlockedBadges) setUnlockedBadges(saved.unlockedBadges);
    if (saved.events) setEvents(saved.events);
    if (typeof saved.earlyCheckins === "number") setEarlyCheckins(saved.earlyCheckins);
    if (typeof saved.nightCheckins === "number") setNightCheckins(saved.nightCheckins);
    if (saved.weekendDays) setWeekendDays(saved.weekendDays);
    if (typeof saved.purchaseCount === "number") setPurchaseCount(saved.purchaseCount);
    // Задания дня применяем только если сохранённый день совпадает с сегодняшним —
    // иначе пусть пересчитаются заново для нового дня (обычная логика ниже это сделает).
    if (saved.questDay === todayKey()) {
      setQuestDay(saved.questDay);
      if (saved.completedQuestIds) setCompletedQuestIds(saved.completedQuestIds);
      setQuestBonusClaimed(!!saved.questBonusClaimed);
    }
    if (typeof saved.questsDoneTotal === "number") setQuestsDoneTotal(saved.questsDoneTotal);
    if (saved.earnedTodayKey === todayKey()) {
      setEarnedTodayKey(saved.earnedTodayKey);
      if (typeof saved.earnedToday === "number") setEarnedToday(saved.earnedToday);
    }
  }

  const { loaded: syncLoaded, syncError } = useTelegramSync(persistedState, applyPersistedState);

  const theme = THEMES[activeThemeKey];

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(null), 1800); }
  function nowLabel() { return new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }); }
  function todayLabel() { const d = new Date(); return `${weekdayShort(d)}, ${humanDate(d)}`; }

  // сброс заданий дня при смене календарной даты
  useEffect(() => {
    const interval = setInterval(() => {
      const tk = todayKey();
      if (tk !== questDay) {
        setQuestDay(tk);
        setCompletedQuestIds([]);
        setQuestBonusClaimed(false);
      }
      if (tk !== earnedTodayKey) {
        setEarnedTodayKey(tk);
        setEarnedToday(0);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [questDay, earnedTodayKey]);

  // единая точка начисления кристаллов с дневным потолком —
  // не даёт фармить кристаллы созданием множества маршрутов
  // или повторным переключением старых дней в календаре
  function earnCoins(amount, msg) {
    const tk = todayKey();
    if (tk !== earnedTodayKey) {
      setEarnedTodayKey(tk);
      setEarnedToday(0);
    }
    const base = tk === earnedTodayKey ? earnedToday : 0;
    const allowed = Math.max(0, Math.min(amount, DAILY_COIN_CAP - base));
    if (allowed <= 0) {
      showToast("Дневной лимит кристаллов исчерпан — вернись завтра");
      return;
    }
    setEarnedToday(base + allowed);
    setCoins(c => c + allowed);
    if (msg) showToast(allowed < amount ? `${msg} (лимит дня)` : msg);
  }

  const progress = useMemo(() => {
    const totalCheckins = routes.reduce((sum, r) => sum + Object.values(r.checkins).filter(Boolean).length, 0);
    const maxStreak = routes.reduce((max, r) => {
      const set = new Set(Object.keys(r.checkins).filter(k => r.checkins[k]));
      const frozen = new Set(Object.keys(r.frozen || {}));
      return Math.max(max, computeStreak(set, frozen));
    }, 0);
    const goalsReached = routes.filter(r => r.goalDays && Object.values(r.checkins).filter(Boolean).length >= r.goalDays).length;
    const todayCheckins = routes.reduce((sum, r) => sum + (r.checkins[todayKey()] ? 1 : 0), 0);
    const activeRoutes = routes.filter(r => !r.archived);
    const allDoneToday = activeRoutes.length > 0 && activeRoutes.every(r => !!r.checkins[todayKey()]);
    return {
      checkins: totalCheckins, streak: maxStreak, routes: routes.length, goalsReached,
      todayCheckins, allDoneToday,
      earlyCheckins, nightCheckins,
      weekendDone: weekendDays.length >= 2 ? 1 : 0,
      questsDone: questsDoneTotal,
      purchases: purchaseCount,
      freezesUsed,
    };
  }, [routes, earlyCheckins, nightCheckins, weekendDays, questsDoneTotal, purchaseCount, freezesUsed]);

  const xp = progress.checkins * XP_PER_CHECKIN;
  const rankInfo = useMemo(() => ({ ...rankFor(xp), xp }), [xp]);

  // проверка выполнения ежедневных заданий при изменении прогресса
  useEffect(() => {
    const morningHour = new Date().getHours();
    const ctx = {
      todayCheckins: progress.todayCheckins,
      allDoneToday: progress.allDoneToday,
      maxStreak: progress.streak,
      morningCheckin: progress.todayCheckins > 0 && morningHour < 12,
      openedProfile, openedJournal,
    };
    const newlyDone = [];
    dailyQuests.forEach(q => {
      if (!completedQuestIds.includes(q.id) && q.check(ctx)) newlyDone.push(q);
    });
    if (newlyDone.length > 0) {
      setCompletedQuestIds(prev => [...prev, ...newlyDone.map(q => q.id)]);
      setQuestsDoneTotal(prev => prev + newlyDone.length);
      const totalReward = newlyDone.reduce((s, q) => s + q.reward, 0);
      earnCoins(totalReward, `Задание выполнено! +${totalReward} кристаллов`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.todayCheckins, progress.allDoneToday, progress.streak, openedProfile, openedJournal, dailyQuests]);

  // бонус за выполнение всех заданий дня
  useEffect(() => {
    if (!questBonusClaimed && dailyQuests.length > 0 && dailyQuests.every(q => completedQuestIds.includes(q.id))) {
      setQuestBonusClaimed(true);
      earnCoins(COINS_PER_QUEST_SET_BONUS, `Все задания дня! Бонус +${COINS_PER_QUEST_SET_BONUS}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedQuestIds, dailyQuests, questBonusClaimed]);

  // очередь поп-апов значков, чтобы не показывать несколько разом
  function enqueueBadgePopup(item) {
    badgeQueueRef.current.push(item);
    if (!badgePopup) {
      const next = badgeQueueRef.current.shift();
      setBadgePopup(next);
    }
  }
  function closeBadgePopup() {
    setBadgePopup(null);
    setTimeout(() => {
      if (badgeQueueRef.current.length > 0) {
        const next = badgeQueueRef.current.shift();
        setBadgePopup(next);
      }
    }, 250);
  }

  useEffect(() => {
    BADGES.forEach(b => {
      const value = progress[b.type] || 0;
      if (value >= b.target && !unlockedBadges.includes(b.id)) {
        const reward = TIER_COIN_REWARD[b.tier] || 50;
        setUnlockedBadges(prev => [...prev, b.id]);
        setCoins(c => c + reward);
        setEvents(prev => [{ id: uid(), kind: "badge", badgeIcon: b.icon, badgeTier: b.tier, label: b.name, time: nowLabel(), dateLabel: todayLabel() }, ...prev]);
        enqueueBadgePopup({ badge: b, coinsAwarded: reward });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  function handleAddRoute(route) {
    setRoutes(prev => [...prev, route]);
    setShowNewModal(false);
    showToast("Маршрут проложен");
  }

  function handleToggleToday(routeId, customKey) {
    const key = customKey || todayKey();
    const isToday = key === todayKey();
    setRoutes(prev => prev.map(r => {
      if (r.id !== routeId) return r;
      const wasChecked = !!r.checkins[key];
      const nextCheckins = { ...r.checkins };
      if (wasChecked) delete nextCheckins[key]; else nextCheckins[key] = true;

      if (!wasChecked) {
        if (isToday) {
          earnCoins(COINS_PER_CHECKIN, `+${COINS_PER_CHECKIN} кристаллов`);
          setEvents(prevE => [{ id: uid(), kind: "checkin", icon: r.icon, label: r.title, time: nowLabel(), dateLabel: todayLabel() }, ...prevE]);

          // спец-значки по времени суток
          const hour = new Date().getHours();
          if (hour < 8) setEarlyCheckins(c => c + 1);
          if (hour >= 22) setNightCheckins(c => c + 1);
          // спец-значок по выходным
          const dow = new Date().getDay(); // 0 = вс, 6 = сб
          if (dow === 0 || dow === 6) {
            setWeekendDays(prev => prev.includes(key) ? prev : [...prev, key]);
          }
        }
        // отметки задним числом в календаре засчитываются в прогресс маршрута,
        // но не приносят кристаллов — иначе можно фармить, листая старые дни
        // достижение середины пути к цели — маленький бонус-подбадривание
        const newTotal2 = Object.values(nextCheckins).filter(Boolean).length;
        const halfway = Math.ceil((r.goalDays || 0) / 2);
        if (r.goalDays && newTotal2 === halfway && !r.halfwayCelebrated) {
          earnCoins(15, `Половина пути «${r.title}» пройдена! +15`);
          r = { ...r, halfwayCelebrated: true };
        }
        // достижение цели маршрута целиком
        const newTotal = Object.values(nextCheckins).filter(Boolean).length;
        if (r.goalDays && newTotal >= r.goalDays && !r.goalCelebrated) {
          earnCoins(COINS_PER_GOAL, `Цель маршрута достигнута! +${COINS_PER_GOAL}`);
          setConfettiActive(true);
          setTimeout(() => setConfettiActive(false), 1700);
          r = { ...r, goalCelebrated: true };
        }
      } else if (isToday) {
        setCoins(c => Math.max(0, c - COINS_PER_CHECKIN));
      }
      return { ...r, checkins: nextCheckins };
    }));
  }

  function handleArchive(id) { setRoutes(prev => prev.map(r => r.id === id ? { ...r, archived: true } : r)); setView("list"); showToast("Маршрут свёрнут"); }
  function handleRestore(id) { setRoutes(prev => prev.map(r => r.id === id ? { ...r, archived: false } : r)); }
  function handleDeleteForever(id) { setRoutes(prev => prev.filter(r => r.id !== id)); }
  function handleDelete(id) { setRoutes(prev => prev.filter(r => r.id !== id)); setView("list"); showToast("Маршрут удалён"); }
  function handleExtendGoal(id) {
    setRoutes(prev => prev.map(r => {
      if (r.id !== id) return r;
      const extra = Math.max(7, Math.round((r.goalDays || 30) * 0.5));
      return { ...r, goalDays: r.goalDays + extra, goalCelebrated: false };
    }));
    showToast("Путь продлён — новая цель впереди");
  }

  function handleBuyTheme(key, price) { if (coins < price) return; setCoins(c => c - price); setOwnedThemes(p => [...p, key]); setActiveThemeKey(key); setPurchaseCount(c => c + 1); showToast(`Тема «${THEMES[key].name}» куплена`); }
  function handleBuyMarker(key, price) { if (coins < price) return; setCoins(c => c - price); setOwnedMarkers(p => [...p, key]); setActiveMarkerKey(key); setPurchaseCount(c => c + 1); showToast(`Метка «${MARKER_SKINS[key].name}» куплена`); }
  function handleBuyTitle(key, price) { if (coins < price) return; setCoins(c => c - price); setOwnedTitles(p => [...p, key]); setActiveTitleKey(key); setPurchaseCount(c => c + 1); showToast(`Титул «${PROFILE_TITLES[key].name}» получен`); }
  function handleBuyFreeze() {
    if (coins < STREAK_FREEZE_PRICE) return;
    setCoins(c => c - STREAK_FREEZE_PRICE);
    setStreakFreezes(n => n + 1);
    setPurchaseCount(c => c + 1);
    showToast("Заморозка серии куплена");
  }
  function handleUseFreeze(routeId, dateKey) {
    if (streakFreezes <= 0) return;
    setStreakFreezes(n => n - 1);
    setFreezesUsed(n => n + 1);
    setRoutes(prev => prev.map(r => r.id === routeId ? { ...r, frozen: { ...(r.frozen || {}), [dateKey]: true } } : r));
    showToast("Серия заморожена — день спасён");
  }

  const activeRoute = routes.find(r => r.id === activeRouteId);
  function openRoute(id) { setActiveRouteId(id); setView("detail"); }
  function goTab(t) {
    setTab(t);
    setView("list");
    if (t === "you") setOpenedProfile(true);
    if (t === "journal") setOpenedJournal(true);
  }

  return (
    <div className="w-full flex justify-center bg-[#EDE7FA]" style={{ height: `${viewportH}px`, fontFamily: "'SF Pro Rounded', 'Segoe UI', system-ui, sans-serif" }}>
      <div className="relative w-full max-w-[430px] h-full max-h-[932px] overflow-hidden flex flex-col shadow-2xl" style={{ background: "#FBFAFE" }}>
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[440px] h-[440px] rounded-full blur-3xl opacity-[0.10] pointer-events-none" style={{ background: theme.primary }} />

        {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

        <BrandHeader />
        <Toast msg={toast} theme={theme} />
        <ConfettiBurst active={confettiActive} theme={theme} />
        <BadgeUnlockModal badge={badgePopup?.badge} coinsAwarded={badgePopup?.coinsAwarded} theme={theme} onClose={closeBadgePopup} />

        <div className="flex-1 flex flex-col overflow-hidden relative z-10 min-h-0">
          {view === "shop" && (
            <ShopScreen coins={coins} theme={theme} activeThemeKey={activeThemeKey} activeMarkerKey={activeMarkerKey}
              ownedThemes={ownedThemes} ownedMarkers={ownedMarkers}
              onBuyTheme={handleBuyTheme} onBuyMarker={handleBuyMarker}
              onSelectTheme={setActiveThemeKey} onSelectMarker={setActiveMarkerKey}
              activeTitleKey={activeTitleKey} ownedTitles={ownedTitles} onBuyTitle={handleBuyTitle} onSelectTitle={setActiveTitleKey}
              streakFreezes={streakFreezes} onBuyFreeze={handleBuyFreeze}
              onBack={() => setView("list")} />
          )}
          {view === "badges" && <BadgesScreen badges={BADGES} unlocked={unlockedBadges} progress={progress} theme={theme} onBack={() => setView("list")} />}
          {view === "archive" && <ArchiveScreen routes={routes} theme={theme} onBack={() => setView("list")} onRestore={handleRestore} onDeleteForever={handleDeleteForever} />}
          {view === "detail" && activeRoute && (
            <RouteDetailScreen route={activeRoute} theme={theme} onBack={() => setView("list")} onToggleToday={handleToggleToday} onArchive={handleArchive} onDelete={handleDelete} onExtendGoal={handleExtendGoal} streakFreezes={streakFreezes} onUseFreeze={handleUseFreeze} />
          )}
          {view === "list" && tab === "trail" && (
            <TrailScreen routes={routes} theme={theme} rankInfo={rankInfo}
              onOpenRoute={openRoute} onToggleToday={handleToggleToday} onAddRoute={() => setShowNewModal(true)}
              onOpenShop={() => setView("shop")} coins={coins}
              dailyQuests={dailyQuests} completedQuestIds={completedQuestIds} questBonusClaimed={questBonusClaimed}
              earnedToday={earnedToday} dailyCap={DAILY_COIN_CAP} />
          )}
          {view === "list" && tab === "stats" && (
            <StatisticsScreen routes={routes} theme={theme} progress={progress} unlockedCount={unlockedBadges.length} totalBadges={BADGES.length} />
          )}
          {view === "list" && tab === "journal" && <JournalScreen events={events} theme={theme} />}
          {view === "list" && tab === "you" && (
            <ProfileScreen coins={coins} rankInfo={rankInfo} badges={BADGES} unlockedBadges={unlockedBadges} theme={theme}
              onOpenShop={() => setView("shop")} onOpenBadges={() => setView("badges")} onOpenArchive={() => setView("archive")} routes={routes}
              activeTitle={PROFILE_TITLES[activeTitleKey]} streakFreezes={streakFreezes} />
          )}
        </div>

        {view === "list" && !showNewModal && <TabBar active={tab} onChange={goTab} theme={theme} />}

        {showNewModal && <NewRouteModal onClose={() => setShowNewModal(false)} onCreate={handleAddRoute} theme={theme} />}
      </div>

      <style>{`
        @keyframes toastIn { from { opacity: 0; transform: translate(-50%, -8px); } to { opacity: 1; transform: translate(-50%, 0); } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
        @keyframes badgePulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes confettiFall {
          0% { transform: translate(0, -10px) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--drift), 640px) rotate(540deg); opacity: 0; }
        }
        ::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
