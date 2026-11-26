export interface Shift {
    id: string;
    /** ISO timestamp, truncated to the minute. */
    startedAt: string;
    /** ISO timestamp, truncated to the minute. `null` while the shift is in progress. */
    endedAt: string | null;
    plannedHours?: number;
}
