import type { LunchBreak, Shift } from "@/types/shift";

export const STORAGE_KEYS = {
    shifts: "shifts",
    settings: "settings",
} as const;

/** Fired when shifts (or settings, from another tab) change in storage. */
export const SHIFT_UPDATED_EVENT = "shifts-updated";

const MS_PER_DAY = 24 * 60 * 60_000;

export function readJSON<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

export function writeJSON(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
}

const isValidTimestamp = (value: unknown): value is string =>
    typeof value === "string" && !Number.isNaN(Date.parse(value));

/** Legacy shifts stored a local `YYYY-MM-DD` date plus `HH:MM` times. */
const legacyToISO = (date: string, time: string): string | null => {
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    const result = new Date(year, month - 1, day, hours, minutes);

    return Number.isNaN(result.getTime()) ? null : result.toISOString();
};

/** Shifts saved before lunch breaks existed have no `lunchBreak`, so a missing or broken one is just dropped. */
const normalizeLunchBreak = (raw: unknown): LunchBreak | null => {
    if (typeof raw !== "object" || raw === null) return null;

    const stored = raw as Record<string, unknown>;
    const minutes = Number(stored.minutes);
    if (!isValidTimestamp(stored.startedAt) || !Number.isFinite(minutes) || minutes <= 0) return null;

    return {
        startedAt: stored.startedAt,
        endedAt: isValidTimestamp(stored.endedAt) ? stored.endedAt : null,
        minutes,
    };
};

const normalizeShift = (raw: unknown): Shift | null => {
    if (typeof raw !== "object" || raw === null) return null;

    const stored = raw as Record<string, unknown>;
    if (typeof stored.id !== "string" || !stored.id) return null;

    let startedAt = isValidTimestamp(stored.startedAt) ? stored.startedAt : null;
    let endedAt = isValidTimestamp(stored.endedAt) ? stored.endedAt : null;

    if (!startedAt && typeof stored.date === "string" && typeof stored.start === "string") {
        startedAt = legacyToISO(stored.date, stored.start);
        endedAt = typeof stored.end === "string" ? legacyToISO(stored.date, stored.end) : null;

        // Legacy shifts that crossed midnight had an end time earlier than the start time.
        if (startedAt && endedAt && Date.parse(endedAt) < Date.parse(startedAt)) {
            endedAt = new Date(Date.parse(endedAt) + MS_PER_DAY).toISOString();
        }
    }

    if (!startedAt) return null;

    const plannedHours = Number(stored.plannedHours);
    const lunchBreak = normalizeLunchBreak(stored.lunchBreak);

    return {
        id: stored.id,
        startedAt,
        endedAt,
        ...(Number.isFinite(plannedHours) && plannedHours > 0 ? { plannedHours } : {}),
        ...(lunchBreak ? { lunchBreak } : {}),
    };
};

export const loadShifts = (): Shift[] => {
    const stored = readJSON<unknown>(STORAGE_KEYS.shifts, []);
    if (!Array.isArray(stored)) return [];

    return stored.map(normalizeShift).filter((shift): shift is Shift => shift !== null);
};

export function saveShifts(shifts: Shift[]): void {
    writeJSON(STORAGE_KEYS.shifts, shifts);
    window.dispatchEvent(new Event(SHIFT_UPDATED_EVENT));
}

// Keep several open tabs (or the installed PWA and a browser tab) in sync.
if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
        const isRelevant =
            event.key === null || event.key === STORAGE_KEYS.shifts || event.key === STORAGE_KEYS.settings;

        if (isRelevant) window.dispatchEvent(new Event(SHIFT_UPDATED_EVENT));
    });
}
