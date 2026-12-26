import * as React from 'react';

import { cn } from '@/lib/utils';

/*
 * Flow: the slowly moving abstract colour field that is Sunroom's memorable
 * thing. Use it on one or two surfaces per screen at most; everything else
 * stays flat.
 *
 * It degrades to a still page: a CSS gradient sits underneath and stays if
 * WebGL is missing, under prefers-reduced-motion a single frame is drawn, and
 * it pauses when scrolled away or the tab is hidden.
 */

const PALETTES = {
  hero: ['#fbf4e6', '#f6d2c0', '#c9e4d4', '#ee9166'],
  sage: ['#dcebe1', '#f3f6e6', '#a9d3ba', '#f2d9a0'],
  terra: ['#f7dfd3', '#fbf1e2', '#f0b89c', '#f2d9a0'],
  brass: ['#f8ecd0', '#fbf4e6', '#efd39a', '#f6d2c0'],
  indigo: ['#e2e4fa', '#f4f4fd', '#b9bff0', '#f6d2c0'],
  blue: ['#d9e8f7', '#f1f7fc', '#a5cbee', '#f2d9a0'],
  ink: ['#16130f', '#3a2a22', '#274436', '#c96442'],
} as const;

type FlowPalette = keyof typeof PALETTES;

/** Four colours as #rrggbb: the ground, its second tone, the wash over them, and the glow. */
type FlowColors = readonly [string, string, string, string];

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float boost;
uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=uv; p.x*=r.x/r.y;
  float tt=t*.045;
  vec2 q=vec2(fbm(p*1.25+tt),fbm(p*1.25+vec2(5.2,1.3)-tt));
  vec2 w=vec2(fbm(p*1.1+2.6*q+vec2(1.7,9.2)+tt*.8),fbm(p*1.1+2.6*q+vec2(8.3,2.8)-tt*.6));
  float f=fbm(p*.9+2.8*w+(m-.5)*.5);
  vec3 c=mix(c0,c1,smoothstep(.25,.7,f));
  c=mix(c,c2,smoothstep(.38,.82,w.x)*.9);
  c=mix(c,c3,smoothstep(.5,.9,q.y*w.y*2.4+boost*.25)*(.5+boost*.45));
  c+=(hash(gl_FragCoord.xy+fract(t))-.5)*.03;
  gl_FragColor=vec4(c,1.);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** The CSS fallback: the same colours as soft radial washes. */
function fallback([base, a, b, c]: FlowColors): React.CSSProperties {
  return {
    background: `radial-gradient(120% 90% at 15% 10%, ${a}, transparent 60%), radial-gradient(90% 80% at 90% 30%, ${b}, transparent 65%), radial-gradient(80% 90% at 55% 100%, ${c}, transparent 60%), ${base}`,
  };
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

/** Paints the field into `canvas`; returns how to recolour and how to stop it, or null without WebGL. */
function paint(host: HTMLElement, canvas: HTMLCanvasElement, colors: FlowColors, surging: React.RefObject<boolean>) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  let goal = colors.map(rgb);
  let shown = goal;
  const pour = () => shown.forEach((c, i) => gl.uniform3fv(u('c' + i), c));
  pour();

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The field is soft, so it is drawn small and stretched: cheap on any GPU.
  const SCALE = 0.4;
  const resize = () => {
    const b = host.getBoundingClientRect();
    canvas.width = Math.max(2, Math.round(b.width * SCALE));
    canvas.height = Math.max(2, Math.round(b.height * SCALE));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('r'), canvas.width, canvas.height);
  };

  // It leans gently toward the pointer.
  let mx = 0.5;
  let my = 0.5;
  let tx = 0.5;
  let ty = 0.5;
  const onMove = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    tx = (e.clientX - b.left) / b.width;
    ty = 1 - (e.clientY - b.top) / b.height;
  };

  let boost = 0;
  const offset = Math.random() * 100;
  const draw = (now: number) => {
    if (shown !== goal) {
      // New colours seep in over about a second; a field that stands still takes them at once.
      const near = shown.map((c, i) => c.map((v, j) => v + ((goal[i]?.[j] ?? v) - v) * 0.06));
      const there = !running || near.every((c, i) => c.every((v, j) => Math.abs(v - (goal[i]?.[j] ?? v)) < 0.002));
      shown = there ? goal : near;
      pour();
    }
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;
    boost += ((surging.current ? 1 : 0) - boost) * 0.06;
    gl.uniform1f(u('t'), offset + (now / 1000) * (1 + boost * 3));
    gl.uniform2f(u('m'), mx, my);
    gl.uniform1f(u('boost'), boost);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let running = false;
  let visible = true;
  let raf = 0;
  const loop = (now: number) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const sync = () => {
    const should = !still && visible && !document.hidden;
    if (should && !running) {
      running = true;
      raf = requestAnimationFrame(loop);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };

  resize();
  draw(performance.now());
  const ro = new ResizeObserver(() => {
    resize();
    if (!running) draw(performance.now());
  });
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    sync();
  });
  io.observe(host);
  host.addEventListener('pointermove', onMove);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    recolour: (next: FlowColors) => {
      goal = next.map(rgb);
      if (!running) draw(performance.now());
    },
    stop: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', sync);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

function Flow({
  palette = 'hero',
  colors,
  surging = false,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  /** The colours that drift through the field: one of the ready sets. */
  palette?: FlowPalette;
  /** Four colours of your own (#rrggbb) in place of a palette. Keep them light if ink text lies on them. */
  colors?: FlowColors;
  /** Intensify the field, e.g. while a file is held over a drop zone. */
  surging?: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const surgingRef = React.useRef(surging);
  const [live, setLive] = React.useState(false);
  const field: FlowColors = colors ?? PALETTES[palette];
  // The colours as one text: a new array of the same colours is no change.
  const mix = field.join(' ');
  const mixRef = React.useRef(mix);
  const painted = React.useRef<ReturnType<typeof paint>>(null);

  React.useEffect(() => {
    surgingRef.current = surging;
  }, [surging]);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    try {
      painted.current = paint(host, canvas, mixRef.current.split(' ') as unknown as FlowColors, surgingRef);
    } catch {
      painted.current = null; // the CSS gradient stays
    }
    setLive(Boolean(painted.current));
    return () => {
      painted.current?.stop();
      painted.current = null;
      setLive(false);
    };
  }, []);

  React.useEffect(() => {
    if (mixRef.current === mix) return;
    mixRef.current = mix;
    painted.current?.recolour(mix.split(' ') as unknown as FlowColors);
  }, [mix]);

  return (
    <div
      ref={hostRef}
      data-slot="flow"
      data-palette={colors ? 'custom' : palette}
      data-live={live || undefined}
      className={cn('relative isolate overflow-hidden', className)}
      style={{ ...fallback(field), ...style }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-[1200ms]',
          live && 'opacity-100',
        )}
      />
      {children}
    </div>
  );
}

export { Flow, PALETTES as flowPalettes, type FlowColors, type FlowPalette };
