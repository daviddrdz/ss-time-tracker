/**
 * Renders a duration as `1<small>h</small> 23<small>min</small>` (or `5<small>min</small>` under an hour).
 * The <small> elements carry no class: the container styles them, e.g. `[&_small]:units` on figures.
 */
export function renderDuration(el: HTMLElement, minutes: number): void {
    const total = Math.max(0, Math.floor(minutes));
    const hours = Math.floor(total / 60);
    const rest = total % 60;

    const unit = (text: string) => {
        const small = document.createElement("small");
        small.textContent = text;
        return small;
    };

    if (hours === 0) {
        el.replaceChildren(String(rest), unit("min"));
        return;
    }

    el.replaceChildren(String(hours), unit("h"), ` ${String(rest).padStart(2, "0")}`, unit("min"));
}
