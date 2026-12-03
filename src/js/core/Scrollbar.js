import '../../scss/style.scss';
import defaults from './defaults.js';
import { hasOverflow, thumbSize, thumbOffset, scrollFromThumb, progress } from './geometry.js';

const instances = new WeakMap();

// True when <head> already holds the style injected for the library (the marker attribute carries the fixed value).
const hasStyle = (attr, value) => [...document.head.querySelectorAll(`style[${attr}]`)].some((n) => n.getAttribute(attr) === value);

// User callbacks must not corrupt the instance: a throw is reported asynchronously instead of propagating.
const call = (fn, ...args) => {
    if (typeof fn !== 'function') return;
    try {
        fn(...args);
    } catch (e) {
        if (typeof reportError === 'function') reportError(e);
        else setTimeout(() => { throw e; });
    }
};

const clean = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));

// Page mode: one shared hide-native-bar sheet, reference-counted across page instances.
const pageHide = { node: null, count: 0 };

// Variant modifiers: primary is the base look and carries no class.
const VARIANTS = ['secondary', 'tertiary'];
// The 2.0 style values and their 3.0 names: named in the warning only, never mapped (an unknown value renders as primary).
const RENAMED = { pill: 'primary', thin: 'secondary', rail: 'tertiary' };
const warnStyle = (style) => {
    if (style === 'primary' || VARIANTS.includes(style)) return;
    const hint = Object.prototype.hasOwnProperty.call(RENAMED, style)
        ? `"${style}" is the 2.0 name, use "${RENAMED[style]}"`
        : 'expected "primary", "secondary" or "tertiary"';
    console.warn(`Scrollbar: unknown style "${style}" (${hint}); rendering as "primary".`);
};

const AXES = {
    y: { client: 'clientHeight', size: 'scrollHeight', pos: 'scrollTop', dim: 'height', move: 'translateY' },
    x: { client: 'clientWidth', size: 'scrollWidth', pos: 'scrollLeft', dim: 'width', move: 'translateX' },
};

export default class Scrollbar {
    constructor(options = {}) {
        this.options = { ...defaults, ...clean(options) };
        const { element } = this.options;
        this.el = typeof element === 'string' ? document.querySelector(element) : element;
        if (!this.el) throw new Error('Scrollbar: element not found');
        // html is treated as body: hooks, classes and overlays must share one element, and one instance per page.
        if (this.el === document.documentElement && document.body) this.el = document.body;
        // Page mode: this.el is body (classes, hooks and callbacks go there); the scroller is the document's.
        this.page = this.el === document.body || this.el === document.documentElement;
        this.scroller = this.page
            ? document.scrollingElement || document.documentElement
            : this.el.querySelector('.scrollbar__content');
        if (!this.scroller) throw new Error('Scrollbar: missing .scrollbar__content');
        warnStyle(this.options.style);

        // Touch opt-out: inert instance (no DOM, no listeners, no callbacks); matchMedia is absent in jsdom/SSR.
        const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;
        this.active = !(this.options.disableTouch && coarse);
        this._injectLayoutStyle();
        if (!this.active) {
            this._destroyed = true;
            return;
        }

        const previous = instances.get(this.el);
        if (previous) previous.destroy();
        instances.set(this.el, this);
        this.el.removeAttribute('data-scrollbar-disabled');

        this._destroyed = false;
        this._tracks = {};
        this._cssPrev = null;
        this._vars = {};
        this._disabled = false;
        this._drag = null;
        this._hideTimer = null;
        this._onScroll = () => {
            if (this._raf !== null && this._external()) this._cancelAnim();
            this._render();
            this._markActive();
            this._emitScroll();
        };
        this._onResize = () => this._render();
        this._onWheel = (e) => this._wheel(e);
        this._raf = null;
        this._target = {};
        this._onMove = (e) => this._dragMove(e);
        this._onUp = () => this._dragEnd();

        this._injectBaseStyle();
        this._start();
        call(this.options.onInit, this.el);
    }

    // Scroller adapter: the only place that touches the scrolling element.
    // Page mode reads document.scrollingElement, writes through window.scrollTo and listens on window.
    _client(axis) { return this.scroller[AXES[axis].client]; }
    _size(axis) { return this.scroller[AXES[axis].size]; }
    _getPos(axis) { return this.scroller[AXES[axis].pos]; }
    // Writes are always instant: a scroller with scroll-behavior: smooth would otherwise animate every write.
    _setPos(axis, v) {
        const to = { [axis === 'y' ? 'top' : 'left']: v, behavior: 'instant' };
        if (this.page) window.scrollTo(to);
        else if (typeof this.scroller.scrollTo === 'function') this.scroller.scrollTo(to);
        else this.scroller[AXES[axis].pos] = v;
    }
    _scrollTarget() { return this.page ? window : this.scroller; }
    _host() { return this.page ? document.body : this.el; }
    _cssTarget() { return this.page ? document.documentElement : this.scroller; }

    _hideNative() {
        if (this._pageHidden) return;
        if (!pageHide.node || !pageHide.node.isConnected) {
            const node = document.createElement('style');
            node.setAttribute('data-scrollbar-page', '');
            node.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}';
            document.head.appendChild(node);
            pageHide.node = node;
            pageHide.count = 0;
        }
        pageHide.count++;
        this._pageHidden = pageHide.node;
    }

    _showNative() {
        const node = this._pageHidden;
        if (!node) return;
        this._pageHidden = null;
        if (pageHide.node !== node) return;
        if (--pageHide.count <= 0) {
            node.remove();
            pageHide.node = null;
            pageHide.count = 0;
        }
    }

    // Style hooks for style.css: the init marker, the variant modifier, data attributes and inline CSS variables (colors only when set).
    _applyHooks() {
        const { style, autoHide, width, thumbColor, trackColor } = this.options;
        const s = this.el.style;
        this.el.setAttribute('data-scrollbar-init', '');
        VARIANTS.forEach((v) => this.el.classList.toggle(`scrollbar--${v}`, v === style));
        if (autoHide) this.el.setAttribute('data-scrollbar-autohide', 'true');
        else this.el.removeAttribute('data-scrollbar-autohide');
        [['--scrollbar-width', width == null ? null : `${width}px`], ['--scrollbar-thumb', thumbColor], ['--scrollbar-track', trackColor]]
            .forEach(([k, v]) => this._setVar(k, v));
    }

    // Sets an inline CSS variable, snapshotting the developer's own inline value the first time; a null value restores
    // that snapshot. Variables the instance never set are not touched, so "null = the CSS variable decides" holds.
    _setVar(k, v) {
        const s = this.el.style;
        if (v) {
            if (!(k in this._vars)) this._vars[k] = [s.getPropertyValue(k), s.getPropertyPriority(k)];
            s.setProperty(k, v);
        } else if (k in this._vars) {
            const [prev, priority] = this._vars[k];
            delete this._vars[k];
            if (prev) s.setProperty(k, prev, priority);
            else s.removeProperty(k);
        }
    }

    _clearHooks() {
        VARIANTS.forEach((v) => this.el.classList.remove(`scrollbar--${v}`));
        ['data-scrollbar-init', 'data-scrollbar-autohide', 'data-scrollbar-both'].forEach((a) => this.el.removeAttribute(a));
        ['--scrollbar-width', '--scrollbar-thumb', '--scrollbar-track'].forEach((k) => this._setVar(k, null));
    }

    _start() {
        this._applyHooks();
        if (this.options.mode === 'css') {
            this._applyCss();
            return;
        }
        if (this.page) this._hideNative();
        this._build();
        this._bind();
        this._render();
    }

    // css mode: native bar stays visible; no tracks and no scroll listener, so onScroll never fires.
    _applyCss() {
        const { style, thumbColor, trackColor } = this.options;
        const s = this._cssTarget().style;
        if (!this._cssPrev) this._cssPrev = { width: s.scrollbarWidth, color: s.scrollbarColor };
        s.scrollbarWidth = style === 'secondary' ? 'thin' : 'auto';
        // Both null: no inline color, so the stylesheet's CSS variables decide. Otherwise fill the missing one.
        s.scrollbarColor = thumbColor || trackColor
            ? `${thumbColor || 'var(--scrollbar-thumb, currentColor)'} ${trackColor || 'var(--scrollbar-track, transparent)'}`
            : this._cssPrev.color;
        this.el.setAttribute('data-scrollbar-css', '');
    }

    _restoreCss() {
        if (!this._cssPrev) return;
        this._cssTarget().style.scrollbarWidth = this._cssPrev.width;
        this._cssTarget().style.scrollbarColor = this._cssPrev.color;
        this._cssPrev = null;
        this.el.removeAttribute('data-scrollbar-css');
    }

    _axes() {
        const { axis } = this.options;
        return axis === 'both' ? ['y', 'x'] : [axis === 'x' ? 'x' : 'y'];
    }

    // Layout-only rules (no bar hiding): injected for every container instance, including inert touch ones.
    _injectLayoutStyle() {
        if (this.page || hasStyle('data-scrollbar-layout', 'scrollbar')) return;
        const style = document.createElement('style');
        style.setAttribute('data-scrollbar-layout', 'scrollbar');
        // :where() keeps these at zero specificity so any developer rule on the same classes wins. The flex column
        // lets __content fill a container sized with height OR max-height (height:100% alone needs a definite height).
        style.textContent =
            ':where(.scrollbar){position:relative;overflow:hidden;display:flex;flex-direction:column}' +
            ':where(.scrollbar__content){flex:1 1 auto;min-height:0;height:100%;overflow:auto}';
        document.head.appendChild(style);
    }

    _injectBaseStyle() {
        if (hasStyle('data-scrollbar-base', 'scrollbar')) return;
        const style = document.createElement('style');
        style.setAttribute('data-scrollbar-base', 'scrollbar');
        style.textContent =
            // Keyed on data-scrollbar-init (set only while an instance is active) with a child combinator, so
            // uninstantiated, disabled, destroyed, css-mode and nested containers keep their native bar.
            '.scrollbar[data-scrollbar-init]:not([data-scrollbar-css])>.scrollbar__content{scrollbar-width:none}' +
            '.scrollbar[data-scrollbar-init]:not([data-scrollbar-css])>.scrollbar__content::-webkit-scrollbar{display:none}' +
            // Tracks are always direct children of the host (container or body) carrying data-scrollbar-init: the
            // :where() ties every rule to the library's own tracks at zero extra specificity, so a foreign
            // .scrollbar__wrapper or .scrollbar__item elsewhere on the page gets none of these declarations.
            ':where([data-scrollbar-init])>.scrollbar__wrapper{position:absolute}' +
            ':where([data-scrollbar-init])>.scrollbar__wrapper--y{top:0;right:0;bottom:0}' +
            ':where([data-scrollbar-init])>.scrollbar__wrapper--x{left:0;bottom:0;right:0}' +
            '[data-scrollbar-both]>.scrollbar__wrapper--y{bottom:calc(var(--scrollbar-width,8px) + 4px)}' +
            '[data-scrollbar-both]>.scrollbar__wrapper--x{right:calc(var(--scrollbar-width,8px) + 4px)}' +
            ':where([data-scrollbar-init])>.scrollbar__wrapper--page{position:fixed;z-index:2147483000}' +
            ':where([data-scrollbar-init]>.scrollbar__wrapper)>.scrollbar__item{position:absolute;top:0;left:0;touch-action:none}' +
            ':where([data-scrollbar-init])>.scrollbar__wrapper--y .scrollbar__item{width:100%}' +
            ':where([data-scrollbar-init])>.scrollbar__wrapper--x .scrollbar__item{height:100%}';
        document.head.appendChild(style);
    }

    _build() {
        this._axes().forEach((axis) => {
            const track = document.createElement('div');
            track.className = `scrollbar__wrapper scrollbar__wrapper--${axis}${this.page ? ' scrollbar__wrapper--page' : ''}`;
            const thumb = document.createElement('div');
            thumb.className = 'scrollbar__item';
            thumb.setAttribute('aria-hidden', 'true');
            thumb.addEventListener('pointerdown', (e) => this._dragStart(axis, thumb, e));
            track.appendChild(thumb);
            this._host().appendChild(track);
            this._tracks[axis] = { track, thumb };
        });
    }

    _bind() {
        this._bound = true;
        this._scrollTarget().addEventListener('scroll', this._onScroll, { passive: true });
        if (this.options.mode === 'simulated') {
            this._wheelBound = true;
            this._scrollTarget().addEventListener('wheel', this._onWheel, { passive: false });
        }
        if (typeof ResizeObserver !== 'undefined') {
            this._ro = new ResizeObserver(this._onResize);
            const watched = this.page ? [document.documentElement, document.body] : [this.el, this.scroller];
            watched.forEach((n) => this._ro.observe(n));
        }
        // Page mode always listens to window resize; containers only without ResizeObserver.
        if (this.page || !this._ro) {
            this._winResize = true;
            window.addEventListener('resize', this._onResize);
        }
    }

    _unbind() {
        if (!this._bound) return;
        this._bound = false;
        this._scrollTarget().removeEventListener('scroll', this._onScroll);
        if (this._wheelBound) {
            this._wheelBound = false;
            this._scrollTarget().removeEventListener('wheel', this._onWheel);
        }
        if (this._ro) this._ro.disconnect();
        if (this._winResize) window.removeEventListener('resize', this._onResize);
        this._winResize = false;
        this._ro = null;
    }

    _metrics(axis) {
        const { track } = this._tracks[axis];
        const client = this._client(axis);
        const size = this._size(axis);
        const len = axis === 'y' ? track.clientHeight : track.clientWidth;
        return { client, size, len, ts: thumbSize(client, size, len, this.options.minThumbSize) };
    }

    _markActive() {
        const { autoHideDelay } = this.options;
        this.el.classList.add('scrollbar--is-scrolling');
        clearTimeout(this._hideTimer);
        this._hideTimer = setTimeout(() => {
            this._hideTimer = null;
            this.el.classList.remove('scrollbar--is-scrolling');
        }, autoHideDelay);
    }

    _emitScroll() {
        const { onScroll } = this.options;
        if (typeof onScroll !== 'function') return;
        const pr = (axis) =>
            this._axes().includes(axis) ? progress(this._getPos(axis), this._client(axis), this._size(axis)) : 0;
        call(onScroll, { x: this._getPos('x'), y: this._getPos('y'), progressX: pr('x'), progressY: pr('y') }, this.el);
    }

    _dragStart(axis, thumb, e) {
        if (this._disabled || this._destroyed) return;
        // Primary button only (touch and pen contact report 0): a right/middle press opens menus that swallow pointerup.
        if (e.button) return;
        this._dragEnd();
        this._cancelAnim();
        const { len, ts } = this._metrics(axis);
        this._drag = {
            axis,
            thumb,
            start: axis === 'y' ? e.clientY : e.clientX,
            startScroll: this._getPos(axis),
            len,
            ts,
        };
        if (typeof thumb.setPointerCapture === 'function' && e.pointerId !== undefined) {
            try { thumb.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
        thumb.addEventListener('lostpointercapture', this._onUp);
        this.el.classList.add('scrollbar--is-active');
        document.addEventListener('pointermove', this._onMove);
        document.addEventListener('pointerup', this._onUp);
        document.addEventListener('pointercancel', this._onUp);
        if (e.cancelable) e.preventDefault();
    }

    _dragMove(e) {
        const d = this._drag;
        if (!d) return;
        // No button held: the pointerup never reached us (context menu, lost focus), so the drag is over.
        if (e.buttons === 0) return this._dragEnd();
        const { axis } = d;
        const delta = (axis === 'y' ? e.clientY : e.clientX) - d.start;
        const { client, size } = this._metrics(axis);
        this._setPos(axis, scrollFromThumb(d.startScroll, delta, client, size, d.len, d.ts));
    }

    _dragEnd() {
        document.removeEventListener('pointermove', this._onMove);
        document.removeEventListener('pointerup', this._onUp);
        document.removeEventListener('pointercancel', this._onUp);
        if (this._drag) {
            this._drag.thumb.removeEventListener('lostpointercapture', this._onUp);
            this.el.classList.remove('scrollbar--is-active');
        }
        this._drag = null;
    }

    _max(axis) { return Math.max(0, this._size(axis) - this._client(axis)); }

    _clamp(axis, v) { return Math.min(this._max(axis), Math.max(0, v)); }

    _cancelAnim() {
        if (this._raf !== null) cancelAnimationFrame(this._raf);
        this._raf = null;
        this._target = {};
    }

    // Idle: reseed targets from the real position (keyboard/drag/anchor may have moved it).
    _seed() {
        if (this._raf !== null) return;
        this._target = { x: this._getPos('x'), y: this._getPos('y') };
        this._written = { ...this._target };
    }

    // True when the position moved away from where the loop last left it (keyboard, anchor, native scroll).
    _external() {
        return Object.keys(this._target).some((axis) => Math.abs(this._getPos(axis) - this._written[axis]) > 1.5);
    }

    _animate() {
        if (this._raf !== null) return;
        this._raf = requestAnimationFrame(() => this._tick());
    }

    _tick() {
        this._raf = null;
        if (this._destroyed) return;
        const l = this.options.lerp;
        const lerp = l > 0 && l <= 1 ? l : 0.1;
        let moving = false;
        Object.keys(this._target).forEach((axis) => {
            const pos = this._getPos(axis);
            // Re-clamp: content may have shrunk mid-animation, which would otherwise stall the loop short of the target.
            const t = (this._target[axis] = this._clamp(axis, this._target[axis]));
            const diff = t - pos;
            if (Math.abs(diff) <= 0.5) {
                this._setPos(axis, t);
                this._written[axis] = this._getPos(axis);
                return;
            }
            // At least 1px per frame so integer-rounding browsers cannot stall short of the target.
            const step = diff * lerp;
            this._setPos(axis, pos + (Math.abs(step) < 1 ? Math.sign(diff) * Math.min(1, Math.abs(diff)) : step));
            const now = (this._written[axis] = this._getPos(axis));
            // No progress: the browser clamped short of the target (fractional max at some zoom/DPR). Settle here.
            if (Math.abs(now - pos) < 0.01) return;
            moving = true;
        });
        if (moving) this._animate();
        else this._target = {};
    }

    // Page mode: true when the browser would not hand this wheel to the page: the wheel started inside a modal
    // dialog, or inside a nested scroller that still has room in that direction or that blocks chaining
    // (overscroll-behavior contain/none on the wheel's axis).
    _nestedCanScroll(e) {
        if (!(e.target instanceof Element)) return false;
        let modal;
        try {
            modal = e.target.closest('dialog:modal');
        } catch (err) {
            modal = e.target.closest('dialog[open]');
        }
        if (modal) return true;
        const scrolls = (v) => v === 'auto' || v === 'scroll' || v === 'overlay';
        const blocks = (v) => v === 'contain' || v === 'none';
        const stops = (n, dy, dx) => {
            const cs = getComputedStyle(n);
            if (dy && scrolls(cs.overflowY || cs.overflow)) {
                if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
                if (hasOverflow(n.clientHeight, n.scrollHeight) && blocks(cs.overscrollBehaviorY || cs.overscrollBehavior)) return true;
            }
            if (dx && scrolls(cs.overflowX || cs.overflow)) {
                if (dx > 0 ? n.scrollLeft + n.clientWidth < n.scrollWidth - 1 : n.scrollLeft > 0) return true;
                if (hasOverflow(n.clientWidth, n.scrollWidth) && blocks(cs.overscrollBehaviorX || cs.overscrollBehavior)) return true;
            }
            return false;
        };
        for (let n = e.target; n instanceof Element && n !== document.body && n !== document.documentElement; n = n.parentElement) {
            if (stops(n, e.deltaY, e.deltaX)) return true;
        }
        return false;
    }

    // Page mode: true when a modal/drawer library locked the page on this axis (overflow hidden or clip on html or
    // body). window.scrollTo would still move such a page, so the wheel must be left to the browser.
    _locked(axis) {
        const prop = axis === 'y' ? 'overflowY' : 'overflowX';
        return [document.documentElement, document.body].some((n) => {
            if (!n) return false;
            const cs = getComputedStyle(n);
            const v = cs[prop] || cs.overflow;
            return v === 'hidden' || v === 'clip';
        });
    }

    _wheel(e) {
        if (this._destroyed || this._disabled || e.ctrlKey || e.defaultPrevented) return;
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
        if (this.page && this._nestedCanScroll(e)) return;
        this._seed();
        let changed = false;
        this._axes().forEach((axis) => {
            // deltaMode 1 = lines (40px), 2 = pages (the visible size of the axis), 0 = pixels.
            const mult = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? this._client(axis) : 1;
            const d = (axis === 'y' ? e.deltaY : e.deltaX) * mult;
            if (!Number.isFinite(d) || d === 0) return;
            if (this.page && this._locked(axis)) return;
            const next = this._clamp(axis, this._target[axis] + d);
            if (next === this._target[axis]) return;
            this._target[axis] = next;
            changed = true;
        });
        if (!changed) return;
        if (e.cancelable) e.preventDefault();
        this._animate();
    }

    scrollTo({ x, y } = {}, smooth = false) {
        if (this._destroyed || this._disabled) return;
        const wanted = { x, y };
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) smooth = false;
        if (!smooth) {
            this._cancelAnim();
            ['x', 'y'].forEach((axis) => {
                if (Number.isFinite(wanted[axis])) this._setPos(axis, this._clamp(axis, wanted[axis]));
            });
            return;
        }
        this._seed();
        let any = false;
        ['x', 'y'].forEach((axis) => {
            if (!Number.isFinite(wanted[axis])) return;
            this._target[axis] = this._clamp(axis, wanted[axis]);
            any = true;
        });
        if (any) this._animate();
    }

    _teardown() {
        this._cancelAnim();
        this._dragEnd();
        clearTimeout(this._hideTimer);
        this._hideTimer = null;
        this.el.classList.remove('scrollbar--is-scrolling');
        this._unbind();
        Object.values(this._tracks).forEach(({ track }) => track.remove());
        this._tracks = {};
        this._restoreCss();
        this._clearHooks();
        this._showNative();
    }

    disable() {
        if (this._destroyed || this._disabled) return;
        this._disabled = true;
        this._teardown();
        this.el.setAttribute('data-scrollbar-disabled', '');
    }

    enable() {
        if (this._destroyed || !this._disabled) return;
        this._disabled = false;
        this.el.removeAttribute('data-scrollbar-disabled');
        this._start();
    }

    _render() {
        if (this._destroyed || this.options.mode === 'css') return;
        const { minThumbSize } = this.options;
        const shown = {};
        // Decide visibility and the corner inset first: the inset changes the track lengths measured below.
        this._axes().forEach((axis) => {
            shown[axis] = hasOverflow(this._client(axis), this._size(axis));
            this._tracks[axis].track.hidden = !shown[axis];
        });
        if (shown.x && shown.y) this.el.setAttribute('data-scrollbar-both', 'true');
        else this.el.removeAttribute('data-scrollbar-both');
        this._axes().forEach((axis) => {
            const { track, thumb } = this._tracks[axis];
            const client = this._client(axis);
            const size = this._size(axis);
            const len = axis === 'y' ? track.clientHeight : track.clientWidth;
            const ts = thumbSize(client, size, len, minThumbSize);
            const off = thumbOffset(this._getPos(axis), client, size, len, ts);
            thumb.style[AXES[axis].dim] = `${ts}px`;
            thumb.style.transform = `${AXES[axis].move}(${off}px)`;
        });
    }

    update(newOptions = {}) {
        if (this._destroyed) return;
        const prev = this.options;
        // element is fixed at construction (the scroller and tracks depend on it).
        const { element, ...rest } = clean(newOptions);
        if ('style' in rest) warnStyle(rest.style);
        this.options = { ...prev, ...rest };
        const prevAxis = prev.axis;
        const prevMode = prev.mode;
        if (this._disabled) return;
        if (this.options.mode !== prevMode) {
            this._teardown();
            this._start();
            return;
        }
        this._applyHooks();
        if (this.options.mode === 'css') {
            this._applyCss();
            return;
        }
        if (this.options.axis !== prevAxis) {
            Object.values(this._tracks).forEach(({ track }) => track.remove());
            this._tracks = {};
            this._build();
        }
        this._render();
    }

    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        this._teardown();
        this.el.setAttribute('data-scrollbar-disabled', '');
        if (instances.get(this.el) === this) instances.delete(this.el);
        call(this.options.onDestroy, this.el);
    }
}
