import { useCallback } from "react";

interface CardBox {
  start: number;
  end: number;
  height: number;
}

// CSS Grid still owns columns, spans and row breaks. Lift cards into unused
// space without letting a later card start higher than an earlier one.
export function homeGridLifts(cards: CardBox[], gap: number): number[] {
  let rowTop = 0;
  let rowBottom = 0;
  let previousTop = 0;
  const bottoms: number[] = [];
  const lifts: number[] = [];
  let rowStart = 0;
  cards.forEach(({ start, end, height }, index) => {
    if (index && start < cards[index - 1].end) {
      // A full-width card (e.g. the week overview on a wall) has to wait
      // for both columns. Restore alignment where lifting the preceding
      // cards would only move empty space to the other side of a card.
      if (start <= cards[rowStart].start && end >= cards[index - 1].end) {
        let nextLift = 0;
        for (let i = index - 1; i >= rowStart; i--) {
          const needed = Math.ceil(rowTop + cards[i].height - rowBottom);
          lifts[i] = Math.min(lifts[i], Math.max(nextLift, needed));
          nextLift = lifts[i];
          bottoms[i] = rowTop - lifts[i] + cards[i].height;
        }
      }
      previousTop = rowTop - lifts[index - 1];
      rowStart = index;
      rowTop = rowBottom + gap;
      rowBottom = rowTop;
      previousTop += gap;
    }
    let top = previousTop;
    for (let i = 0; i < index; i++) {
      if (cards[i].end > start && cards[i].start < end) {
        top = Math.max(top, bottoms[i] + gap);
      }
    }
    // Keep near-aligned headers on one baseline. Round towards the native
    // position so a fractional pixel never cuts into the gutter.
    const lift = rowTop - top >= gap ? Math.floor(rowTop - top) : 0;
    previousTop = rowTop - lift;
    bottoms.push(previousTop + height);
    rowBottom = Math.max(rowBottom, previousTop + height);
    lifts.push(lift);
  });
  return lifts;
}

// Observe the actual grid children: a loading placeholder can be replaced,
// a widget can return null, and one setting can produce several child cards.
export function useHomeGrid() {
  return useCallback((grid: HTMLElement | null) => {
    if (!grid || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const layout = () => {
      const cards = Array.from(grid.children).filter((node): node is HTMLElement =>
        node instanceof HTMLElement && node.offsetParent === grid && node.offsetHeight > 0
      );
      // Entrance transforms affect getBoundingClientRect, not layout offsets.
      const style = getComputedStyle(grid);
      const rtl = style.direction === "rtl";
      const boxes = cards.map(card => {
        const width = card.offsetWidth;
        const start = rtl ? grid.clientWidth - card.offsetLeft - width : card.offsetLeft;
        return { start, end: start + width, height: parseFloat(getComputedStyle(card).height) };
      });
      const lifts = homeGridLifts(boxes, parseFloat(style.rowGap));
      cards.forEach((card, i) => {
        const margin = lifts[i] ? `-${lifts[i]}px` : "";
        if (card.style.marginTop !== margin) card.style.marginTop = margin;
      });
    };
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    });
    const observe = () => {
      resize.disconnect();
      resize.observe(grid);
      for (const card of grid.children) resize.observe(card);
      layout();
    };
    const changes = new MutationObserver(observe);
    changes.observe(grid, { childList: true });
    observe();
    return () => {
      changes.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
}
