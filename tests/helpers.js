const define = (el, prop, value) =>
    Object.defineProperty(el, prop, { configurable: true, get: () => value });

export const mockLayout = (el, { clientHeight = 0, scrollHeight = 0, clientWidth = 0, scrollWidth = 0 } = {}) => {
    define(el, 'clientHeight', clientHeight);
    define(el, 'scrollHeight', scrollHeight);
    define(el, 'clientWidth', clientWidth);
    define(el, 'scrollWidth', scrollWidth);
};

// Patches clientHeight/clientWidth for elements whose class contains "__track". Returns a restore fn.
export const mockTrackLength = (len) => {
    const proto = HTMLElement.prototype;
    const saved = {};
    ['clientHeight', 'clientWidth'].forEach((p) => {
        saved[p] = Object.getOwnPropertyDescriptor(proto, p);
        Object.defineProperty(proto, p, {
            configurable: true,
            get() {
                return String(this.className).includes('__track') ? len : saved[p] ? saved[p].get.call(this) : 0;
            },
        });
    });
    return () => {
        ['clientHeight', 'clientWidth'].forEach((p) => {
            if (saved[p]) Object.defineProperty(proto, p, saved[p]);
            else delete proto[p];
        });
    };
};
