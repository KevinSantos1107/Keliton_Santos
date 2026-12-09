type Point = { x: number; y: number };

type FlipPageLike = {
  getElement: () => HTMLElement;
  getDensity: () => string;
  getDrawingDensity: () => string;
  getTemporaryCopy: () => FlipPageLike | null;
  newTemporaryCopy: () => FlipPageLike;
  hideTemporaryCopy: () => void;
  setArea: (area: Point[]) => void;
  setPosition: (pos: Point) => void;
  setAngle: (angle: number) => void;
  setHardAngle: (angle: number) => void;
  setHardDrawingAngle: (angle: number) => void;
  state: {
    angle: number;
    area: Point[];
    position: Point;
    hardAngle: number;
    hardDrawingAngle: number;
  };
};

type FlipCalcLike = {
  direction: number;
  calc: (pos: Point) => boolean;
  getFlippingClipArea: () => Point[];
  getBottomClipArea: () => Point[];
  getAngle: () => number;
  getActiveCorner: () => Point;
  getCorner: () => string;
  getDirection: () => number;
  getFlippingProgress: () => number;
};

type FlipControllerLike = {
  calc: FlipCalcLike | null;
  flippingPage: FlipPageLike | null;
  bottomPage: FlipPageLike | null;
  start: (globalPos: Point) => boolean;
  do: (pagePos: Point) => void;
  fold: (globalPos: Point) => void;
  reset: () => void;
};

type RenderLike = {
  direction: number;
  orientation: string;
  shadow: { progress: number } | null;
  rightPage: FlipPageLike | null;
  flippingPage: FlipPageLike | null;
  bottomPage: FlipPageLike | null;
  outerShadow: HTMLElement | null;
  innerShadow: HTMLElement | null;
  isSafari: () => boolean;
  getOrientation: () => string;
  getDirection: () => number;
  getRect: () => { left: number; top: number; width: number; height: number; pageWidth: number };
  getSettings: () => { startZIndex: number; drawShadow: boolean };
  convertToGlobal: (pos: Point, direction?: number) => Point;
  convertToPage: (pos: Point, direction?: number) => Point;
  startAnimation: (frames: Array<() => void>, duration: number, onAnimateEnd: () => void) => void;
  drawFrame: () => void;
  drawRightPage: () => void;
  drawBottomPage: () => void;
  drawOuterShadow: () => void;
  drawInnerShadow: () => void;
  clear: () => void;
  __mirroredPortraitBack?: boolean;
  __mirroredPortraitHardBack?: boolean;
  __patchedPortraitBack?: boolean;
};

type PageFlipLike = {
  getRender: () => RenderLike;
  getFlipController: () => FlipControllerLike;
  getPageCollection: () => {
    getBottomPage: (direction: number) => FlipPageLike;
  };
};

const FORWARD = 0;
const BACK = 1;

let verticalScrollUntil = 0;

export function markVerticalScroll(active: boolean): void {
  // Mantém uma janela curta após o touchend para bloquear o flip residual do page-flip
  verticalScrollUntil = active ? Number.MAX_SAFE_INTEGER : Date.now() + 180;
}

export function isVerticalScrollBlocked(): boolean {
  return Date.now() < verticalScrollUntil;
}

function rotatePoint(p: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: p.x * cos + p.y * sin,
    y: p.y * cos - p.x * sin,
  };
}

function mirrorPolygon(points: Array<Point | null>, width: number): string {
  const coords: string[] = [];
  for (const p of points) {
    if (!p) continue;
    coords.push(`${width - p.x}px ${p.y}px`);
  }
  return `polygon(${coords.join(", ")})`;
}

function mirrorShadowElement(el: HTMLElement | null, pageWidth: number): void {
  if (!el || el.style.display === "none") return;

  const shadowWidth = parseFloat(el.style.width) || 0;
  const originParts = el.style.transformOrigin.split(/\s+/);
  const originX = parseFloat(originParts[0] ?? "0") || 0;
  const originY = originParts[1] ?? "100px";

  const translateMatch = /translate3d\(\s*([-\d.eE+]+)px,\s*([-\d.eE+]+)px/.exec(
    el.style.transform,
  );
  const rotateMatch = /rotate\(\s*([-\d.eE+]+)rad\)/.exec(el.style.transform);
  if (translateMatch && rotateMatch) {
    const tx = parseFloat(translateMatch[1] ?? "0");
    const ty = parseFloat(translateMatch[2] ?? "0");
    const angle = parseFloat(rotateMatch[1] ?? "0");
    el.style.transformOrigin = `${shadowWidth - originX}px ${originY}`;
    el.style.transform = `translate3d(${pageWidth - tx - shadowWidth}px, ${ty}px, 0) rotate(${-angle}rad)`;
  }

  const style = el.style as CSSStyleDeclaration & { webkitClipPath?: string };
  const clip = style.clipPath || style.webkitClipPath;
  if (clip && clip.startsWith("polygon(")) {
    const inner = clip.slice("polygon(".length, -1);
    const mirrored = inner
      .split(",")
      .map((pair: string) => {
        const nums = pair.trim().split(/\s+/);
        const x = parseFloat(nums[0] ?? "0");
        const y = parseFloat(nums[1] ?? "0");
        return `${shadowWidth - x}px ${y}px`;
      })
      .join(", ");
    const poly = `polygon(${mirrored})`;
    style.clipPath = poly;
    style.webkitClipPath = poly;
  }

  const bg = el.style.backgroundImage || el.style.background;
  if (bg.includes("to left")) {
    const swapped = bg.replace("to left", "to right");
    if (el.style.backgroundImage) el.style.backgroundImage = swapped;
    else el.style.background = swapped;
  } else if (bg.includes("to right")) {
    const swapped = bg.replace("to right", "to left");
    if (el.style.backgroundImage) el.style.backgroundImage = swapped;
    else el.style.background = swapped;
  }
}

function drawMirroredBottomPage(render: RenderLike): void {
  const bottom = render.bottomPage;
  if (!bottom) return;

  const rect = render.getRect();
  const pageWidth = rect.pageWidth;
  const pageHeight = rect.height;
  const el = bottom.getElement();
  el.classList.remove("--simple");

  const polygon = mirrorPolygon(bottom.state.area, pageWidth);
  const pos = render.convertToGlobal(bottom.state.position, FORWARD);
  const transform =
    render.isSafari() && bottom.state.angle === 0
      ? `translate(${pos.x}px, ${pos.y}px)`
      : `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${bottom.state.angle}rad)`;

  el.style.cssText = `
    display: block;
    z-index: ${render.getSettings().startZIndex + 3};
    left: 0;
    top: 0;
    width: ${pageWidth}px;
    height: ${pageHeight}px;
    transform-origin: 0 0;
    clip-path: ${polygon};
    -webkit-clip-path: ${polygon};
    transform: ${transform};
  `;
}

function drawMirroredFlippingPage(render: RenderLike): void {
  const flipping = render.flippingPage;
  if (!flipping) return;

  const rect = render.getRect();
  const pageWidth = rect.pageWidth;
  const pageHeight = rect.height;
  const el = flipping.getElement();
  el.classList.remove("--simple");

  const pos = render.convertToGlobal(flipping.state.position, FORWARD);
  const rotatedLocal: Point[] = [];
  for (const p of flipping.state.area) {
    if (!p) continue;
    const rel = {
      x: p.x - flipping.state.position.x,
      y: p.y - flipping.state.position.y,
    };
    rotatedLocal.push(rotatePoint(rel, flipping.state.angle));
  }

  const polygon = mirrorPolygon(rotatedLocal, pageWidth);
  el.style.cssText = `
    display: block;
    z-index: ${render.getSettings().startZIndex + 5};
    left: 0;
    top: 0;
    width: ${pageWidth}px;
    height: ${pageHeight}px;
    transform-origin: ${pageWidth}px 0;
    clip-path: ${polygon};
    -webkit-clip-path: ${polygon};
    transform: translate3d(${-pos.x}px, ${pos.y}px, 0) rotate(${-flipping.state.angle}rad);
  `;
}

/**
 * Patches a `PageFlip` instance so that backward flips (`BACK`) in `portrait`
 * single-page mode mirror the exact `FORWARD` paper-curl and cover-swing
 * animations across the visible viewport without altering `landscape` mode.
 */
export function patchPortraitBackFlip(rawPageFlip: unknown): void {
  const pageFlip = rawPageFlip as PageFlipLike | null;
  if (!pageFlip) return;

  const render = pageFlip.getRender();
  const flipController = pageFlip.getFlipController();
  const pageCollection = pageFlip.getPageCollection();
  if (!render || !flipController || render.__patchedPortraitBack) return;

  render.__patchedPortraitBack = true;

  const origStart = flipController.start.bind(flipController);
  const origDo = flipController.do.bind(flipController);
  const origFold = flipController.fold.bind(flipController);
  const origReset = flipController.reset.bind(flipController);
  const origStartAnimation = render.startAnimation.bind(render);
  const origDrawFrame = render.drawFrame.bind(render);

  flipController.reset = function patchedReset() {
    render.__mirroredPortraitBack = false;
    render.__mirroredPortraitHardBack = false;
    origReset();
  };

  flipController.start = function patchedStart(globalPos: Point): boolean {
    const started = origStart(globalPos);
    if (!started) return false;

    if (render.getOrientation() === "portrait" && render.getDirection() === BACK && this.calc) {
      const prevPage = pageCollection.getBottomPage(BACK);
      if (prevPage && prevPage.getDensity() === "soft") {
        const rect = render.getRect();
        const FlipCalcCtor = this.calc.constructor as new (
          dir: number,
          corner: string,
          w: string,
          h: string,
        ) => FlipCalcLike;
        this.calc = new FlipCalcCtor(
          FORWARD,
          this.calc.getCorner(),
          rect.pageWidth.toString(10),
          rect.height.toString(10),
        );
        this.flippingPage = prevPage.newTemporaryCopy();
        this.bottomPage = prevPage;
        render.__mirroredPortraitBack = true;
        render.__mirroredPortraitHardBack = false;
      } else {
        render.__mirroredPortraitBack = false;
        render.__mirroredPortraitHardBack = true;
      }
    } else {
      render.__mirroredPortraitBack = false;
      render.__mirroredPortraitHardBack = false;
    }

    return true;
  };

  flipController.fold = function patchedFold(globalPos: Point): void {
    if (!render.__mirroredPortraitBack) {
      origFold(globalPos);
      return;
    }
    const rect = render.getRect();
    const mirroredGlobal = {
      x: rect.pageWidth - globalPos.x,
      y: globalPos.y,
    };
    this.do(render.convertToPage(mirroredGlobal, FORWARD));
  };

  flipController.do = function patchedDo(pagePos: Point): void {
    origDo(pagePos);
    if (render.__mirroredPortraitHardBack && this.calc && this.flippingPage) {
      const progress = this.calc.getFlippingProgress();
      this.flippingPage.setHardAngle((-90 * (100 - progress)) / 100);
      if (render.shadow) {
        render.shadow.progress = Math.min(100, progress);
      }
    }
  };

  render.startAnimation = function patchedStartAnimation(
    frames: Array<() => void>,
    duration: number,
    onAnimateEnd: () => void,
  ): void {
    const wasMirroredBack = !!render.__mirroredPortraitBack;
    origStartAnimation(frames, duration, () => {
      if (wasMirroredBack && flipController.calc) {
        flipController.calc.direction = BACK;
      }
      onAnimateEnd();
    });
  };

  render.drawFrame = function patchedDrawFrame(): void {
    if (!render.__mirroredPortraitBack) {
      origDrawFrame();
      return;
    }

    render.clear();
    render.drawRightPage();
    drawMirroredBottomPage(render);
    drawMirroredFlippingPage(render);

    if (render.shadow && render.flippingPage) {
      const prevDir = render.direction;
      render.direction = FORWARD;
      try {
        render.drawOuterShadow();
        render.drawInnerShadow();
      } finally {
        render.direction = prevDir;
      }
      const pageWidth = render.getRect().pageWidth;
      mirrorShadowElement(render.outerShadow, pageWidth);
      mirrorShadowElement(render.innerShadow, pageWidth);
    }
  };
}

type PortraitBookLike = {
  getRender: () => RenderLike & {
    setBottomPage: (p: null) => void;
    setFlippingPage: (p: null) => void;
    clearShadow: () => void;
    finishAnimation: () => void;
    convertToBook: (p: Point) => Point;
  };
  getFlipController: () => FlipControllerLike & Record<string, unknown>;
  getCurrentPageIndex: () => number;
  turnToPage: (page: number) => void;
  getPage: (i: number) => { getElement: () => HTMLElement; getDensity: () => string };
  flipPrev: (corner?: string) => void;
  flipNext: (corner?: string) => void;
  getPageCount: () => number;
  __portraitReverseBack?: boolean;
};

/**
 * In portrait (mobile, one visible page) the "previous page" turn is played as
 * the exact reverse of the forward turn: the previous page comes back from the
 * book's spine (left edge of the screen), ignoring the hidden second side.
 */
export function patchPortraitReverseBack(rawPageFlip: unknown): void {
  const pf = rawPageFlip as PortraitBookLike | null;
  if (!pf || pf.__portraitReverseBack) return;
  pf.__portraitReverseBack = true;

  const render = pf.getRender();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fc = pf.getFlipController() as any;
  const origFlipPrev = pf.flipPrev.bind(pf);
  const origFlip = fc.flip.bind(fc);

  let coverBusy = false;
  const closeHard = (cur: number, el: HTMLElement, curEl: HTMLElement): void => {
    coverBusy = true;
    const base = curEl.style.cssText;
    const baseTransform = curEl.style.transform || "";
    const duration = 800;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const angle = -90 * (1 - e);
      el.style.cssText = base;
      el.style.display = "block";
      el.style.zIndex = "999";
      el.style.clipPath = "none";
      el.style.transformOrigin = "0 50%";
      el.style.backfaceVisibility = "hidden";
      el.style.transform = `${baseTransform} perspective(2200px) rotateY(${angle}deg)`;
      el.style.boxShadow = `0 0 ${40 * (1 - e)}px rgba(0,0,0,${0.35 * (1 - e)})`;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.style.boxShadow = "";
        pf.turnToPage(cur - 1);
        coverBusy = false;
      }
    };
    requestAnimationFrame(step);
  };

  // Opening a hard cover in portrait: swing it open on its hinge at the spine,
  // the exact reverse of closeHard. The library's own hard flip in portrait
  // folds the cover inward on the very first open, before it has drawn it once.
  const openHard = (cur: number): void => {
    const el = pf.getPage(cur).getElement();
    coverBusy = true;
    const base = el.style.cssText;
    const baseTransform = el.style.transform || "";
    pf.turnToPage(cur + 1);
    // Mantém a capa visível no mesmo frame síncrono para evitar piscada antes do rAF
    el.style.cssText = base;
    el.style.display = "block";
    el.style.zIndex = "999";
    const duration = 800;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const angle = -90 * e;
      el.style.cssText = base;
      el.style.display = "block";
      el.style.zIndex = "999";
      el.style.clipPath = "none";
      el.style.transformOrigin = "0 50%";
      el.style.backfaceVisibility = "hidden";
      el.style.transform = `${baseTransform} perspective(2200px) rotateY(${angle}deg)`;
      el.style.boxShadow = `0 0 ${40 * e}px rgba(0,0,0,${0.35 * e})`;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.style.cssText = base;
        el.style.display = "none";
        pf.turnToPage(cur + 1);
        coverBusy = false;
      }
    };
    requestAnimationFrame(step);
  };

  const forwardFromHard = (): boolean => {
    const cur = pf.getCurrentPageIndex();
    if (cur >= pf.getPageCount() - 1) return false;
    if (pf.getPage(cur).getDensity() !== "hard") return false;
    if (coverBusy || fc.calc !== null) return true;
    openHard(cur);
    return true;
  };

  const origFlipNext = pf.flipNext.bind(pf);
  pf.flipNext = (corner = "top") => {
    if (isVerticalScrollBlocked()) return;
    if (render.getOrientation() === "portrait" && forwardFromHard()) return;
    origFlipNext(corner);
  };

  const reverseBack = (corner: string): void => {
    const cur = pf.getCurrentPageIndex();
    if (cur < 1) return;
    if (fc.calc !== null) render.finishAnimation();
    if (pf.getCurrentPageIndex() !== cur || coverBusy) return;

    // Hard cover: swing it closed on its hinge at the spine (left edge of the screen).
    const prevPage = pf.getPage(cur - 1);
    if (prevPage.getDensity() === "hard") {
      closeHard(cur, prevPage.getElement(), pf.getPage(cur).getElement());
      return;
    }

    // Show the previous page underneath, then replay its forward turn backwards.
    pf.turnToPage(cur - 1);
    const r = render.getRect();
    const startPos = { x: r.left + r.pageWidth * 2 - 10, y: corner === "bottom" ? r.height - 2 : 1 };
    if (!fc.start(startPos)) {
      pf.turnToPage(cur);
      return;
    }
    fc.setState("flipping");

    const rect = fc.getBoundsRect();
    const m = rect.height / 10;
    const isBottom = fc.calc.getCorner() === "bottom";
    const from = { x: -rect.pageWidth, y: isBottom ? rect.height : 0 };
    const to = { x: rect.pageWidth - m, y: isBottom ? rect.height - m : m };
    const steps = Math.max(1, Math.round(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
    const frames: Array<() => void> = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      frames.push(() => fc.do(p));
    }
    fc.calc.calc(from);
    render.startAnimation(frames, fc.getAnimationDuration(frames.length), () => {
      render.setBottomPage(null);
      render.setFlippingPage(null);
      render.clearShadow();
      fc.setState("read");
      fc.reset();
    });
  };

  pf.flipPrev = (corner = "top") => {
    if (isVerticalScrollBlocked()) return;
    if (render.getOrientation() !== "portrait") return origFlipPrev(corner);
    reverseBack(corner);
  };

  // Block page-flip touch/flip triggers while user is scrolling vertically
  const pfTouch = pf as PortraitBookLike & {
    startUserTouch?: (pos: Point) => void;
    userMove?: (pos: Point, isTouch: boolean) => void;
  };
  if (typeof pfTouch.startUserTouch === "function") {
    const origStartTouch = pfTouch.startUserTouch.bind(pf);
    pfTouch.startUserTouch = (pos: Point) => {
      if (isVerticalScrollBlocked()) return;
      origStartTouch(pos);
    };
  }
  if (typeof pfTouch.userMove === "function") {
    const origUserMove = pfTouch.userMove.bind(pf);
    pfTouch.userMove = (pos: Point, isTouch: boolean) => {
      if (isTouch && isVerticalScrollBlocked()) return;
      origUserMove(pos, isTouch);
    };
  }

  // Taps on the left side of the page in portrait use the same reversed turn.
  fc.flip = (globalPos: Point) => {
    if (isVerticalScrollBlocked()) return;
    if (render.getOrientation() === "portrait") {
      const bookPos = render.convertToBook(globalPos);
      if (fc.getDirectionByPoint(bookPos) === BACK) {
        reverseBack(bookPos.y >= render.getRect().height / 2 ? "bottom" : "top");
        return;
      }
      if (forwardFromHard()) return;
    }
    origFlip(globalPos);
  };
}
