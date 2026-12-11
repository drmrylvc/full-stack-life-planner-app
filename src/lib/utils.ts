import type { LifeArea, PlannerItem } from "./types";

export function dateISO(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDate(value?: string | null): Date {
  if (!value || typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date();
  }
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function addDays(value: string, amount: number): string {
  const date = parseDate(value);
  date.setDate(date.getDate() + amount);
  return dateISO(date);
}

export function headlineDate(value: string, locale = "en-GB"): string {
  const d = parseDate(value);
  try {
    if (locale.startsWith("en")) {
      const parts = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).formatToParts(d);
      const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
      return `${part("weekday")} ${part("day")} ${part("month")}`;
    }
    return d.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
  } catch (e) {
    return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  }
}

export function formatDate(value?: string | null, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }, locale = "en-US"): string {
  const d = parseDate(value);
  try {
    return d.toLocaleDateString(locale || "en-US", options);
  } catch (e) {
    return d.toLocaleDateString("en-US", options);
  }
}

export function dateLabel(value: string): string {
  if (value === dateISO()) return "Today";
  if (value === addDays(dateISO(), 1)) return "Tomorrow";
  if (value === addDays(dateISO(), -1)) return "Yesterday";
  return formatDate(value);
}

export function formatTime(value?: string): string {
  if (!value) return "Anytime";
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function humanSize(bytes = 0): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function progressForArea(area: LifeArea, items: PlannerItem[]): number {
  const targets = items.filter((item) => (item.kind === "target" || item.kind === "chore" || item.kind === "plan") && item.areaId === area.id);
  if (!targets.length) return 0;
  const completedCount = targets.filter((item) => item.data.completed || item.data.progress === 100).length;
  return Math.round((completedCount / targets.length) * 100);
}

export function getTargetReport(target: PlannerItem, language = "en") {
  const deadlineDate = target.data.dueDate || target.data.date;
  if (!deadlineDate) {
    return { hasDeadline: false, status: "none", message: null };
  }

  const completed = target.data.progress === 100 || !!target.data.completed;
  if (completed) {
    return {
      hasDeadline: true,
      deadlineDate,
      status: "great",
      message: language === "tr" ? "Harika gidiyorsun, tebrikler!" : "you are doing great, congrats"
    };
  }

  return {
    hasDeadline: true,
    deadlineDate,
    status: "encouraging",
    message: language === "tr" ? "İyi çalışmaya devam et, başaracaksın" : "keep up the good work, you will do it"
  };
}

export function getWeeklyAreaReport(area: LifeArea, items: PlannerItem[], language = "en") {
  const areaItems = items.filter((item) => item.areaId === area.id);
  const deadlineTargets = areaItems.filter((item) => item.kind === "target" && (item.data.dueDate || item.data.date));

  const todayStr = dateISO();
  const todayObj = parseDate(todayStr);
  const dayOfWeek = todayObj.getDay();
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  const sundayStr = addDays(todayStr, daysUntilSunday);
  const mondayStr = addDays(sundayStr, -6);

  const total = deadlineTargets.length;
  const completed = deadlineTargets.filter((item) => item.data.completed || item.data.progress === 100).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  let message: string | null = null;
  let status: "great" | "encouraging" | "empty" = "empty";

  if (total > 0) {
    if (completed === total) {
      status = "great";
      message = language === "tr" ? "Harika gidiyorsun, tebrikler!" : "you are doing great, congrats";
    } else {
      status = "encouraging";
      message = language === "tr" ? "İyi çalışmaya devam et, başaracaksın" : "keep up the good work, you will do it";
    }
  }

  return {
    total,
    completed,
    percentage,
    status,
    message,
    hasDeadlineTargets: total > 0,
    sundayStr,
    mondayStr
  };
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function streakFromHistory(history: string[]): number {
  const completed = new Set(history);
  let day = completed.has(dateISO()) ? dateISO() : addDays(dateISO(), -1);
  let streak = 0;
  while (completed.has(day) && streak < 366) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function itemSubtitle(item: PlannerItem): string {
  if (item.kind === "target") return `${item.data.progress || 0}% complete`;
  if (item.kind === "habit") return item.data.unit || "Daily habit";
  if (item.kind === "plan") return `${item.data.date ? dateLabel(item.data.date) : "Today"} · ${formatTime(item.data.time)}`;
  if (item.kind === "chore") return item.data.completed ? "Done" : "Still to do";
  if (item.kind === "file") return humanSize(item.data.fileSize);
  return item.data.description?.slice(0, 70) || "Your thoughts, kept safe";
}
