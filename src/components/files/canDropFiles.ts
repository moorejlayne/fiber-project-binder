/** Whether files can be dragged here from elsewhere. A phone has no way to do that. */
export const canDropFiles = () => !window.matchMedia('(pointer: coarse)').matches
