// Pure helpers for the chat example: when to follow new messages, and the unread label. No DOM access.

/**
 * Is the reader at the bottom of the thread, so a new message should scroll into view?
 * `remaining` is the distance in px from the bottom (scrollHeight - clientHeight - scrollTop). It wins when known:
 * on a long thread progressY >= 0.98 can still mean hundreds of pixels of unread history below the fold.
 * Without it, fall back to progressY from onScroll.
 */
export function shouldStick({ progressY = 0, remaining, tolerance = 24 } = {}) {
    if (Number.isFinite(remaining)) return remaining <= tolerance;
    return progressY >= 0.98;
}

/**
 * Next "following" state after a scroll event. Reaching the bottom always follows; scrolling up stops it.
 * Moving down short of the bottom keeps the previous state, so an eased scrollTo travelling down still follows.
 */
export function nextFollowing({ following, atBottom, y, lastY }) {
    if (atBottom) return true;
    if (y < lastY - 1) return false;
    return following;
}

export function unreadLabel(n) {
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n === 1) return '1 new message';
    return `${n > 99 ? '99+' : n} new messages`;
}
