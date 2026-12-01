const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const hasOverflow = (client, size) => size > client + 1;

export const thumbSize = (client, size, track, min) => {
    if (size <= 0 || !hasOverflow(client, size)) return 0;
    return Math.min(track, Math.max(min, (track * client) / size));
};

export const thumbOffset = (scroll, client, size, track, thumb) => {
    if (!hasOverflow(client, size)) return 0;
    const max = Math.max(0, track - thumb);
    return clamp((scroll / (size - client)) * max, 0, max);
};

export const scrollFromThumb = (startScroll, delta, client, size, track, thumb) => {
    if (track <= thumb) return startScroll;
    const max = Math.max(0, size - client);
    return clamp(startScroll + (delta / (track - thumb)) * max, 0, max);
};

export const progress = (scroll, client, size) => {
    if (!hasOverflow(client, size)) return 0;
    return clamp(scroll / (size - client), 0, 1);
};
