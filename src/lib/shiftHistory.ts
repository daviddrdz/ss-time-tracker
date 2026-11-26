import type { Shift } from "@/types/shift";
import { formatTime, getShiftMinutes, splitMinutes, startOfMinute } from "@/lib/shifts";
import { loadShifts, saveShifts, SHIFT_UPDATED_EVENT } from "@/lib/storage";
import { $ } from "@/lib/dom";

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
});

const MS_PER_DAY = 24 * 60 * 60_000;

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const formatRange = (shift: Shift): string => {
    const start = new Date(shift.startedAt);
    if (!shift.endedAt) return `${formatTime(start)} - En curso`;

    const end = new Date(shift.endedAt);
    const dayOffset = Math.round((startOfDay(end) - startOfDay(start)) / MS_PER_DAY);
    const suffix = dayOffset > 0 ? ` (+${dayOffset}d)` : "";

    return `${formatTime(start)} - ${formatTime(end)}${suffix}`;
};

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

export const initShiftHistory = (): void => {
    const historyList = $<HTMLUListElement>("#history-list");
    const emptyMessage = $<HTMLParagraphElement>("#history-empty-message");
    const rowTemplate = $<HTMLTemplateElement>("#shift-row-template");

    const editDialog = $<HTMLDialogElement>("#edit-dialog");
    const editForm = $<HTMLFormElement>("#edit-form");
    const editIdInput = $<HTMLInputElement>("#edit-id-input");
    const editStartDateInput = $<HTMLInputElement>("#edit-start-date-input");
    const editStartTimeInput = $<HTMLInputElement>("#edit-start-time-input");
    const editEndDateInput = $<HTMLInputElement>("#edit-end-date-input");
    const editEndTimeInput = $<HTMLInputElement>("#edit-end-time-input");
    const deleteButton = $<HTMLButtonElement>("#delete-shift-button");

    const createShiftRow = (shift: Shift): DocumentFragment => {
        const row = document.importNode(rowTemplate.content, true);
        const minutes = getShiftMinutes(shift);
        const duration = minutes === null ? null : splitMinutes(minutes);

        $<HTMLButtonElement>("button", row).dataset.shiftId = shift.id;
        $("[data-field='date']", row).textContent = dateFormatter.format(new Date(shift.startedAt));
        $("[data-field='range']", row).textContent = formatRange(shift);
        $("[data-field='duration']", row).textContent = duration
            ? `${duration.hours}h ${duration.minutes}m`
            : "Activo";

        return row;
    };

    const renderHistory = (): void => {
        const shifts = loadShifts().toSorted((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

        emptyMessage.hidden = shifts.length > 0;
        historyList.hidden = shifts.length === 0;
        historyList.replaceChildren(...shifts.map(createShiftRow));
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
        editEndTimeInput.setCustomValidity("");
        editDialog.showModal();
    };

    const rejectEnd = (event: SubmitEvent, message: string): void => {
        event.preventDefault();
        editEndTimeInput.setCustomValidity(message);
        editEndTimeInput.reportValidity();
    };

    historyList.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;

        const rowButton = event.target.closest<HTMLButtonElement>("button[data-shift-id]");
        if (!rowButton) return;

        const shift = loadShifts().find((s) => s.id === rowButton.dataset.shiftId);
        if (shift) openEditDialog(shift);
    });

    editForm.addEventListener("input", () => editEndTimeInput.setCustomValidity(""));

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
            return;
        }

        const hasOtherActiveShift = shifts.some((s) => s.endedAt === null && s.id !== shift.id);
        if (!endedAt && hasOtherActiveShift) {
            rejectEnd(event, "Ya hay otro turno en curso. Registra su salida primero.");
            return;
        }

        if (endedAt && Date.parse(endedAt) <= Date.parse(startedAt)) {
            rejectEnd(event, "La salida debe ser posterior a la entrada.");
            return;
        }

        shift.startedAt = startedAt;
        shift.endedAt = endedAt;

        saveShifts(shifts);
    });

    deleteButton.addEventListener("click", () => {
        const message = "¿Estás seguro de que deseas eliminar este turno? Se restarán las horas de tus estadísticas.";
        if (!confirm(message)) return;

        const remainingShifts = loadShifts().filter((s) => s.id !== editIdInput.value);
        saveShifts(remainingShifts);
        editDialog.close();
    });

    renderHistory();
    window.addEventListener(SHIFT_UPDATED_EVENT, renderHistory);
};
