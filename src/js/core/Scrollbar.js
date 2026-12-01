import defaults from './defaults.js';
import { hasOverflow, thumbSize, thumbOffset, scrollFromThumb, progress } from './geometry.js';

const instances = new WeakMap();

const clean = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));

const AXES = {
    y: { client: 'clientHeight', size: 'scrollHeight', pos: 'scrollTop', dim: 'height', move: 'translateY' },
    x: { client: 'clientWidth', size: 'scrollWidth', pos: 'scrollLeft', dim: 'width', move: 'translateX' },
};

export default class Scrollbar {
    constructor(options = {}) {
        this.options = { ...defaults, ...clean(options) };
        const { element, baseClass } = this.options;
        this.el = typeof element === 'string' ? document.querySelector(element) : element;
        if (!this.el) throw new Error('Scrollbar: element not found');
        this.scroller = this.el.querySelector(`.${baseClass}__content`);
        if (!this.scroller) throw new Error(`Scrollbar: missing .${baseClass}__content`);

        // Touch opt-out: inert instance (no DOM, no listeners, no callbacks); matchMedia is absent in jsdom/SSR.
        const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;
        this.active = !(this.options.disableTouch && coarse);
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
        this._disabled = false;
        this._drag = null;
        this._hideTimer = null;
        this._onScroll = () => {
            this._render();
            this._markActive();
            this._emitScroll();
        };
        this._onResize = () => this._render();
        this._onMove = (e) => this._dragMove(e);
        this._onUp = () => this._dragEnd();

        this._injectBaseStyle();
        this._start();
        if (typeof this.options.onInit === 'function') this.options.onInit(this.el);
    }

    // Scroller adapter: the only place that touches the scrolling element.
    // Later modes (page) can override these to use window/document.scrollingElement.
    _client(axis) { return this.scroller[AXES[axis].client]; }
    _size(axis) { return this.scroller[AXES[axis].size]; }
    _getPos(axis) { return this.scroller[AXES[axis].pos]; }
    _setPos(axis, v) { this.scroller[AXES[axis].pos] = v; }
    _scrollTarget() { return this.scroller; }

    _start() {
        if (this.options.mode === 'css') {
            this._applyCss();
            return;
        }
        this._build();
        this._bind();
        this._render();
    }

    // css mode: native bar stays visible; no tracks and no scroll listener, so onScroll never fires.
    _applyCss() {
        const { style, thumbColor, trackColor } = this.options;
        const s = this.scroller.style;
        if (!this._cssPrev) this._cssPrev = { width: s.scrollbarWidth, color: s.scrollbarColor };
        s.scrollbarWidth = style === 'thin' ? 'thin' : 'auto';
        // Both null: no inline color, so the stylesheet's CSS variables decide. Otherwise fill the missing one.
        s.scrollbarColor = thumbColor || trackColor
            ? `${thumbColor || 'var(--scrollbar-thumb, currentColor)'} ${trackColor || 'var(--scrollbar-track, transparent)'}`
            : this._cssPrev.color;
        this.el.setAttribute('data-scrollbar-css', '');
    }

    _restoreCss() {
        if (!this._cssPrev) return;
        this.scroller.style.scrollbarWidth = this._cssPrev.width;
        this.scroller.style.scrollbarColor = this._cssPrev.color;
        this._cssPrev = null;
        this.el.removeAttribute('data-scrollbar-css');
    }

    _axes() {
        const { axis } = this.options;
        return axis === 'both' ? ['y', 'x'] : [axis === 'x' ? 'x' : 'y'];
    }

    _injectBaseStyle() {
        const { baseClass } = this.options;
        if (document.head.querySelector(`style[data-scrollbar-base="${baseClass}"]`)) return;
        const b = `.${baseClass}`;
        const style = document.createElement('style');
        style.setAttribute('data-scrollbar-base', baseClass);
        style.textContent =
            `${b}{position:relative;overflow:hidden}` +
            `${b}__content{overflow:auto;height:100%}` +
            `${b}:not([data-scrollbar-disabled]):not([data-scrollbar-css]) ${b}__content{scrollbar-width:none}` +
            `${b}:not([data-scrollbar-disabled]):not([data-scrollbar-css]) ${b}__content::-webkit-scrollbar{display:none}` +
            `${b}__track--y,${b}__track--x{position:absolute}` +
            `${b}__track--y{top:0;right:0;bottom:0}` +
            `${b}__track--x{left:0;bottom:0;right:0}` +
            `${b}__thumb{position:absolute;top:0;left:0}` +
            `${b}__track--y ${b}__thumb{width:100%}` +
            `${b}__track--x ${b}__thumb{height:100%}`;
        document.head.appendChild(style);
    }

    _build() {
        const { baseClass } = this.options;
        this._axes().forEach((axis) => {
            const track = document.createElement('div');
            track.className = `${baseClass}__track--${axis}`;
            const thumb = document.createElement('div');
            thumb.className = `${baseClass}__thumb`;
            thumb.setAttribute('aria-hidden', 'true');
            thumb.addEventListener('pointerdown', (e) => this._dragStart(axis, thumb, e));
            track.appendChild(thumb);
            this.el.appendChild(track);
            this._tracks[axis] = { track, thumb };
        });
    }

    _bind() {
        this._bound = true;
        this._scrollTarget().addEventListener('scroll', this._onScroll, { passive: true });
        if (typeof ResizeObserver !== 'undefined') {
            this._ro = new ResizeObserver(this._onResize);
            this._ro.observe(this.el);
            this._ro.observe(this.scroller);
        } else if (typeof window !== 'undefined') {
            window.addEventListener('resize', this._onResize);
        }
    }

    _unbind() {
        if (!this._bound) return;
        this._bound = false;
        this._scrollTarget().removeEventListener('scroll', this._onScroll);
        if (this._ro) this._ro.disconnect();
        else if (typeof window !== 'undefined') window.removeEventListener('resize', this._onResize);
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
        const { activeClass, autoHideDelay } = this.options;
        this.el.classList.add(activeClass);
        clearTimeout(this._hideTimer);
        this._hideTimer = setTimeout(() => {
            this._hideTimer = null;
            this.el.classList.remove(activeClass);
        }, autoHideDelay);
    }

    _emitScroll() {
        const { onScroll } = this.options;
        if (typeof onScroll !== 'function') return;
        const pr = (axis) =>
            this._axes().includes(axis) ? progress(this._getPos(axis), this._client(axis), this._size(axis)) : 0;
        onScroll({ x: this._getPos('x'), y: this._getPos('y'), progressX: pr('x'), progressY: pr('y') }, this.el);
    }

    _dragStart(axis, thumb, e) {
        if (this._disabled || this._destroyed) return;
        this._dragEnd();
        const { len, ts } = this._metrics(axis);
        this._drag = {
            axis,
            start: axis === 'y' ? e.clientY : e.clientX,
            startScroll: this._getPos(axis),
            len,
            ts,
        };
        if (typeof thumb.setPointerCapture === 'function' && e.pointerId !== undefined) {
            try { thumb.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
        this.el.classList.add(this.options.draggingClass);
        document.addEventListener('pointermove', this._onMove);
        document.addEventListener('pointerup', this._onUp);
        document.addEventListener('pointercancel', this._onUp);
        if (e.cancelable) e.preventDefault();
    }

    _dragMove(e) {
        const d = this._drag;
        if (!d) return;
        const { axis } = d;
        const delta = (axis === 'y' ? e.clientY : e.clientX) - d.start;
        const { client, size } = this._metrics(axis);
        this._setPos(axis, scrollFromThumb(d.startScroll, delta, client, size, d.len, d.ts));
    }

    _dragEnd() {
        document.removeEventListener('pointermove', this._onMove);
        document.removeEventListener('pointerup', this._onUp);
        document.removeEventListener('pointercancel', this._onUp);
        if (this._drag) this.el.classList.remove(this.options.draggingClass);
        this._drag = null;
    }

    _teardown() {
        this._dragEnd();
        clearTimeout(this._hideTimer);
        this._hideTimer = null;
        this.el.classList.remove(this.options.activeClass);
        this._unbind();
        Object.values(this._tracks).forEach(({ track }) => track.remove());
        this._tracks = {};
        this._restoreCss();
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
        this._axes().forEach((axis) => {
            const { track, thumb } = this._tracks[axis];
            const client = this._client(axis);
            const size = this._size(axis);
            const overflow = hasOverflow(client, size);
            track.hidden = !overflow;
            const len = axis === 'y' ? track.clientHeight : track.clientWidth;
            const ts = thumbSize(client, size, len, minThumbSize);
            const off = thumbOffset(this._getPos(axis), client, size, len, ts);
            thumb.style[AXES[axis].dim] = `${ts}px`;
            thumb.style.transform = `${AXES[axis].move}(${off}px)`;
        });
    }

    update(newOptions = {}) {
        if (this._destroyed) return;
        const prevAxis = this.options.axis;
        const prevMode = this.options.mode;
        this.options = { ...this.options, ...clean(newOptions) };
        if (this._disabled) return;
        if (this.options.mode !== prevMode) {
            this._teardown();
            this._start();
            return;
        }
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
        if (typeof this.options.onDestroy === 'function') this.options.onDestroy(this.el);
    }
}
