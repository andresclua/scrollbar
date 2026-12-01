const FIELDS = [['x', 'x'], ['y', 'y'], ['progressX', 'progress x'], ['progressY', 'progress y']];

const format = {
    x: (v) => String(Math.round(v || 0)),
    y: (v) => String(Math.round(v || 0)),
    progressX: (v) => `${Math.round((v || 0) * 100)}%`,
    progressY: (v) => `${Math.round((v || 0) * 100)}%`,
};

// Builds a live readout inside `el` and returns an updater to pass as a Scrollbar `onScroll`.
export function mountHud(el) {
    if (!el) return () => {};
    el.textContent = '';
    el.classList.add('c--hud-a');
    const out = {};
    for (const [key, label] of FIELDS) {
        const row = document.createElement('div');
        row.className = 'c--hud-a__row';
        const dt = document.createElement('span');
        dt.className = 'c--hud-a__label';
        dt.textContent = label;
        const dd = document.createElement('span');
        dd.className = 'c--hud-a__value';
        dd.dataset.hud = key;
        dd.textContent = format[key](0);
        row.append(dt, dd);
        el.append(row);
        out[key] = dd;
    }
    return (position) => {
        if (!position) return;
        for (const [key] of FIELDS) out[key].textContent = format[key](position[key]);
    };
}
