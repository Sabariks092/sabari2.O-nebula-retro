/**
 * Tiny shared state between DOM sections and the WebGL world (same JS bundle,
 * so a plain mutable object is enough; the render loop reads it every frame).
 */
export const worldStore = {
  work: {
    /** 0..1 how "engaged" the work carousel is (fades the globe into close-up). */
    engage: 0,
    /** Float card index the ring should face, e.g. 2.4 = between card 2 and 3. */
    index: 0,
  },
  /** Extra ring rotation from dragging (radians). */
  drag: 0,
};
