import Phaser from 'phaser';
import { MartialClassId } from '@shared/types';

function createSheet(
  scene: Phaser.Scene,
  key: string,
  frameW: number,
  frameH: number,
  frameCount: number,
  drawFrame: (ctx: CanvasRenderingContext2D, idx: number, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = frameW * frameCount;
  canvas.height = frameH;
  const ctx = canvas.getContext('2d')!;
  for (let i = 0; i < frameCount; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * frameW, 0, frameW, frameH);
    ctx.clip();
    ctx.translate(i * frameW, 0);
    drawFrame(ctx, i, frameW, frameH);
    ctx.restore();
  }
  const tex = scene.textures.addCanvas(key, canvas);
  if (tex) {
    for (let i = 0; i < frameCount; i++) {
      tex.add(i, 0, i * frameW, 0, frameW, frameH);
    }
  }
}

function registerAnim(
  scene: Phaser.Scene,
  key: string,
  texKey: string,
  frameCount: number,
  frameRate: number,
  repeat: number
): void {
  if (scene.anims.exists(key)) return;
  const frames: Phaser.Types.Animations.AnimationFrame[] = [];
  for (let i = 0; i < frameCount; i++) {
    frames.push({ key: texKey, frame: i });
  }
  scene.anims.create({
    key,
    frames,
    frameRate,
    repeat,
  });
}

function drawBaguaRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rot: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // 8 Bagua trigrams around ring
  for (let k = 0; k < 8; k++) {
    ctx.save();
    ctx.rotate((k * Math.PI) / 4);
    ctx.lineWidth = 2.6;
    for (let bar = 0; bar < 3; bar++) {
      const y = -radius * (0.86 + bar * 0.055);
      const broken = ((k + bar) % 2) === 1;
      if (broken) {
        ctx.beginPath();
        ctx.moveTo(-11, y);
        ctx.lineTo(-2.5, y);
        ctx.moveTo(2.5, y);
        ctx.lineTo(11, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-11, y);
        ctx.lineTo(11, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

export function bakeBossFinisherSpritesheets(scene: Phaser.Scene): void {
  // =========================================================================
  // 1. THIẾT QUYỀN — VẠN VẬT QUY NGUYÊN (Spirit Bomb: Cast 4f / Travel 4f / Impact 6f)
  // =========================================================================
  createSheet(scene, 'tq_fin_cast', 256, 256, 4, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const prog = (idx + 1) / 4; // 0.25 -> 1.0
    const r = 34 + prog * 54;

    // Converging golden Yuan Qi energy arcs
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2 + idx * 0.45;
      const startR = 118 - prog * 18;
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(255, 224, 102, 0.88)' : 'rgba(255, 169, 40, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * startR, cy + Math.sin(ang) * startR);
      ctx.quadraticCurveTo(
        cx + Math.cos(ang + 0.55) * (startR * 0.6),
        cy + Math.sin(ang + 0.55) * (startR * 0.6),
        cx + Math.cos(ang + 0.2) * (r * 0.6),
        cy + Math.sin(ang + 0.2) * (r * 0.6)
      );
      ctx.stroke();
    }

    drawBaguaRing(ctx, cx, cy, r + 18, idx * 0.35, '#ffd43b', 0.78);

    const grad = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    grad.addColorStop(0, 'rgba(255, 255, 245, 1)');
    grad.addColorStop(0.38, 'rgba(255, 232, 110, 0.96)');
    grad.addColorStop(0.75, 'rgba(255, 165, 0, 0.78)');
    grad.addColorStop(1, 'rgba(255, 120, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  createSheet(scene, 'tq_fin_travel', 280, 280, 4, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const pulse = idx % 2 === 0 ? 1.0 : 1.06;
    const r = 98 * pulse;

    // Outer blazing corona
    const outer = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r + 28);
    outer.addColorStop(0, 'rgba(255, 255, 245, 1)');
    outer.addColorStop(0.32, 'rgba(255, 230, 105, 0.98)');
    outer.addColorStop(0.65, 'rgba(255, 152, 0, 0.85)');
    outer.addColorStop(0.88, 'rgba(235, 92, 0, 0.42)');
    outer.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 28, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Bagua halo around the Spirit Bomb
    drawBaguaRing(ctx, cx, cy, r * 0.94, idx * (Math.PI / 8), '#fff3bf', 0.85);

    // Swirling golden lightning tendrils inside sphere
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + idx * 0.52;
      ctx.strokeStyle = 'rgba(255, 250, 210, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.64, ang, ang + 0.85);
      ctx.stroke();
    }
  });

  createSheet(scene, 'tq_fin_impact', 384, 384, 6, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const t = idx / 5; // 0 -> 1
    const fade = idx < 4 ? 1 : 1 - (idx - 3) * 0.38;

    // Expanding Bagua golden shockwave
    const ringR = 54 + t * 130;
    const grad = ctx.createRadialGradient(cx, cy, ringR * 0.1, cx, cy, ringR);
    grad.addColorStop(0, `rgba(255, 255, 245, ${0.98 * fade})`);
    grad.addColorStop(0.35, `rgba(255, 224, 90, ${0.9 * fade})`);
    grad.addColorStop(0.72, `rgba(255, 140, 0, ${0.65 * fade})`);
    grad.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.fill();

    drawBaguaRing(ctx, cx, cy, 48 + t * 116, t * 1.4, '#ffe066', 0.9 * fade);

    // Double shockwave rings
    ctx.strokeStyle = `rgba(255, 243, 191, ${0.92 * fade})`;
    ctx.lineWidth = Math.max(1.5, 9 * (1 - t * 0.7));
    ctx.beginPath();
    ctx.arc(cx, cy, 38 + t * 140, 0, Math.PI * 2);
    ctx.stroke();

    // Radial golden rays / shattering energy shards
    for (let s = 0; s < 14; s++) {
      const ang = (s / 14) * Math.PI * 2 + idx * 0.12;
      const d1 = 30 + t * 85;
      const d2 = 70 + t * 115;
      ctx.strokeStyle = s % 2 === 0 ? `rgba(255, 248, 196, ${fade})` : `rgba(255, 180, 30, ${0.85 * fade})`;
      ctx.lineWidth = Math.max(1.5, 5 * (1 - t * 0.6));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1);
      ctx.lineTo(cx + Math.cos(ang) * d2, cy + Math.sin(ang) * d2);
      ctx.stroke();
    }
  });

  // =========================================================================
  // 2. PHONG ẢNH — PHÁ THIÊN CỰC QUANG (Piercing Laser: Cast 4f / Travel 4f / Impact 6f)
  // =========================================================================
  createSheet(scene, 'pa_fin_cast', 220, 220, 4, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const prog = (idx + 1) / 4;

    // Contracting cyan compression rings
    const outerR = 96 - prog * 46;
    ctx.strokeStyle = 'rgba(56, 217, 255, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200, 252, 255, 0.92)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Crackling lightning bolts pulling inward
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + idx * 0.4;
      ctx.strokeStyle = k % 2 === 0 ? '#a5f3fc' : '#22d3ee';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 95, cy + Math.sin(ang) * 95);
      ctx.lineTo(cx + Math.cos(ang + 0.18) * 52, cy + Math.sin(ang + 0.18) * 52);
      ctx.lineTo(cx + Math.cos(ang - 0.1) * 14, cy + Math.sin(ang - 0.1) * 14);
      ctx.stroke();
    }

    // Blinding pinpoint core star-flare
    const coreR = 18 + prog * 24;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.45, 'rgba(102, 240, 255, 0.96)');
    g.addColorStop(1, 'rgba(0, 180, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
  });

  createSheet(scene, 'pa_fin_travel', 640, 180, 4, (ctx, idx, w, h) => {
    const cy = h / 2;
    const phase = (idx / 4) * Math.PI * 2;

    // Outer cyan beam glow
    const beamGrad = ctx.createLinearGradient(0, cy - 58, 0, cy + 58);
    beamGrad.addColorStop(0, 'rgba(0, 180, 255, 0)');
    beamGrad.addColorStop(0.22, 'rgba(34, 211, 238, 0.72)');
    beamGrad.addColorStop(0.42, 'rgba(180, 250, 255, 0.98)');
    beamGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    beamGrad.addColorStop(0.58, 'rgba(180, 250, 255, 0.98)');
    beamGrad.addColorStop(0.78, 'rgba(34, 211, 238, 0.72)');
    beamGrad.addColorStop(1, 'rgba(0, 180, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(28, cy - 58, w - 36, 116);

    // Muzzle shockwave rings on the left launch edge
    ctx.strokeStyle = 'rgba(120, 244, 255, 0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(34, cy, 18, 68 + (idx % 2) * 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(230, 254, 255, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(62, cy, 12, 48 + ((idx + 1) % 2) * 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // THREE spiraling turquoise, electric-cyan & white-hot helices (2.5x Makankosappo NRO style!)
    for (let helix = 0; helix < 3; helix++) {
      const hOffset = (helix * Math.PI * 2) / 3;
      ctx.strokeStyle =
        helix === 0 ? 'rgba(99, 230, 190, 0.98)' : helix === 1 ? 'rgba(56, 217, 255, 0.98)' : 'rgba(225, 254, 255, 0.95)';
      ctx.lineWidth = helix === 2 ? 4.5 : 8;
      ctx.beginPath();
      for (let x = 28; x <= w - 8; x += 6) {
        const y = cy + Math.sin((x - 28) * 0.036 - phase + hOffset) * 56;
        if (x === 28) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Inner bright white highlight inside helix
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  });

  createSheet(scene, 'pa_fin_impact', 320, 320, 6, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const t = idx / 5;
    const fade = idx < 4 ? 1 : 1 - (idx - 3) * 0.4;

    // Back-exit piercing shockwave ring
    const rx = 28 + t * 92;
    const ry = 46 + t * 104;
    ctx.strokeStyle = `rgba(102, 240, 255, ${0.95 * fade})`;
    ctx.lineWidth = Math.max(2, 10 * (1 - t * 0.65));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Blinding piercing core flash
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48 + t * 72);
    g.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
    g.addColorStop(0.45, `rgba(56, 217, 255, ${0.88 * fade})`);
    g.addColorStop(1, 'rgba(0, 160, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 48 + t * 72, 0, Math.PI * 2);
    ctx.fill();

    // Jagged electric lightning spikes bursting outward
    for (let s = 0; s < 12; s++) {
      const ang = (s / 12) * Math.PI * 2 + idx * 0.16;
      const d1 = 22 + t * 50;
      const d2 = 72 + t * 82;
      ctx.strokeStyle = s % 2 === 0 ? `rgba(225, 254, 255, ${fade})` : `rgba(56, 217, 255, ${0.92 * fade})`;
      ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t * 0.55));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1);
      ctx.lineTo(cx + Math.cos(ang + 0.08) * ((d1 + d2) * 0.5), cy + Math.sin(ang + 0.08) * ((d1 + d2) * 0.5));
      ctx.lineTo(cx + Math.cos(ang) * d2, cy + Math.sin(ang) * d2);
      ctx.stroke();
    }
  });

  // =========================================================================
  // 3. HỎA LINH — PHẦN TÂM TỰ BẠO (Self-Destruct Nova: Cast 4f / Travel 4f / Impact 6f)
  // =========================================================================
  createSheet(scene, 'hl_fin_cast', 260, 260, 4, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const prog = (idx + 1) / 4;

    // Swirling phoenix flame ribbons compressing into caster
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + idx * 0.5;
      const outer = 116 - prog * 24;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255, 87, 34, 0.92)' : 'rgba(255, 212, 59, 0.92)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.quadraticCurveTo(
        cx + Math.cos(ang + 0.7) * (outer * 0.55),
        cy + Math.sin(ang + 0.7) * (outer * 0.55),
        cx,
        cy
      );
      ctx.stroke();
    }

    const r = 28 + prog * 56;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 255, 245, 1)');
    g.addColorStop(0.35, 'rgba(255, 224, 102, 0.96)');
    g.addColorStop(0.7, 'rgba(255, 72, 0, 0.85)');
    g.addColorStop(1, 'rgba(180, 20, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  createSheet(scene, 'hl_fin_travel', 420, 420, 4, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = 135 + idx * 18;

    // Colossal crimson-orange-gold dome
    const g = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 255, 245, 1)');
    g.addColorStop(0.28, 'rgba(255, 232, 120, 0.98)');
    g.addColorStop(0.58, 'rgba(255, 105, 15, 0.92)');
    g.addColorStop(0.84, 'rgba(210, 28, 12, 0.72)');
    g.addColorStop(1, 'rgba(140, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Roaring fiery outer ring + plasma tongues
    ctx.strokeStyle = 'rgba(255, 238, 155, 0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    for (let f = 0; f < 12; f++) {
      const ang = (f / 12) * Math.PI * 2 + idx * 0.35;
      ctx.strokeStyle = f % 2 === 0 ? 'rgba(255, 212, 59, 0.92)' : 'rgba(255, 68, 20, 0.88)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.92, ang, ang + 0.38);
      ctx.stroke();
    }
  });

  createSheet(scene, 'hl_fin_impact', 440, 440, 6, (ctx, idx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const t = idx / 5;
    const fade = idx < 4 ? 1 : 1 - (idx - 3) * 0.36;

    const r = 90 + t * 125;
    const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    g.addColorStop(0, `rgba(255, 255, 248, ${fade})`);
    g.addColorStop(0.32, `rgba(255, 224, 102, ${0.95 * fade})`);
    g.addColorStop(0.65, `rgba(255, 76, 16, ${0.84 * fade})`);
    g.addColorStop(0.9, `rgba(180, 18, 12, ${0.45 * fade})`);
    g.addColorStop(1, 'rgba(100, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Double fiery shockwave rings
    ctx.strokeStyle = `rgba(255, 240, 175, ${0.95 * fade})`;
    ctx.lineWidth = Math.max(2, 11 * (1 - t * 0.65));
    ctx.beginPath();
    ctx.arc(cx, cy, 65 + t * 145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 92, 24, ${0.85 * fade})`;
    ctx.lineWidth = Math.max(2, 7 * (1 - t * 0.6));
    ctx.beginPath();
    ctx.arc(cx, cy, 42 + t * 110, 0, Math.PI * 2);
    ctx.stroke();

    // Erupting magma flares
    for (let s = 0; s < 16; s++) {
      const ang = (s / 16) * Math.PI * 2 + idx * 0.14;
      const d1 = 45 + t * 75;
      const d2 = 95 + t * 115;
      ctx.strokeStyle = s % 2 === 0 ? `rgba(255, 245, 190, ${fade})` : `rgba(255, 87, 34, ${0.9 * fade})`;
      ctx.lineWidth = Math.max(2, 6 * (1 - t * 0.6));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1);
      ctx.lineTo(cx + Math.cos(ang) * d2, cy + Math.sin(ang) * d2);
      ctx.stroke();
    }
  });

  // Register Phaser 3 Multi-Frame Animations (Cast 4f, Travel 4f loop, Impact 6f)
  registerAnim(scene, 'anim_tq_fin_cast', 'tq_fin_cast', 4, 10, -1);
  registerAnim(scene, 'anim_tq_fin_travel', 'tq_fin_travel', 4, 14, -1);
  registerAnim(scene, 'anim_tq_fin_impact', 'tq_fin_impact', 6, 14, 0);

  registerAnim(scene, 'anim_pa_fin_cast', 'pa_fin_cast', 4, 12, -1);
  registerAnim(scene, 'anim_pa_fin_travel', 'pa_fin_travel', 4, 18, -1);
  registerAnim(scene, 'anim_pa_fin_impact', 'pa_fin_impact', 6, 15, 0);

  registerAnim(scene, 'anim_hl_fin_cast', 'hl_fin_cast', 4, 12, -1);
  registerAnim(scene, 'anim_hl_fin_travel', 'hl_fin_travel', 4, 14, -1);
  registerAnim(scene, 'anim_hl_fin_impact', 'hl_fin_impact', 6, 13, 0);
}

const FINISHER_ICON_CACHE: Partial<Record<MartialClassId, string>> = {};

export function getFinisherIconDataUrl(classId: MartialClassId): string {
  if (FINISHER_ICON_CACHE[classId]) return FINISHER_ICON_CACHE[classId]!;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  // Dark ornate background
  const bg = ctx.createRadialGradient(32, 32, 4, 32, 32, 34);
  if (classId === 'thiet_quyen') {
    bg.addColorStop(0, '#4d3205');
    bg.addColorStop(1, '#140c02');
  } else if (classId === 'phong_anh') {
    bg.addColorStop(0, '#07354d');
    bg.addColorStop(1, '#04101a');
  } else {
    bg.addColorStop(0, '#591108');
    bg.addColorStop(1, '#170402');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 64, 64);

  if (classId === 'thiet_quyen') {
    // Golden Spirit Bomb icon
    const g = ctx.createRadialGradient(32, 30, 3, 32, 30, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#ffe066');
    g.addColorStop(0.8, '#ff922b');
    g.addColorStop(1, 'rgba(255,146,43,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 30, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(32, 30, 17, 0, Math.PI * 2);
    ctx.stroke();
  } else if (classId === 'phong_anh') {
    // Piercing Cyan Laser Helix icon
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(-0.45);
    const g = ctx.createLinearGradient(0, -10, 0, 10);
    g.addColorStop(0, 'rgba(56,217,255,0)');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, 'rgba(56,217,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-30, -10, 60, 20);
    ctx.strokeStyle = '#63e6be';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = -28; x <= 28; x += 4) {
      const y = Math.sin(x * 0.25) * 10;
      if (x === -28) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    // Cataclysmic Flame Nova icon
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#ffd43b');
    g.addColorStop(0.7, '#ff4d1f');
    g.addColorStop(1, 'rgba(180,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(32, 32, 21, 0, Math.PI * 2);
    ctx.stroke();
  }

  const url = c.toDataURL('image/png');
  FINISHER_ICON_CACHE[classId] = url;
  return url;
}
