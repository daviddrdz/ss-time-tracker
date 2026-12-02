/**
 * Bars fill once on load: while <html> has .is-loading, ProgressBar pins its fill at 0,
 * and removing the class lets the CSS transition run.
 *
 * Several scripts on a page call this, each from its own module script. The state lives in this
 * shared module, so only the first call adds the class: re-adding it after it was removed would
 * send the other bars back to 0 and fill them again.
 */
let state: "idle" | "loading" | "done" = "idle";

/** Runs a component's first render inside the load animation. Safe to call in any order. */
export function renderOnLoad(render: () => void): void {
    if (state === "idle") {
        state = "loading";
        const root = document.documentElement;
        root.classList.add("is-loading");
        requestAnimationFrame(() =>
            requestAnimationFrame(() => {
                root.classList.remove("is-loading");
                state = "done";
            })
        );
    }

    // When the load animation already ended, the bar was painted at 0, so this render still fills it.
    render();
}
