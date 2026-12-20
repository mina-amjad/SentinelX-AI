import { useEffect, useRef } from "react";
import BinaryField from "../BinaryField";
import GlobeBackdrop from "./GlobeBackdrop";

export default function GlobeScene() {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const strands = Array.from(scene.querySelectorAll<HTMLElement>(".binary-field span"));
    const hot = new Set<HTMLElement>();
    let frame = 0;
    let pointer: {x:number; y:number} | null = null;

    function resetStrand(strand: HTMLElement) {
      strand.style.removeProperty("--shift");
      strand.style.removeProperty("--lean");
      strand.style.removeProperty("--heat");
      hot.delete(strand);
    }

    function paint() {
      frame = 0;
      if (!pointer || !scene) return;
      const radius = Math.min(120, Math.max(72, scene.clientWidth * .12));
      // Measure together, before writing any styles. Use the visible span of
      // each column so a pointer near either end still reaches its digits.
      const boxes = strands.map(strand => strand.getBoundingClientRect());
      strands.forEach((strand, i) => {
        const box = boxes[i];
        const dx = (box.left + box.right) / 2 - pointer!.x;
        const dy = Math.max(box.top - pointer!.y, pointer!.y - box.bottom, 0);
        const strength = Math.max(0, 1 - Math.hypot(dx,dy)/radius);
        if (!strength) {
          if (hot.has(strand)) resetStrand(strand);
          return;
        }
        const side = Math.max(-1, Math.min(1, dx/24));
        hot.add(strand);
        strand.style.setProperty("--heat",strength.toFixed(2));
        strand.style.setProperty("--shift",`${(side*strength*5).toFixed(1)}px`);
        strand.style.setProperty("--lean",`${(side*strength*2).toFixed(1)}deg`);
      });
    }
    function track(event: PointerEvent) {
      if (!event.isPrimary) return;
      pointer = {x:event.clientX, y:event.clientY};
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function clear() {
      pointer = null;
      cancelAnimationFrame(frame);
      frame = 0;
      hot.forEach(resetStrand);
    }
    function release(event: PointerEvent) {
      if (event.pointerType !== "mouse") clear();
    }

    scene.addEventListener("pointermove",track);
    scene.addEventListener("pointerdown",track);
    scene.addEventListener("pointerup",release);
    scene.addEventListener("pointerleave",clear);
    scene.addEventListener("pointercancel",clear);
    window.addEventListener("blur",clear);
    window.addEventListener("scroll",clear,true);
    return () => {
      clear();
      scene.removeEventListener("pointermove",track);
      scene.removeEventListener("pointerdown",track);
      scene.removeEventListener("pointerup",release);
      scene.removeEventListener("pointerleave",clear);
      scene.removeEventListener("pointercancel",clear);
      window.removeEventListener("blur",clear);
      window.removeEventListener("scroll",clear,true);
    };
  }, []);

  return (
    <div ref={sceneRef} className="sx-globe-scene" aria-hidden="true">
      <BinaryField dense/>
      <div className="sx-earth"><GlobeBackdrop/></div>
    </div>
  );
}
