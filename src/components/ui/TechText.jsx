'use client';

import { useEffect, useRef } from 'react';
import './TechText.css';

const LABEL_FONT = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const FALLOFF_STEPS = 8;
const SPRING = 320;
const INHERIT = /^(currentcolor|inherit)$/i;
const INTRO_DELAY = 0.15;
const KICK_DECAY = 0.62;

const approach = (current, target, dt, seconds) => current + (target - current) * (1 - Math.exp(-dt / seconds));
const clamp01 = value => Math.min(1, Math.max(0, Number(value) || 0));
const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const noise = (...values) => {
  let h = 2166136261;
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
};
const signed = value => (value > 0 ? `+${value}` : value < 0 ? `\u2212${-value}` : '0');

const TechText = ({
  text = 'React Bits',
  fontFamily = '',
  fontWeight = 600,
  fontSize = 150,
  letterSpacing = -0.05,
  color = 'currentColor',
  accentColor = 'currentColor',
  align = 'center',
  reach = 200,
  softness = 0.7,
  dashLength = 4,
  dashGap = 2,
  strokeWidth = 1.5,
  lineStyle = 'dashed',
  reveal = 'letter',
  specks = 15,
  selection = true,
  labels = true,
  draggable = true,
  bounce = 0.4,
  sweep = true,
  speed = 1,
  clickKick = true,
  intro = 'none',
  introDuration = 2,
  guides = false,
  className = '',
  style
}) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const settingsRef = useRef(null);
  const wakeRef = useRef(() => {});

  useEffect(() => {
    settingsRef.current = {
      text, fontFamily, fontWeight, fontSize, letterSpacing, color, accentColor,
      align, reach, softness, dashLength, dashGap, strokeWidth, lineStyle,
      reveal, specks, selection, labels, draggable, bounce, sweep, speed,
      clickKick, intro, introDuration, guides
    };
    wakeRef.current();
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const scratch = document.createElement('canvas');
    const scratchCtx = scratch.getContext('2d');
    if (!container || !canvas || !ctx || !scratchCtx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    let width = 1, height = 1, dpr = 1, raf = 0, last = performance.now();
    let visible = false, alive = true, layoutKey = '', sizeDirty = true;
    let requestedFont = '', word = null, glyphs = [], presence = 0, clock = 0, pulse = 0;
    let placed = false, dragging = -1, cursor = '';
    let introClock = 0, introKind = '', introducing = false;
    let fontsReady = !document.fonts;
    let guideAlpha = 0;
    const kicks = [];
    const press = { x: 0, y: 0, time: 0, index: -1 };
    const pointer = { x: 0, y: 0, inside: false };
    const grab = { x: 0, y: 0 };
    const lens = { x: 0, y: 0 };
    const frame = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0, index: -1 };

    const invalidateLayout = () => { layoutKey = ''; wakeRef.current(); };
    const fontsLoaded = () => { fontsReady = true; invalidateLayout(); };
    const family = s => s.fontFamily || getComputedStyle(container).fontFamily || 'sans-serif';
    const fontFor = (s, size) => `${s.fontWeight} ${size}px ${family(s)}`;
    const palette = s => {
      const current = getComputedStyle(container).color || '#000000';
      const pick = value => (!value || INHERIT.test(String(value).trim()) ? current : value);
      return { ink: pick(s.color), accent: pick(s.accentColor) };
    };

    const layout = (s) => {
      const key = `${s.text}|${s.fontFamily}|${s.fontWeight}|${s.fontSize}|${s.letterSpacing}|${s.align}|${width}|${height}|${dpr}`;
      if (key === layoutKey || !fontsReady) return;
      layoutKey = key;
      const maxPx = Math.min(s.fontSize, height * 0.9) * dpr;
      ctx.font = fontFor(s, maxPx);
      const rawW = ctx.measureText(s.text).width;
      const scale = rawW > width * dpr ? (width * dpr) / rawW : 1;
      const size = maxPx * scale;
      ctx.font = fontFor(s, size);
      const m = ctx.measureText(s.text);
      const totalW = m.width;
      const ascent = m.actualBoundingBoxAscent || size * 0.8;
      const descent = m.actualBoundingBoxDescent || size * 0.2;
      const textH = ascent + descent;
      let baseX = s.align === 'left' ? 0 : s.align === 'right' ? width * dpr - totalW : (width * dpr - totalW) / 2;
      const baseY = (height * dpr - textH) / 2 + ascent;
      const gap = size * s.letterSpacing;
      const chars = [...s.text];
      const newGlyphs = [];
      let cx = baseX;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const cw = ctx.measureText(ch).width;
        scratchCtx.canvas.width = Math.ceil(cw + 4) || 1;
        scratchCtx.canvas.height = Math.ceil(textH + 4) || 1;
        scratchCtx.font = fontFor(s, size);
        scratchCtx.fillStyle = '#fff';
        scratchCtx.fillText(ch, 2, ascent + 2);
        const imgData = scratchCtx.getImageData(0, 0, scratchCtx.canvas.width, scratchCtx.canvas.height);
        const pixels = [];
        for (let py = 0; py < imgData.height; py++) {
          for (let px = 0; px < imgData.width; px++) {
            if (imgData.data[(py * imgData.width + px) * 4 + 3] > 32) pixels.push([px - 2, py - 2]);
          }
        }
        const existing = glyphs[i];
        newGlyphs.push({
          char: ch, x: cx, y: baseY, w: cw, h: textH,
          homeX: cx, homeY: baseY,
          vx: existing?.vx ?? 0, vy: existing?.vy ?? 0,
          ox: existing?.ox ?? 0, oy: existing?.oy ?? 0,
          pixels, ascent, descent, size,
          speckSeed: i * 1000,
          speckPhase: Array.from({ length: s.specks }, (_, si) => noise(i, si, 7) * Math.PI * 2),
          kickV: existing?.kickV ?? 0
        });
        cx += cw + gap;
      }
      glyphs = newGlyphs;
      word = { totalW, ascent, descent, textH, size, baseX, baseY };
      if (!placed) {
        placed = true;
        for (const g of glyphs) { g.ox = 0; g.oy = 0; }
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = container.getBoundingClientRect();
      width = Math.max(r.width, 1); height = Math.max(r.height, 1);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
      sizeDirty = false; layoutKey = '';
    };

    const hitTest = (px, py) => {
      const s = settingsRef.current;
      if (!s) return -1;
      for (let i = glyphs.length - 1; i >= 0; i--) {
        const g = glyphs[i];
        const gx = (g.x + g.ox) / dpr, gy = (g.y + g.oy) / dpr - g.ascent / dpr;
        if (px >= gx && px <= gx + g.w / dpr && py >= gy && py <= gy + g.h / dpr) return i;
      }
      return -1;
    };

    const startKick = (index) => {
      if (!settingsRef.current?.clickKick) return;
      const g = glyphs[index];
      if (!g) return;
      g.vy -= SPRING * 0.6;
      for (let i = 0; i < glyphs.length; i++) {
        if (i === index) continue;
        const dist = Math.abs(i - index);
        const delay = dist * 0.06;
        kicks.push({ index: i, delay, strength: Math.pow(KICK_DECAY, dist) });
      }
    };

    const onPointerMove = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.inside = true;
      if (dragging >= 0 && settingsRef.current?.draggable) {
        glyphs[dragging].ox = (pointer.x - grab.x) * dpr;
        glyphs[dragging].oy = (pointer.y - grab.y) * dpr;
      }
      const idx = hitTest(pointer.x, pointer.y);
      const newCursor = dragging >= 0 ? 'grabbing' : (idx >= 0 && settingsRef.current?.draggable ? 'grab' : '');
      if (newCursor !== cursor) { cursor = newCursor; canvas.style.cursor = cursor; }
      wakeRef.current();
    };
    const onPointerLeave = () => { pointer.inside = false; dragging = -1; wakeRef.current(); };
    const onPointerDown = (e) => {
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      press.x = px; press.y = py; press.time = performance.now();
      const idx = hitTest(px, py);
      press.index = idx;
      if (idx >= 0 && settingsRef.current?.draggable) {
        dragging = idx;
        grab.x = px - glyphs[idx].ox / dpr;
        grab.y = py - glyphs[idx].oy / dpr;
        canvas.setPointerCapture(e.pointerId);
      }
    };
    const onPointerUp = (e) => {
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const dist = Math.hypot(px - press.x, py - press.y);
      const dt = performance.now() - press.time;
      if (dist < 8 && dt < 500 && press.index >= 0) startKick(press.index);
      dragging = -1;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => { sizeDirty = true; wakeRef.current(); });
    ro.observe(container);
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) wakeRef.current();
    }, { threshold: 0 });
    io.observe(container);
    if (document.fonts?.ready) document.fonts.ready.then(fontsLoaded);
    else fontsLoaded();

    let waking = false;
    wakeRef.current = () => {
      if (!alive || waking) return;
      waking = true;
      raf = requestAnimationFrame(tick);
    };

    const drawOutline = (s, g, t, col, aCol) => {
      if (!g.pixels.length) return;
      const gx = g.x + g.ox, gy = g.y + g.oy;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = col;
      ctx.lineWidth = s.strokeWidth * dpr;
      if (s.lineStyle === 'dashed') ctx.setLineDash([s.dashLength * dpr, s.dashGap * dpr]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      for (const [px, py] of g.pixels) {
        const nx = gx + px, ny = gy + py - g.ascent;
        const neighbors = [[1,0],[-1,0],[0,1],[0,-1]];
        let onEdge = false;
        for (const [dx, dy] of neighbors) {
          const nx2 = nx + dx, ny2 = ny + dy;
          let found = false;
          for (const [ppx, ppy] of g.pixels) {
            if (gx + ppx === nx2 && gy + ppy - g.ascent === ny2) { found = true; break; }
          }
          if (!found) { onEdge = true; break; }
        }
        if (onEdge) {
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + 1, ny);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now) => {
      waking = false;
      if (!alive) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = settingsRef.current;
      if (!s) return;
      if (sizeDirty) resize();
      layout(s);
      if (!word) return;
      clock += dt;
      const pal = palette(s);

      // process pending kicks
      for (let i = kicks.length - 1; i >= 0; i--) {
        kicks[i].delay -= dt;
        if (kicks[i].delay <= 0) {
          const k = kicks.splice(i, 1)[0];
          const g = glyphs[k.index];
          if (g) g.vy -= SPRING * 0.4 * k.strength;
        }
      }

      // physics
      let moving = false;
      for (let i = 0; i < glyphs.length; i++) {
        if (i === dragging) continue;
        const g = glyphs[i];
        const spK = SPRING * (1 + s.bounce * 2);
        g.vx += (-g.ox * spK - g.vx * 8) * dt;
        g.vy += (-g.oy * spK - g.vy * 8) * dt;
        g.ox += g.vx * dt; g.oy += g.vy * dt;
        if (Math.abs(g.ox) + Math.abs(g.oy) + Math.abs(g.vx) + Math.abs(g.vy) > 0.01) moving = true;
      }

      // lens (sweep)
      let lensActive = false;
      if (pointer.inside) {
        lens.x = approach(lens.x, pointer.x * dpr, dt, 0.04);
        lens.y = approach(lens.y, pointer.y * dpr, dt, 0.04);
        presence = approach(presence, 1, dt, 0.1);
        lensActive = true;
      } else if (s.sweep && !reducedMotion) {
        const sweepT = (clock * s.speed * 0.3) % 1;
        lens.x = word.baseX + word.totalW * sweepT;
        lens.y = word.baseY;
        presence = approach(presence, 0.6, dt, 0.3);
        lensActive = true;
      } else {
        presence = approach(presence, 0, dt, 0.3);
      }

      // frame / selection
      const activeIdx = pointer.inside ? hitTest(pointer.x, pointer.y) : -1;
      if (s.selection && activeIdx >= 0) {
        const g = glyphs[activeIdx];
        const pad = 2 * dpr;
        const tx1 = g.x + g.ox - pad, ty1 = g.y + g.oy - g.ascent - pad;
        const tx2 = g.x + g.ox + g.w + pad, ty2 = g.y + g.oy + g.descent + pad;
        frame.x1 = approach(frame.x1, tx1, dt, 0.06);
        frame.y1 = approach(frame.y1, ty1, dt, 0.06);
        frame.x2 = approach(frame.x2, tx2, dt, 0.06);
        frame.y2 = approach(frame.y2, ty2, dt, 0.06);
        frame.alpha = approach(frame.alpha, 1, dt, 0.08);
        frame.index = activeIdx;
      } else {
        frame.alpha = approach(frame.alpha, 0, dt, 0.15);
      }

      // guide lines alpha
      if (s.guides) guideAlpha = approach(guideAlpha, activeIdx >= 0 ? 1 : 0, dt, 0.12);
      else guideAlpha = 0;

      // intro
      if (introducing) {
        introClock += dt;
        if (introClock >= s.introDuration) introducing = false;
      }

      // --- DRAW ---
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const reach = s.reach * dpr;
      const soft = Math.max(s.softness, 0.001);

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        const gx = g.x + g.ox, gy = g.y + g.oy;
        const cx2 = gx + g.w / 2, cy2 = gy - g.ascent / 2;
        const dist = Math.hypot(lens.x - cx2, lens.y - cy2);
        let t = 0;
        if (s.reveal === 'area') {
          t = presence * smoothstep(reach, reach * (1 - soft), dist);
        } else if (s.reveal === 'letter') {
          t = (activeIdx === i) ? presence : 0;
        }
        // draw fill
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = pal.ink;
        ctx.font = fontFor(s, g.size);
        ctx.fillText(g.char, gx, gy);
        ctx.restore();
        // draw outline
        if (t > 0.01) drawOutline(s, g, t, pal.ink, pal.accent);
        // specks
        if (s.specks > 0 && activeIdx === i && presence > 0.1) {
          ctx.save();
          for (let si = 0; si < s.specks; si++) {
            const baseAngle = noise(g.speckSeed + si, 1) * Math.PI * 2;
            const r2 = (noise(g.speckSeed + si, 2) * 0.5 + 0.5) * g.w * 0.8;
            const phase = g.speckPhase[si];
            const speckClock = (clock * 2 + phase);
            const blinkAlpha = (Math.sin(speckClock * Math.PI * 2) * 0.5 + 0.5);
            const speckX = cx2 + Math.cos(baseAngle + clock * 0.3) * r2;
            const speckY = cy2 + Math.sin(baseAngle + clock * 0.3) * r2 * 0.4;
            const sz = (noise(g.speckSeed + si, 3) * 1.5 + 0.5) * dpr;
            ctx.globalAlpha = blinkAlpha * presence * 0.7;
            ctx.fillStyle = pal.accent;
            ctx.fillRect(speckX - sz / 2, speckY - sz / 2, sz, sz);
          }
          ctx.restore();
        }
      }

      // selection frame
      if (s.selection && frame.alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = frame.alpha;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1 * dpr;
        ctx.setLineDash([3 * dpr, 2 * dpr]);
        ctx.strokeRect(frame.x1, frame.y1, frame.x2 - frame.x1, frame.y2 - frame.y1);
        if (s.labels && frame.index >= 0) {
          const g = glyphs[frame.index];
          ctx.font = LABEL_FONT;
          ctx.setLineDash([]);
          const labelText = dragging === frame.index
            ? `dx${signed(Math.round(g.ox / dpr))} dy${signed(Math.round(g.oy / dpr))}`
            : `${g.char} ${Math.round(g.size / dpr)}px`;
          ctx.fillStyle = pal.accent;
          ctx.fillText(labelText, frame.x1, frame.y1 - 4 * dpr);
        }
        ctx.restore();
      }

      // guide lines
      if (guideAlpha > 0.01 && word) {
        ctx.save();
        ctx.globalAlpha = guideAlpha * 0.3;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 0.5 * dpr;
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        const lines = [
          word.baseY,
          word.baseY - word.ascent,
          word.baseY - word.size * 0.7,
          word.baseY + word.descent,
        ];
        for (const ly of lines) {
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(canvas.width, ly);
          ctx.stroke();
        }
        ctx.restore();
      }

      // schedule next frame
      const needsNext = visible && (moving || lensActive || kicks.length > 0 || introducing || frame.alpha > 0.01 || guideAlpha > 0.01 || presence > 0.01);
      if (needsNext) {
        waking = true;
        raf = requestAnimationFrame(tick);
      }
    };

    if (visible) {
      waking = true;
      raf = requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={('tech-text ' + className).trim()}
      style={style}
    >
      <canvas ref={canvasRef} className="tech-text-canvas" />
    </div>
  );
};

export default TechText;
