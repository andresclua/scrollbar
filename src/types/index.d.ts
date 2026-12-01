export interface ScrollbarPosition {
    /** Horizontal scroll offset in px. */
    x: number;
    /** Vertical scroll offset in px. */
    y: number;
    /** Horizontal progress, 0 to 1. */
    progressX: number;
    /** Vertical progress, 0 to 1. */
    progressY: number;
}

export interface ScrollbarOptions {
    /** Container (selector or element). 'body' or document.body enables page mode. */
    element: string | HTMLElement;
    /** 'native' hides the native bar and draws a thumb, 'css' only styles the native bar, 'simulated' adds smooth wheel scrolling. Default 'native'. */
    mode?: 'native' | 'css' | 'simulated';
    /** Scroll axis to decorate. Default 'y'. */
    axis?: 'y' | 'x' | 'both';
    /** Visual variant (needs style.css). Default 'pill'. */
    style?: 'pill' | 'thin' | 'rail';
    /** Fade the bar out when idle. Default false. */
    autoHide?: boolean;
    /** Milliseconds of inactivity before the bar hides. Default 800. */
    autoHideDelay?: number;
    /** Bar width in px (sets --scrollbar-width inline); null leaves the size to the CSS variable. Default 8. */
    width?: number | null;
    /** Minimum thumb length in px. Default 32. */
    minThumbSize?: number;
    /** Thumb color; null uses the --scrollbar-thumb CSS variable. Default null. */
    thumbColor?: string | null;
    /** Track color; null uses the --scrollbar-track CSS variable. Default null. */
    trackColor?: string | null;
    /** Smoothing factor from 0 to 1 for simulated wheel scrolling and animated scrollTo in every mode. Default 0.1. */
    lerp?: number;
    /** Skip initialization on coarse-pointer (touch) devices. Default true. */
    disableTouch?: boolean;
    /** Base BEM class of the container. Default 'c--scrollbar-a'. */
    baseClass?: string;
    /** Class added to the container while scrolling. Default 'c--scrollbar-a--is-active'. */
    activeClass?: string;
    /** Class added to the container while dragging the thumb. Default 'c--scrollbar-a--is-dragging'. */
    draggingClass?: string;
    /** Called after initialization. */
    onInit?: ((el: HTMLElement) => void) | null;
    /** Called on every scroll with the position and progress. */
    onScroll?: ((position: ScrollbarPosition, el: HTMLElement) => void) | null;
    /** Called after destroy(). */
    onDestroy?: ((el: HTMLElement) => void) | null;
}

export default class Scrollbar {
    constructor(options: ScrollbarOptions);
    /** False when the instance is inert (touch device with disableTouch). */
    readonly active: boolean;
    /** Merge new options and re-render. */
    update(newOptions?: Partial<ScrollbarOptions>): void;
    /** Scroll to a position in px, optionally animated with lerp. */
    scrollTo(position?: { x?: number; y?: number }, smooth?: boolean): void;
    /** Remove tracks and listeners and restore the native bar, keeping the instance. */
    disable(): void;
    /** Re-enable after disable(). */
    enable(): void;
    /** Tear everything down and fire onDestroy. */
    destroy(): void;
}
