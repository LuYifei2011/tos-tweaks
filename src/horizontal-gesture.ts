function usesHorizontalScroll(target: Element, root: HTMLElement) {
  if (target.closest('input, textarea, select, [contenteditable]')) return true;
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /^(auto|scroll)$/.test(getComputedStyle(el).overflowX)) return true;
    if (el === root) break;
  }
  return false;
}

// A trackpad keeps sending wheel events after lift-off. Look for new input
// inside that stream rather than waiting for all momentum to stop.
const idle = 64;
const threshold = 48;

export function watchHorizontalGesture(
  root: HTMLElement,
  navigate: (direction: 1 | -1) => void,
  shouldHandle: (event: WheelEvent) => boolean = () => true,
) {
  let last = -Infinity;
  let turn = -Infinity;
  let distance = 0;
  let direction: -1 | 0 | 1 = 0;
  let peak = 0;
  let low = 0;
  let decaySamples = 0;

  function wheel(event: WheelEvent) {
    const { deltaMode, deltaX, deltaY, target, timeStamp } = event;
    const gap = timeStamp - last;
    const horizontal = Math.abs(deltaX) > Math.abs(deltaY) * 1.2;
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        !(target instanceof Element) ||
        (!horizontal && (!direction || gap >= idle || Math.abs(deltaY) > 8)) ||
        !shouldHandle(event) || usesHorizontalScroll(target, root)) return;

    // Consume the initial horizontal movement before browser history starts.
    event.preventDefault();
    event.stopPropagation();
    if (!horizontal) return;
    const pixels = deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : deltaMode === WheelEvent.DOM_DELTA_PAGE ? root.clientWidth : 1;
    const dx = deltaX * pixels;
    const speed = Math.abs(dx);
    last = timeStamp;

    if (direction && gap < idle) {
      const opposite = Math.sign(dx) !== direction;
      // Ignore oscillation within one frame. A declining tail stays locked;
      // after a clear slowdown, renewed acceleration starts a fresh swipe.
      const renewed = decaySamples >= 2 && speed >= Math.max(low * 1.7, low + 4);
      if (timeStamp - turn < 16 || (opposite ? speed < 3 : !renewed)) {
        if (!opposite) {
          peak = Math.max(peak, speed);
          if (speed <= peak * .55) {
            low = decaySamples ? Math.min(low, speed) : speed;
            decaySamples++;
          } else decaySamples = 0;
        }
        return;
      }
    }
    if (direction || gap >= idle || Math.sign(dx) !== Math.sign(distance)) {
      direction = 0;
      distance = peak = decaySamples = 0;
    }
    distance += dx;
    peak = Math.max(peak, speed);
    if (Math.abs(distance) < threshold) return;
    turn = timeStamp;
    direction = distance > 0 ? 1 : -1;
    navigate(direction);
  }
  root.addEventListener('wheel', wheel, { capture: true, passive: false });
  return () => root.removeEventListener('wheel', wheel, true);
}
