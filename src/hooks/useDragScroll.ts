import { useEffect, useRef } from 'react';

/**
 * Lets desktop mouse users drag a horizontally scrolling strip (e.g. hourly
 * forecast). Touch scrolling remains native. Clicks are preserved unless the
 * pointer actually dragged.
 */
export function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let isDown = false;
    let moved = false;
    let startX = 0;
    let startScroll = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      isDown = true;
      moved = false;
      startX = event.clientX;
      startScroll = element.scrollLeft;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!isDown) return;
      const delta = event.clientX - startX;
      if (Math.abs(delta) > 4) {
        moved = true;
        element.classList.add('is-dragging');
      }
      if (moved) element.scrollLeft = startScroll - delta;
    };

    const finish = () => {
      if (!isDown) return;
      isDown = false;
      element.classList.remove('is-dragging');
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!moved) return;
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    };

    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    element.addEventListener('click', onClickCapture, true);
    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      element.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  return ref;
}
