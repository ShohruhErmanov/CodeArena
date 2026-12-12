/**
 * Pointer capture that never throws. Browsers reject capture for pointers that
 * already ended (fast taps, pointercancel during dispatch) or synthetic events;
 * the gesture still works without capture, just without off-element tracking.
 */
export function capturePointer(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // Pointer no longer active: nothing to capture.
  }
}

export function releasePointer(element: Element, pointerId: number): void {
  try {
    if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
  } catch {
    // Already released.
  }
}
