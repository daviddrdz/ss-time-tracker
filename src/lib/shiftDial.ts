import { $ } from "@/lib/dom";

/** Radii in the dial's `-100 -100 200 200` viewBox. ShiftDial.astro draws the static marks with them. */
export const DIAL_RADIUS = {
    tickOuter: 94,
    tickMinor: 88,
    tickMajor: 81,
    numeral: 68,
    arc: 76,
    hand: 56,
} as const;

/** Degrees per minute on a 12-hour dial. */
const DEG_PER_MINUTE = 0.5;
/** An SVG arc whose endpoints coincide is not drawn, so a full turn stops just short of 360°. */
const MAX_SWEEP = 359.9;

/** Point at `deg` degrees clockwise from 12 o'clock, rounded to keep the markup short. */
export const polar = (deg: number, radius: number): [number, number] => {
    const theta = ((deg - 90) * Math.PI) / 180;
    return [+(radius * Math.cos(theta)).toFixed(3), +(radius * Math.sin(theta)).toFixed(3)];
};

const angleOf = (date: Date): number => ((date.getHours() % 12) * 60 + date.getMinutes()) * DEG_PER_MINUTE;

const arcPath = (startDeg: number, sweep: number, radius: number): string => {
    const [x0, y0] = polar(startDeg, radius);
    const [x1, y1] = polar(startDeg + sweep, radius);
    const largeArc = sweep > 180 ? 1 : 0;

    return `M ${x0} ${y0} A ${radius} ${radius} 0 ${largeArc} 1 ${x1} ${y1}`;
};

interface DialShift {
    start: Date;
    clockOut: Date;
    now: Date;
}

/**
 * Moves the hand to `now` and draws the shift arc (start → clock-out) with the elapsed part filled.
 * The filled part follows the shift's progress (0 to 1), so it never runs past the clock-out
 * or wraps around after 12 hours. With `null` only the hand moves.
 */
export function updateShiftDial(shift: DialShift | null): void {
    const track = $<SVGPathElement>("#shift-dial-track");
    const done = $<SVGPathElement>("#shift-dial-done");
    const hand = $<SVGLineElement>("#shift-dial-hand");

    const [handX, handY] = polar(angleOf(shift?.now ?? new Date()), DIAL_RADIUS.hand);
    hand.setAttribute("x2", String(handX));
    hand.setAttribute("y2", String(handY));

    for (const arc of [track, done]) {
        if (shift) arc.removeAttribute("display");
        else arc.setAttribute("display", "none");
    }

    if (!shift) return;

    const start = shift.start.getTime();
    const length = shift.clockOut.getTime() - start;
    const progress = length > 0 ? Math.min(1, Math.max(0, (shift.now.getTime() - start) / length)) : 1;
    const sweep = Math.min(MAX_SWEEP, (length / 60_000) * DEG_PER_MINUTE);
    const startDeg = angleOf(shift.start);

    track.setAttribute("d", arcPath(startDeg, sweep, DIAL_RADIUS.arc));
    done.setAttribute("d", arcPath(startDeg, sweep * progress, DIAL_RADIUS.arc));
}
