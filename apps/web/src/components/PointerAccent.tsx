import { useEffect, useRef } from "react";

const surfaces = "a[href],button,input,select,textarea,[role=button],.card,.cursor-pointer,.cipher-input,.cipher-shell,.sx-search";

export default function PointerAccent() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = ref.current;
    if (!line) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending: PointerEvent | null = null;
    let frame = 0;

    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      pending = null;
      line!.style.opacity = "0";
    }

    function paint() {
      frame = 0;
      if (!pending || !line) return;
      const {clientX:x, clientY:y, target} = pending;
      const surface = target instanceof Element ? target.closest(surfaces) : null;
      const box = surface?.getBoundingClientRect();
      // Over open space the accent stays on the page edge, clear of the content.
      let start = 0, end = document.documentElement.clientWidth, edge = 1, vertical = false;
      if (box && surface?.isConnected && box.width >= 20 && box.height >= 12) {
        const left = x-box.left, right = box.right-x, top = y-box.top, bottom = box.bottom-y;
        vertical = Math.min(left,right) < Math.min(top,bottom);
        start = vertical ? box.top : box.left;
        end = vertical ? box.bottom : box.right;
        edge = vertical ? (left < right ? box.left+1 : box.right-2) : (top < bottom ? box.top+1 : box.bottom-2);
      }
      const length = Math.max(0,Math.min(64, end-start-8));
      const along = Math.min(end-length-4, Math.max(start+4, (vertical ? y : x)-length/2));
      line.style.width = length + "px";
      line.style.transform = vertical
        ? `translate3d(${edge}px,${along}px,0) rotate(90deg)`
        : `translate3d(${along}px,${edge}px,0)`;
      line.style.opacity = "1";
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches) { hide(); return; }
      pending = event;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    document.addEventListener("pointermove",move,{passive:true});
    document.documentElement.addEventListener("pointerleave",hide);
    document.addEventListener("scroll",hide,true);
    document.addEventListener("keydown",hide);
    window.addEventListener("blur",hide);
    window.addEventListener("resize",hide);
    motion.addEventListener("change",hide);
    return () => {
      hide();
      document.removeEventListener("pointermove",move);
      document.documentElement.removeEventListener("pointerleave",hide);
      document.removeEventListener("scroll",hide,true);
      document.removeEventListener("keydown",hide);
      window.removeEventListener("blur",hide);
      window.removeEventListener("resize",hide);
      motion.removeEventListener("change",hide);
    };
  }, []);

  return <div className="pointer-accent" aria-hidden="true" ref={ref}/>;
}
