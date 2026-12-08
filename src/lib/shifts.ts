import type { LunchBreak, Shift } from "@/types/shift";
import type { Settings } from "@/types/settings";

export const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;

interface Duration {
    hours: number;
    minutes: number;
}

const pad = (value: number): string => String(value).padStart(2, "0");

/** Drops seconds and milliseconds so durations match what the user sees on the clock. */
export const startOfMinute = (date: Date): Date => {
    const result = new Date(date);
    result.setSeconds(0, 0);
    return result;
};

export const formatTime = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const getActiveShift = (shifts: Shift[]): Shift | undefined =>
    shifts.find((shift) => shift.endedAt === null);

export const splitMinutes = (totalMinutes: number): Duration => ({
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
});

/** Whole minutes worked in a finished shift, or `null` if it is still in progress. */
export const getShiftMinutes = (shift: Shift): number | null => {
    if (!shift.endedAt) return null;

    const elapsed = Date.parse(shift.endedAt) - Date.parse(shift.startedAt);
    return Math.max(0, Math.floor(elapsed / MS_PER_MINUTE));
};

/**
 * Hours credited for a shift: full hours, plus one more if the leftover minutes
 * reach `minMinutesToRound` (0 means any leftover minute counts).
 */
export const countShiftHours = (totalMinutes: number, minMinutesToRound: number): number => {
    const { hours, minutes } = splitMinutes(totalMinutes);
    return minutes > 0 && minutes >= minMinutesToRound ? hours + 1 : hours;
};

export const getTotalHours = (shifts: Shift[], settings: Settings): number => {
    let total = settings.initialHours;

    for (const shift of shifts) {
        const minutes = getShiftMinutes(shift);
        if (minutes !== null) total += countShiftHours(minutes, settings.minMinutesToRound);
    }

    return total;
};

/** Minimum minutes a shift must last to be credited `shiftHours` hours. */
export const getMinutesToReach = (shiftHours: number, minMinutesToRound: number): number => {
    if (minMinutesToRound >= 60) return shiftHours * 60;
    return (shiftHours - 1) * 60 + Math.max(1, minMinutesToRound);
};

/** When the lunch break should end. */
export const getLunchBreakReturn = (lunchBreak: LunchBreak): Date =>
    new Date(Date.parse(lunchBreak.startedAt) + lunchBreak.minutes * MS_PER_MINUTE);

/** Adds minutes to an `HH:MM` time, wrapping around midnight. */
export const addMinutesToTime = (time: string, minutesToAdd: number): string => {
    const [hours, minutes] = time.split(":").map(Number);
    const total = (hours * 60 + minutes + minutesToAdd) % MINUTES_PER_DAY;

    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};
