import defaults from './defaults.js';
import { hasOverflow, thumbSize, thumbOffset } from './geometry.js';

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

        const previous = instances.get(this.el);
        if (previous) previous.destroy();
        instances.set(this.el, this);

        this._destroyed = false;
        this._tracks = {};
        this._onScroll = () => this._render();
        this._onResize = () => this._render();

        this._injectBaseStyle();
        this._build();
        this._bind();
        this._render();
    }

    // Scroller adapter: the only place that touches the scrolling element.
    // Later modes (page) can override these to use window/document.scrollingElement.
    _client(axis) { return this.scroller[AXES[axis].client]; }
    _size(axis) { return this.scroller[AXES[axis].size]; }
    _getPos(axis) { return this.scroller[AXES[axis].pos]; }
    _setPos(axis, v) { this.scroller[AXES[axis].pos] = v; }
    _scrollTarget() { return this.scroller; }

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
            `${b}:not([data-scrollbar-disabled]) ${b}__content{scrollbar-width:none}` +
            `${b}:not([data-scrollbar-disabled]) ${b}__content::-webkit-scrollbar{display:none}` +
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
            track.appendChild(thumb);
            this.el.appendChild(track);
            this._tracks[axis] = { track, thumb };
        });
    }

    _bind() {
        this._scrollTarget().addEventListener('scroll', this._onScroll, { passive: true });
        if (typeof ResizeObserver !== 'undefined') {
            this._ro = new ResizeObserver(this._onResize);
            this._ro.observe(this.el);
            this._ro.observe(this.scroller);
        } else if (typeof window !== 'undefined') {
            window.addEventListener('resize', this._onResize);
        }
    }

    _render() {
        if (this._destroyed) return;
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
        this.options = { ...this.options, ...clean(newOptions) };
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
        this._scrollTarget().removeEventListener('scroll', this._onScroll);
        if (this._ro) this._ro.disconnect();
        else if (typeof window !== 'undefined') window.removeEventListener('resize', this._onResize);
        Object.values(this._tracks).forEach(({ track }) => track.remove());
        this._tracks = {};
        if (instances.get(this.el) === this) instances.delete(this.el);
    }
}
