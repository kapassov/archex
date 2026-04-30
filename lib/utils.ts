import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

export function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

export function riskLabel(level?: string | null) {
  if (level === "high") return "Высокий";
  if (level === "medium") return "Средний";
  if (level === "low") return "Низкий";
  return "Не рассчитан";
}

export function confidenceLabel(level?: string | null) {
  if (level === "high") return "Высокая";
  if (level === "medium") return "Средняя";
  if (level === "low") return "Низкая";
  return "Не рассчитана";
}

export function scenarioLabel(value?: string | null) {
  const labels: Record<string, string> = {
    hiring: "Найм",
    partnership: "Партнерство",
    employee: "Сотрудник",
    client: "Клиент",
    personal: "Личные отношения",
    self_knowledge: "Самопознание",
    other: "Другое"
  };
  return value ? labels[value] ?? value : "Не указан";
}

export function statusLabel(value?: string | null) {
  const labels: Record<string, string> = {
    new: "Новый",
    reviewing: "В рассмотрении",
    hired: "Нанят",
    declined: "Отказ",
    partner: "Партнер",
    client: "Клиент",
    archived: "Архив"
  };
  return value ? labels[value] ?? value : "Не указан";
}

export function initials(name?: string | null) {
  if (!name) return "AR";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function safeJson<T>(value: unknown, fallback: T): T {
  return value && typeof value === "object" ? (value as T) : fallback;
}
