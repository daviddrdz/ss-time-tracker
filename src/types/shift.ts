export interface LunchBreak {
    /** ISO timestamp, truncated to the minute. */
    startedAt: string;
    /** ISO timestamp, truncated to the minute. `null` while the break is in progress. */
    endedAt: string | null;
    /** Break length when it started, so changing the setting mid-break does not move the return time. */
    minutes: number;
}

export interface Shift {
    id: string;
    /** ISO timestamp, truncated to the minute. */
    startedAt: string;
    /** ISO timestamp, truncated to the minute. `null` while the shift is in progress. */
    endedAt: string | null;
    plannedHours?: number;
    /** One lunch break per shift. Informational only: it does not change the hours credited. */
    lunchBreak?: LunchBreak;
}
