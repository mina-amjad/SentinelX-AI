import { useEffect, useRef } from "react";
import coastlines from "./coastlines.json";
import landBands from "./land-bands.json";

// Latitude bands sampled from Natural Earth's public-domain 1:110m land polygons.
const rad = Math.PI / 180;
type Vector = readonly [number, number, number];
function vector(lat: number, lon: number): Vector {
  const c = Math.cos(lat * rad);
  return [c * Math.sin(lon * rad), Math.sin(lat * rad), c * Math.cos(lon * rad)];
}
const land: Vector[] = [];
landBands.forEach((bands, row) => {
  const lat = row - 83;
  const spacing = 1 / Math.cos(lat * rad);
  bands.forEach(([west, east]) => {
    for (let lon = Math.ceil(west / spacing) * spacing; lon < east; lon += spacing)
      land.push(vector(lat, lon));
  });
});
// Geographic outlines and graticule are projected together with the surface dots.
const shores = coastlines.map(ring => ring.map(([lon, lat]) => vector(lat, lon)));
const graticule = [
  ...Array.from({length: 12}, (_, col) => Array.from({length: 61}, (_, i) => vector(-90 + i*3, col*30))),
  ...Array.from({length: 5}, (_, row) => Array.from({length: 121}, (_, i) => vector(-60 + row*30, i*3))),
];
// Illustrative network routes. Telemetry does not supply geographic coordinates.
const hubs = [
  [40,-74], [38,-122], [-23,-46], [51,0], [30,31], [6,3], [36,140],
  [19,73], [-33,151], [20,-99], [43,-79], [26,-80], [5,-74],
  [-34,-58], [49,2], [1,104], [-26,28], [37,127], [25,55], [60,25],
];
const links = [
  [0,1],[2,0],[0,3],[9,0],[1,6],[2,5],[3,4],[3,7],[4,5],[5,7],[6,8],[7,8],
  [10,1],[11,10],[12,11],[13,12],[2,13],[9,1],[0,14],[3,19],[14,4],[19,18],
  [4,18],[18,7],[7,15],[15,8],[6,17],[17,15],[16,5],[2,16],[16,18],[12,9],
  [11,2],[10,3],[1,17],[14,5],
];
const steps = 64;
const routes = links.map(([a,b], index) => {
  const start = vector(hubs[a][0],hubs[a][1]);
  const end = vector(hubs[b][0],hubs[b][1]);
  const lift = .035 + .062 * Math.hypot(start[0]-end[0],start[1]-end[1],start[2]-end[2]);
  const path = Array.from({length:steps+1}, (_,i):Vector => {
    const t=i/steps, x=start[0]*(1-t)+end[0]*t, y=start[1]*(1-t)+end[1]*t, z=start[2]*(1-t)+end[2]*t;
    const scale=(1+lift*Math.sin(t*Math.PI))/Math.hypot(x,y,z);
    return [x*scale,y*scale,z*scale];
  });
  return { path, period: 1300 + (index * 179) % 800, phase: (index * .381966) % 1 };
});

type PointerPosition = {x:number; y:number};
function nearestRoute(paths: Vector[][], pointer: PointerPosition, previous: number) {
  let best = -1;
  let minDistance = 10;
  paths.forEach((path, index) => {
    for (let i = 1; i < path.length; i++) {
      const [ax,ay,az] = path[i-1];
      const [bx,by,bz] = path[i];
      if (az <= 0 || bz <= 0) continue;
      const dx = bx-ax, dy = by-ay;
      const t = Math.max(0,Math.min(1,((pointer.x-ax)*dx+(pointer.y-ay)*dy)/(dx*dx+dy*dy || 1)));
      // Give the current route a small advantage where several paths cross.
      const distance = Math.hypot(pointer.x-ax-t*dx,pointer.y-ay-t*dy) - (index===previous ? 2 : 0);
      if (distance < minDistance) { minDistance = distance; best = index; }
    }
  });
  return best;
}

function drawTraffic(ctx: CanvasRenderingContext2D, points: Vector[], index: number, elapsed: number, heat: number) {
  const route = routes[index];
  const progress = (elapsed/route.period + route.phase) % 1;
  const red = Math.round(76-16*heat), green = Math.round(231-114*heat), blue = Math.round(232+23*heat);
  const tint = `rgb(${red},${green},${blue})`;
  ctx.save();
  ctx.strokeStyle = tint;
  ctx.lineWidth = .95+1.5*heat;
  ctx.globalAlpha = .51+.45*heat;
  ctx.beginPath();
  points.forEach(([x,y,z],i) => {
    if (z<=0) return;
    if (i && points[i-1][2]>0) ctx.lineTo(x,y); else ctx.moveTo(x,y);
  });
  ctx.stroke();

  // A fading wake and two packets make direction visible even on short arcs.
  for (const phase of [progress, (progress+.5)%1]) {
    const position = phase*steps;
    const head = Math.floor(position);
    const [x,y,z] = points[head];
    const next = points[head+1];
    if (z<=0 || next[2]<=0) continue;
    const headX = x+(next[0]-x)*(position-head);
    const headY = y+(next[1]-y)*(position-head);
    ctx.lineWidth = 1.6+heat;
    for (let back=0; back<6 && head>=back; back++) {
      const from=points[head-back], to=points[head-back+1];
      if (from[2]<=0 || to[2]<=0) break;
      ctx.globalAlpha = (1-back/6)*.88;
      ctx.beginPath(); ctx.moveTo(from[0],from[1]); ctx.lineTo(back?to[0]:headX,back?to[1]:headY); ctx.stroke();
    }
    ctx.globalAlpha=.22; ctx.fillStyle=tint;
    ctx.beginPath(); ctx.arc(headX,headY,3.6+heat,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=1;
    ctx.fillStyle=heat>.55 ? "#dbe9ff" : "#c1ffff";
    ctx.beginPath(); ctx.arc(headX,headY,1.55+heat*.5,0,Math.PI*2); ctx.fill();
  }

  const [x,y,z] = points[steps];
  if (z>0) {
    ctx.fillStyle=tint; ctx.globalAlpha=.9;
    ctx.beginPath(); ctx.arc(x,y,2+heat,0,Math.PI*2); ctx.fill();
    const wave = (2*progress)%1;
    ctx.globalAlpha = (1-wave)*(.36+.55*heat);
    ctx.lineWidth=1+heat*.65;
    ctx.beginPath(); ctx.arc(x,y,2+wave*(5+6*heat),0,Math.PI*2); ctx.stroke();
  }
  ctx.restore();
}

export default function GlobeBackdrop() {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;
    if (!canvas) return;
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, size=0, elapsed=0, last=0, visible=true;
    let pointer: PointerPosition | null = null;
    let active = -1;
    let rotation = 1.10;
    const heat = new Float32Array(routes.length);
    function draw(now:number) {
      if(!ctx || !canvas || !size) return;
      const dt = last ? Math.min(80,now-last) : 0;
      if (!motion.matches) {
        elapsed += dt;
        rotation -= dt*(active >= 0 ? .000014 : .000068);
      }
      last=now;
      const r=size*0.399, mid=size/2, angle=rotation;
      const sin=Math.sin(angle), cos=Math.cos(angle), tilt=0.25;
      function project([x,y,z]:Vector): Vector {
        const depth=z*cos-x*sin;
        return [mid+r*(x*cos+z*sin),mid-r*(y*Math.cos(tilt)-depth*Math.sin(tilt)),depth*Math.cos(tilt)+y*Math.sin(tilt)];
      }
      ctx.clearRect(0,0,size,size);
      const halo=ctx.createRadialGradient(mid,mid,r*.86,mid,mid,r*1.22);
      halo.addColorStop(0,"transparent"); halo.addColorStop(.39,"rgba(54,212,238,.20)"); halo.addColorStop(1,"transparent");
      ctx.fillStyle=halo;ctx.fillRect(0,0,size,size);
      const sea=ctx.createRadialGradient(mid-r*.53,mid-r*.4,r*.04,mid,mid,r);
      sea.addColorStop(0,"#164455"); sea.addColorStop(.63,"#061e2c"); sea.addColorStop(.90,"#06141c"); sea.addColorStop(1,"#257381");
      ctx.beginPath();ctx.arc(mid,mid,r,0,2*Math.PI);ctx.fillStyle=sea;ctx.fill();ctx.strokeStyle="#51d9df";ctx.lineWidth=1;ctx.stroke();
      function strokeSurface(paths: Vector[][], ink: string, width: number) {
        if (!ctx) return;
        ctx.beginPath();
        for (const path of paths) {
          let drawing = false;
          for (const point of path) {
            const [x,y,depth] = project(point);
            if (depth < 0) { drawing = false; continue; }
            if (drawing) ctx.lineTo(x,y); else ctx.moveTo(x,y);
            drawing = true;
          }
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      strokeSurface(graticule, "rgba(86,199,222,.19)", .65);
      strokeSurface(shores, "rgba(122,246,242,.52)", .72);
      // A thin mesh above the surface gives the network its angular silhouette.
      ctx.strokeStyle="rgba(82,220,232,.32)";
      ctx.lineWidth=.85;
      const rings=[-60,-30,0,30,60].map((latitude,row)=>
        Array.from({length:12},(_,i)=>{
          const [x,y,z]=vector(latitude,i*30+row%2*15);
          return project([x*1.095,y*1.095,z*1.095]);
        }));
      function connect(a:Vector,b:Vector){
        if(!ctx || a[2]<-.08 || b[2]<-.08) return;
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
      }
      rings.forEach((ring,row)=>ring.forEach((point,i)=>{
        connect(point,ring[(i+1)%ring.length]);
        if(row>0)connect(point,rings[row-1][i]);
        if(point[2]>.1){
          ctx.fillStyle="rgba(143,248,255,.82)";
          ctx.fillRect(point[0]-1,point[1]-1,2,2);
        }
      }));
      ctx.fillStyle="#91ffff";
      for(const dot of land){
        const [x,y,z]=project(dot); if(z<=0)continue;
        ctx.globalAlpha=.32+.64*z;
        const side=Math.max(.6,r*.0052)*(0.65+.35*z);
        ctx.fillRect(x,y,side,side);
      }
      ctx.globalAlpha=1;
      const light = ctx.createLinearGradient(mid-r,mid-r,mid+r,mid+r);
      light.addColorStop(0,"#bbffff"); light.addColorStop(.32,"rgba(56,219,239,.18)");
      light.addColorStop(.75,"rgba(71,179,207,.12)"); light.addColorStop(1,"#459eac");
      ctx.beginPath(); ctx.arc(mid,mid,r+.6,0,Math.PI*2);
      ctx.strokeStyle=light; ctx.lineWidth=1.7; ctx.stroke();
      const projected = routes.map(route=>route.path.map(project));
      const selected = pointer ? nearestRoute(projected,pointer,active) : -1;
      if (selected !== active) {
        active=selected;
        canvas.style.cursor=active >= 0 ? "crosshair" : "";
      }
      const blend = motion.matches ? 1 : 1-Math.exp(-dt/115);
      projected.forEach((path,index)=>{
        heat[index] += ((index===active ? 1 : 0)-heat[index])*blend;
        if (index!==active) drawTraffic(ctx,path,index,elapsed,heat[index]);
      });
      if (active>=0) drawTraffic(ctx,projected[active],active,elapsed,heat[active]);
    }
    function move(event: PointerEvent) {
      const bounds = canvas!.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointer = { x:(event.clientX-bounds.left)*size/bounds.width, y:(event.clientY-bounds.top)*size/bounds.height };
      if (motion.matches) draw(performance.now());
    }
    function leave() {
      pointer=null;
      if (motion.matches) draw(performance.now());
    }
    canvas.addEventListener("pointermove",move);
    canvas.addEventListener("pointerdown",move);
    canvas.addEventListener("pointerleave",leave);
    canvas.addEventListener("pointercancel",leave);
    function tick(now:number){if(now-last>=32)draw(now);frame=requestAnimationFrame(tick);}
    function resume(){cancelAnimationFrame(frame);last=0;draw(performance.now());if(visible&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);}
    function resize(){
      size=canvas!.clientWidth;const dpr=Math.min(2,window.devicePixelRatio||1);
      canvas!.width=canvas!.height=Math.round(size*dpr);ctx!.setTransform(dpr,0,0,dpr,0,0);resume();
    }
    const resizeObserver=new ResizeObserver(resize); resizeObserver.observe(canvas);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();});observer.observe(canvas);
    motion.addEventListener("change",resume);document.addEventListener("visibilitychange",resume);resize();
    return ()=>{
      canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerdown",move);
      canvas.removeEventListener("pointerleave",leave);canvas.removeEventListener("pointercancel",leave);
      cancelAnimationFrame(frame);observer.disconnect();resizeObserver.disconnect();motion.removeEventListener("change",resume);document.removeEventListener("visibilitychange",resume);};
  },[]);
  return <canvas ref={ref} className="sx-planet" aria-hidden="true" />;
}
