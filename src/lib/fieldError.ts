import { $ } from "@/lib/dom";

/** Message for a number input, based on its native validity. Empty when valid. */
export function getValidationMessage(input: HTMLInputElement): string {
    const { validity } = input;

    if (validity.valueMissing || validity.badInput) return "Escribe un número.";
    if (validity.rangeUnderflow || validity.rangeOverflow) return `Usa un número entre ${input.min} y ${input.max}.`;
    if (validity.stepMismatch) return "Usa un número entero.";

    return "";
}

/**
 * Shows `message` in an error element (FieldError markup: hidden, with a [data-msg] child),
 * or hides it when the message is empty.
 * `inputs` are marked aria-invalid while there is a message. Any other element whose
 * aria-describedby points to the error is cleared, so one error can be shared by several inputs.
 */
export function showError(errorEl: HTMLElement, message: string, inputs: HTMLElement[] = []): void {
    errorEl.hidden = !message;
    $("[data-msg]", errorEl).textContent = message;

    const described = document.querySelectorAll(`[aria-describedby~="${CSS.escape(errorEl.id)}"]`);

    for (const el of new Set([...described, ...inputs])) {
        el.toggleAttribute("aria-invalid", false);
    }

    if (!message) return;

    inputs.forEach((input) => input.setAttribute("aria-invalid", "true"));
}

/** Validates a number input and shows its message in #{id}-error. Returns true when valid. */
export function validateField(input: HTMLInputElement): boolean {
    const message = getValidationMessage(input);
    showError($<HTMLElement>(`#${input.id}-error`), message, [input]);
    return !message;
}
