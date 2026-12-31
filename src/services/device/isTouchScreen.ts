/** Whether fingers are the main way to point, as on a phone. See also useIsPhone. */
export const isTouchScreen = () => window.matchMedia('(pointer: coarse)').matches
