/**
 * Matches a touch screen as the main input, for `auto` modes that suit fingers: a coarse primary
 * pointer, or one that can't hover. Firefox for Android reports a fine pointer for a touchscreen
 * that also lists a stylus source, but no hover.
 */
export const TOUCH_POINTER_QUERY = '(pointer: coarse), (hover: none)';
