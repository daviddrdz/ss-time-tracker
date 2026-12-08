import type { Shift } from "@/types/shift";
import { MS_PER_MINUTE, countShiftHours, formatTime, getShiftMinutes, startOfMinute } from "@/lib/shifts";
import { loadShifts, saveShifts, SHIFT_UPDATED_EVENT } from "@/lib/storage";
import { getSettings } from "@/config/settings";
import { $ } from "@/lib/dom";
import { formatLongDate, formatShortDate } from "@/lib/dateNames";
import { renderDuration } from "@/lib/durationDisplay";
import { showError } from "@/lib/fieldError";

const MS_PER_DAY = 24 * 60 * 60_000;

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "02:00", or "02:00 (+1 d)" when `end` falls on a later day than `start`. */
const formatEndTime = (start: Date, end: Date): string => {
    const dayOffset = Math.round((startOfDay(end) - startOfDay(start)) / MS_PER_DAY);
    return dayOffset > 0 ? `${formatTime(end)} (+${dayOffset} d)` : formatTime(end);
};

/** "09:00 – 13:00", "22:00 – 02:00 (+1 d)", or "Entrada 09:00" while in progress. */
const formatRange = (shift: Shift): string => {
    const start = new Date(shift.startedAt);
    if (!shift.endedAt) return `Entrada ${formatTime(start)}`;

    return `${formatTime(start)} – ${formatEndTime(start, new Date(shift.endedAt))}`;
};

/** "Lunes 7 de diciembre", with the year when it is not the current one. */
const formatSummaryDate = (date: Date): string => {
    const text = formatLongDate(date);
    const year = date.getFullYear() === new Date().getFullYear() ? "" : ` de ${date.getFullYear()}`;
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}${year}`;
};

const formatShiftCount = (count: number): string => `${count} ${count === 1 ? "turno" : "turnos"}`;

const pad = (value: number): string => String(value).padStart(2, "0");

/** Date → value for an `<input type="date">` (local time). */
const toDateValue = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** `<input type="date">` + `<input type="time">` values → ISO timestamp, or `null` if empty/invalid. */
const fromDateAndTime = (dateValue: string, timeValue: string): string | null => {
    if (!dateValue || !timeValue) return null;

    const [year, month, day] = dateValue.split("-").map(Number);
    const [hours, minutes] = timeValue.split(":").map(Number);
    const date = new Date(year, month - 1, day, hours, minutes);

    return Number.isNaN(date.getTime()) ? null : startOfMinute(date).toISOString();
};

const formatHours = (hours: number): string => `${hours} ${hours === 1 ? "hora" : "horas"}`;

/**
 * Delete confirmation text. The hours match how much the completed hours drop:
 * getTotalHours adds countShiftHours for each finished shift and skips the one in progress.
 */
const getDeleteMessage = (shift: Shift): string => {
    const date = formatShortDate(new Date(shift.startedAt));
    const minutes = getShiftMinutes(shift);
    if (minutes === null) return `Se borrará el turno en curso del ${date}. No se puede deshacer.`;

    const hours = countShiftHours(minutes, getSettings().minMinutesToRound);
    if (hours === 0) return `Se borrará el turno del ${date}. No cambia tu progreso. No se puede deshacer.`;

    const verb = hours === 1 ? "restará" : "restarán";
    return `Se borrará el turno del ${date} y se ${verb} ${formatHours(hours)} de tu progreso. No se puede deshacer.`;
};

const isOutside = (dialog: HTMLDialogElement, event: MouseEvent): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
        event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
    );
};

/**
 * Closes a modal dialog when a tap starts and ends on its backdrop. Clicks on the backdrop target the
 * dialog itself, but so do a drag that starts inside and ends outside, and a click on its scrollbar.
 */
const closeOnBackdrop = (dialog: HTMLDialogElement): void => {
    let startedOutside = false;

    dialog.addEventListener("pointerdown", (event) => {
        startedOutside = event.target === dialog && isOutside(dialog, event);
    });

    dialog.addEventListener("click", (event) => {
        if (startedOutside && event.target === dialog && isOutside(dialog, event)) dialog.close("cancel");
        startedOutside = false;
    });
};

/** Delay between clearing and rewriting a repeated error, so screen readers announce it again. */
const REANNOUNCE_DELAY_MS = 100;

/** Shifts shown on the home page below lg. */
const PREVIEW_ROWS = 5;

/** Same breakpoint as Tailwind's lg, where the home page switches to two columns. */
const TWO_COLUMNS_QUERY = "(min-width: 64rem)";

export const initShiftHistory = (): void => {
    const historySection = $<HTMLElement>("section[aria-labelledby='history-title']");
    const historyPanel = $<HTMLDivElement>("#history-panel");
    const historyList = $<HTMLUListElement>("#history-list");
    const historyCount = $<HTMLSpanElement>("#history-count");
    const emptyMessage = $<HTMLDivElement>("#history-empty-message");
    const rowTemplate = $<HTMLTemplateElement>("#shift-row-template");

    const historyTitle = $<HTMLHeadingElement>("#history-title");

    const summaryDialog = $<HTMLDialogElement>("#summary-dialog");
    const summaryTitle = $<HTMLHeadingElement>("#summary-dialog-title");
    const summarySubtitle = $<HTMLParagraphElement>("#summary-dialog-subtitle");
    const summaryCloseButton = $<HTMLButtonElement>("#summary-close-button");
    const summaryDurationLabel = $<HTMLParagraphElement>("#summary-duration-label");
    const summaryDuration = $<HTMLParagraphElement>("#summary-duration");
    const summaryEditButton = $<HTMLButtonElement>("#summary-edit-button");
    const summaryDeleteButton = $<HTMLButtonElement>("#summary-delete-button");
    const summaryRows = {
        start: $<HTMLElement>("#summary-start"),
        end: $<HTMLElement>("#summary-end"),
        lunchStart: $<HTMLElement>("#summary-lunch-start"),
        lunchEnd: $<HTMLElement>("#summary-lunch-end"),
        lunchNone: $<HTMLElement>("#summary-lunch-none"),
    };

    const editDialog = $<HTMLDialogElement>("#edit-dialog");
    const editForm = $<HTMLFormElement>("#edit-form");
    const editSubtitle = $<HTMLParagraphElement>("#edit-dialog-subtitle");
    const editCloseButton = $<HTMLButtonElement>("#edit-close-button");
    const editIdInput = $<HTMLInputElement>("#edit-id-input");
    const editStartDateInput = $<HTMLInputElement>("#edit-start-date-input");
    const editStartTimeInput = $<HTMLInputElement>("#edit-start-time-input");
    const editEndDateInput = $<HTMLInputElement>("#edit-end-date-input");
    const editEndTimeInput = $<HTMLInputElement>("#edit-end-time-input");
    const editError = $<HTMLParagraphElement>("#edit-error");

    const deleteConfirmDialog = $<HTMLDialogElement>("#delete-confirm-dialog");
    const deleteConfirmText = $<HTMLParagraphElement>("#delete-confirm-text");

    const createShiftRow = (shift: Shift): DocumentFragment => {
        const row = document.importNode(rowTemplate.content, true);
        const button = $<HTMLButtonElement>("button", row);
        const durationEl = $<HTMLElement>("[data-field='duration']", row);
        const statusTag = $<HTMLElement>("[data-field='status']", row);
        const minutes = getShiftMinutes(shift);

        button.dataset.shiftId = shift.id;
        button.toggleAttribute("data-active", minutes === null);
        $("[data-field='date']", row).textContent = formatShortDate(new Date(shift.startedAt));
        $("[data-field='range']", row).textContent = formatRange(shift);

        // A finished shift shows its duration; one in progress shows the "En curso" tag.
        if (minutes === null) {
            durationEl.remove();
        } else {
            renderDuration(durationEl, minutes);
            statusTag.remove();
        }

        return row;
    };

    const renderHistory = (): void => {
        const shifts = loadShifts().toSorted((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

        historyCount.textContent = formatShiftCount(shifts.length);
        emptyMessage.hidden = shifts.length > 0;
        historyPanel.hidden = shifts.length === 0;
        historyList.replaceChildren(...shifts.map(createShiftRow));
        fitPreview();

        // Keep an open summary in step with the data (an edit, or a change from another tab).
        if (summaryDialog.open) {
            const shift = shifts.find((s) => s.id === summaryShiftId);
            if (shift) renderSummary(shift);
            else summaryDialog.close();
        }
    };

    // ---- Home preview ----

    const isPreview = historySection.hasAttribute("data-preview");
    const allLink = isPreview ? $<HTMLAnchorElement>("#history-all-link") : null;
    const limitElement = document.querySelector<HTMLElement>("[data-history-limit]");
    const twoColumns = window.matchMedia(TWO_COLUMNS_QUERY);

    /** Hides the rows past `count` and shows the link to /history when any row is hidden. */
    const showRows = (rows: HTMLLIElement[], count: number): void => {
        rows.forEach((row, index) => (row.hidden = index >= count));
        if (allLink) allLink.hidden = count >= rows.length;
    };

    /**
     * Below lg: the latest PREVIEW_ROWS shifts. From lg: as many whole rows as keep the panel from going past
     * the bottom of the left column (at least one row is kept). When rows are left out, the panel is stretched
     * to that bottom so both columns end at the same height.
     */
    const fitPreview = (): void => {
        if (!allLink) return;

        historyPanel.style.minHeight = "";
        const rows = [...historyList.children] as HTMLLIElement[];

        if (!twoColumns.matches || !limitElement) {
            showRows(rows, PREVIEW_ROWS);
            return;
        }

        // Measure with every row and the link visible, then drop rows from the end until the panel fits.
        showRows(rows, rows.length);
        allLink.hidden = false;

        const limit = limitElement.getBoundingClientRect().bottom;
        const panelBottom = historyPanel.getBoundingClientRect().bottom;
        const linkHeight = allLink.getBoundingClientRect().height;

        if (panelBottom - linkHeight <= limit) {
            allLink.hidden = true;
            return;
        }

        const heights = rows.map((row) => row.getBoundingClientRect().height);
        let overflow = panelBottom - limit;
        let count = rows.length;

        while (count > 1 && overflow > 0) {
            count -= 1;
            overflow -= heights[count];
        }

        showRows(rows, count);
        historyPanel.style.minHeight = `${limit - historyPanel.getBoundingClientRect().top}px`;
    };

    if (allLink) {
        twoColumns.addEventListener("change", fitPreview);
        // The left column changes height with the lunch break state, the projection text and the fonts.
        if (limitElement) new ResizeObserver(fitPreview).observe(limitElement);
        void document.fonts.ready.then(fitPreview);
    }

    // ---- Summary dialog ----

    /** Shift shown in the summary; the edit and delete dialogs act on it. */
    let summaryShiftId: string | null = null;
    /** Shift whose row gets the focus when the summary closes (`null`: the history title). */
    let returnFocusTo: string | null = null;

    /** Fills a detail row, or hides it when `value` is null. Times use the mono font; words do not. */
    const setSummaryRow = (row: HTMLElement, value: string | null, isTime = true): void => {
        const valueEl = $<HTMLElement>("[data-value]", row);
        row.hidden = value === null;
        valueEl.textContent = value ?? "";
        valueEl.classList.toggle("font-mono", isTime);
        valueEl.classList.toggle("tabular-nums", isTime);
    };

    const renderSummary = (shift: Shift): void => {
        const start = new Date(shift.startedAt);
        const minutes = getShiftMinutes(shift);
        const { lunchBreak } = shift;

        summaryTitle.textContent = formatSummaryDate(start);

        if (minutes === null) {
            summarySubtitle.textContent = "Turno en curso";
            summaryDurationLabel.textContent = "Llevas";
            renderDuration(summaryDuration, (Date.now() - start.getTime()) / MS_PER_MINUTE);
        } else {
            const hours = countShiftHours(minutes, getSettings().minMinutesToRound);
            summarySubtitle.textContent = `Cuenta como ${formatHours(hours)}`;
            summaryDurationLabel.textContent = "Tiempo trabajado";
            renderDuration(summaryDuration, minutes);
        }

        setSummaryRow(summaryRows.start, formatTime(start));
        if (shift.endedAt) setSummaryRow(summaryRows.end, formatEndTime(start, new Date(shift.endedAt)));
        else setSummaryRow(summaryRows.end, "En curso", false);

        const lunchStart = lunchBreak ? new Date(lunchBreak.startedAt) : null;
        const lunchEnd = lunchBreak?.endedAt ? formatEndTime(start, new Date(lunchBreak.endedAt)) : null;
        // A break left open is still going if the shift is; otherwise its return was never registered.
        const lunchEndText = lunchEnd ?? (shift.endedAt ? "Sin registrar" : "En curso");

        setSummaryRow(summaryRows.lunchStart, lunchStart ? formatEndTime(start, lunchStart) : null);
        setSummaryRow(summaryRows.lunchEnd, lunchStart ? lunchEndText : null, lunchEnd !== null);
        setSummaryRow(summaryRows.lunchNone, lunchStart ? null : "No registrada", false);
    };

    const openSummary = (shift: Shift): void => {
        summaryShiftId = shift.id;
        returnFocusTo = shift.id;
        renderSummary(shift);
        summaryDialog.showModal();
    };

    // ---- Edit dialog ----

    let errorTimer: number | undefined;

    /**
     * Shows the shared error (empty message hides it). role="alert" only announces changes, so a repeated
     * message is cleared first and written again after a short delay. The height is kept meanwhile so the
     * buttons below do not jump.
     */
    const setEditError = (message: string, inputs: HTMLInputElement[] = []): void => {
        window.clearTimeout(errorTimer);
        editError.style.minHeight = "";

        const msgEl = $<HTMLElement>("[data-msg]", editError);
        if (!message || editError.hidden || msgEl.textContent !== message) {
            showError(editError, message, inputs);
            return;
        }

        editError.style.minHeight = `${editError.offsetHeight}px`;
        msgEl.textContent = "";
        errorTimer = window.setTimeout(() => {
            editError.style.minHeight = "";
            showError(editError, message, inputs);
        }, REANNOUNCE_DELAY_MS);
    };

    const focusRow = (shiftId: string | null): void => {
        const row = shiftId
            ? historyList.querySelector<HTMLButtonElement>(`button[data-shift-id="${CSS.escape(shiftId)}"]`)
            : null;
        (row && !row.closest("li")?.hidden ? row : historyTitle).focus();
    };

    const openEditDialog = (shift: Shift): void => {
        const start = new Date(shift.startedAt);
        const end = shift.endedAt ? new Date(shift.endedAt) : null;

        editIdInput.value = shift.id;
        editStartDateInput.value = toDateValue(start);
        editStartTimeInput.value = formatTime(start);
        editEndDateInput.value = end ? toDateValue(end) : "";
        editEndTimeInput.value = end ? formatTime(end) : "";
        editStartDateInput.dataset.previous = editStartDateInput.value;
        editSubtitle.textContent = `${formatShortDate(start)}, ${formatRange(shift).toLowerCase()}`;
        setEditError("");
        editDialog.showModal();
    };

    historyList.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;

        const rowButton = event.target.closest<HTMLButtonElement>("button[data-shift-id]");
        if (!rowButton) return;

        const shift = loadShifts().find((s) => s.id === rowButton.dataset.shiftId);
        if (shift) openSummary(shift);
    });

    summaryCloseButton.addEventListener("click", () => summaryDialog.close());

    summaryEditButton.addEventListener("click", () => {
        const shift = loadShifts().find((s) => s.id === summaryShiftId);
        if (shift) openEditDialog(shift);
    });

    // Rows are rebuilt on every render, so the browser may return the focus to a detached button.
    summaryDialog.addEventListener("close", () => focusRow(returnFocusTo));

    editForm.addEventListener("input", () => {
        if (!editError.hidden) setEditError("");
    });

    // Keep the end date on the same day as the start unless the user chose a different one.
    editStartDateInput.addEventListener("change", () => {
        const previous = editStartDateInput.dataset.previous ?? "";
        if (!editEndDateInput.value || editEndDateInput.value === previous) {
            editEndDateInput.value = editStartDateInput.value;
        }
        editStartDateInput.dataset.previous = editStartDateInput.value;
    });

    editEndTimeInput.addEventListener("change", () => {
        if (editEndTimeInput.value && !editEndDateInput.value) {
            editEndDateInput.value = editStartDateInput.value;
        }
    });

    // The form is novalidate: every rule below shows its message in #edit-error and keeps the dialog open.
    editForm.addEventListener("submit", (event) => {
        const isSave = event.submitter instanceof HTMLButtonElement && event.submitter.value === "save";
        if (!isSave) return;

        const shifts = loadShifts();
        const shift = shifts.find((s) => s.id === editIdInput.value);
        if (!shift) return;

        const startedAt = fromDateAndTime(editStartDateInput.value, editStartTimeInput.value);
        // An empty end time means the shift is still in progress; a missing end date defaults to the start date.
        const endedAt = editEndTimeInput.value
            ? fromDateAndTime(editEndDateInput.value || editStartDateInput.value, editEndTimeInput.value)
            : null;

        if (!startedAt) {
            event.preventDefault();
            const startInputs = [editStartDateInput, editStartTimeInput];
            const missing = startInputs.filter((input) => !input.value);
            setEditError("Indica la fecha y la hora de entrada.", missing.length > 0 ? missing : startInputs);
            return;
        }

        const hasOtherActiveShift = shifts.some((s) => s.endedAt === null && s.id !== shift.id);
        if (!endedAt && hasOtherActiveShift) {
            event.preventDefault();
            setEditError("Ya hay otro turno en curso. Registra su salida primero.", [editEndTimeInput]);
            return;
        }

        if (endedAt && Date.parse(endedAt) <= Date.parse(startedAt)) {
            event.preventDefault();
            setEditError("La salida debe ser posterior a la entrada.", [editEndDateInput, editEndTimeInput]);
            return;
        }

        shift.startedAt = startedAt;
        shift.endedAt = endedAt;

        saveShifts(shifts);
    });

    editCloseButton.addEventListener("click", () => editDialog.close("cancel"));

    // Saving or cancelling goes back to the summary, which renderHistory already updated.
    editDialog.addEventListener("close", () => {
        setEditError("");
        if (summaryDialog.open) summaryEditButton.focus();
        else focusRow(returnFocusTo);
    });

    // ---- Delete confirmation ----

    summaryDeleteButton.addEventListener("click", () => {
        const shift = loadShifts().find((s) => s.id === summaryShiftId);
        if (!shift) return;

        deleteConfirmText.textContent = getDeleteMessage(shift);
        deleteConfirmDialog.returnValue = "";
        deleteConfirmDialog.showModal();
    });

    // Cancel, Esc and the backdrop return to the summary; "Eliminar" closes both.
    deleteConfirmDialog.addEventListener("close", () => {
        if (deleteConfirmDialog.returnValue !== "confirm") {
            summaryDeleteButton.focus();
            return;
        }

        const shiftId = summaryShiftId;
        if (!shiftId) return;
        const rows = [...historyList.querySelectorAll<HTMLButtonElement>("button[data-shift-id]")];
        const index = rows.findIndex((row) => row.dataset.shiftId === shiftId);
        returnFocusTo = (rows[index + 1] ?? rows[index - 1])?.dataset.shiftId ?? null;

        // renderHistory closes the summary once the shift is gone, and the focus moves to that row.
        saveShifts(loadShifts().filter((s) => s.id !== shiftId));
    });

    closeOnBackdrop(summaryDialog);
    closeOnBackdrop(editDialog);
    closeOnBackdrop(deleteConfirmDialog);

    renderHistory();
    window.addEventListener(SHIFT_UPDATED_EVENT, renderHistory);
};
