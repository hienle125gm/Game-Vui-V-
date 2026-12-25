import Phaser from 'phaser';
import { MonsterTypeId } from '@shared/types';

export type MonsterArchetype = 'hopper' | 'quadruped' | 'heavy' | 'flyer' | 'floater';

export interface MonsterRigOutput {
  frameIndex: number;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  angleDeg: number;
  shadowX: number;
  shadowScaleX: number;
  shadowAlpha: number;
  triggerStepDust: boolean;
  triggerStrikeVfx: boolean;
  triggerWindupGlint: boolean;
}

const SINGLE_IMAGE_MONSTERS: Array<{
  srcKey: string;
  animKey: string;
  splitRatio: number;
  tintGlow: string;
  isFloat?: boolean;
}> = [
  { srcKey: 'mob_slime', animKey: 'anim_mob_slime', splitRatio: 0.62, tintGlow: 'rgba(105, 219, 124, 0.45)' },
  { srcKey: 'mob_soi_rung', animKey: 'anim_mob_soi_rung', splitRatio: 0.64, tintGlow: 'rgba(255, 146, 43, 0.45)' },
  { srcKey: 'mob_ma_thu', animKey: 'anim_mob_ma_thu', splitRatio: 0.66, tintGlow: 'rgba(204, 93, 232, 0.48)' },
  { srcKey: 'mob_lang_ma_u_anh', animKey: 'anim_mob_lang_ma_u_anh', splitRatio: 0.64, tintGlow: 'rgba(204, 93, 232, 0.55)' },
  { srcKey: 'mob_cu_ma_nham_giap', animKey: 'anim_mob_cu_ma_nham_giap', splitRatio: 0.66, tintGlow: 'rgba(174, 62, 201, 0.55)' },
  { srcKey: 'boss_ma_ton_van_cot', animKey: 'anim_boss_ma_ton_van_cot', splitRatio: 0.65, tintGlow: 'rgba(218, 119, 242, 0.62)' },
  // Thần Tiên Đảo — 5 Monsters + Boss Cửu Vĩ Hồ Tiên (10-frame ultra-smooth articulated, 100% original art!)
  { srcKey: 'mob_tinh_linh_may', animKey: 'anim_mob_tinh_linh_may', splitRatio: 0.64, tintGlow: 'rgba(116, 192, 252, 0.55)', isFloat: true },
  { srcKey: 'mob_ho_ly_tieu', animKey: 'anim_mob_ho_ly_tieu', splitRatio: 0.62, tintGlow: 'rgba(255, 146, 43, 0.55)' },
  { srcKey: 'mob_gau_truc_dao_tac', animKey: 'anim_mob_gau_truc_dao_tac', splitRatio: 0.65, tintGlow: 'rgba(105, 219, 124, 0.5)' },
  { srcKey: 'mob_tho_ngoc', animKey: 'anim_mob_tho_ngoc', splitRatio: 0.62, tintGlow: 'rgba(255, 224, 102, 0.55)' },
  { srcKey: 'mob_tien_nu_hoa_dao', animKey: 'anim_mob_tien_nu_hoa_dao', splitRatio: 0.62, tintGlow: 'rgba(247, 131, 172, 0.58)', isFloat: true },
  { srcKey: 'boss_cuu_vi_ho_tien', animKey: 'anim_boss_cuu_vi_ho_tien', splitRatio: 0.64, tintGlow: 'rgba(255, 135, 180, 0.65)' },
];

/**
 * Bakes 10-frame ultra-smooth horizontal spritesheets directly from each monster's exact original PNG
 * (0=idle0, 1=idle1, 2=walk0_L, 3=walk1_passA, 4=walk2_R, 5=walk3_passB, 6=windup, 7=attack0, 8=attack1, 9=hit)
 * keeping 100% of the original monster appearance intact while making walking, floating, attacking & hit-flinch fluid.
 */
export function bakeAnimatedMonsterSheets(scene: Phaser.Scene): void {
  for (const cfg of SINGLE_IMAGE_MONSTERS) {
    if (scene.textures.exists(cfg.animKey) || !scene.textures.exists(cfg.srcKey)) continue;
    const src = scene.textures.get(cfg.srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    if (!src || !src.width || !src.height) continue;

    const sw = src.width;
    const sh = src.height;
    const padX = Math.ceil(sw * 0.24);
    const padTop = Math.ceil(sh * 0.16);
    const padBot = Math.ceil(sh * 0.08);
    const fw = sw + padX * 2;
    const fh = sh + padTop + padBot;
    const frames = 10;

    const canvas = document.createElement('canvas');
    canvas.width = fw * frames;
    canvas.height = fh;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const splitY = Math.round(sh * cfg.splitRatio);
    const lowerH = sh - splitY;
    const halfW = Math.round(sw * 0.5);

    const drawFrame = (
      idx: number,
      opts: {
        torsoDx: number;
        torsoDy: number;
        torsoRot: number;
        torsoSx?: number;
        torsoSy?: number;
        leftLegDx: number;
        leftLegDy: number;
        leftLegRot: number;
        rightLegDx: number;
        rightLegDy: number;
        rightLegRot: number;
        glow?: boolean;
        slashStreak?: boolean;
      }
    ) => {
      const ox = idx * fw;
      const baseX = ox + padX;
      const baseY = padTop;

      ctx.save();
      if (opts.glow) {
        ctx.shadowColor = cfg.tintGlow;
        ctx.shadowBlur = 14;
      }

      // 1. Back / Left Leg segment (bottom-left half)
      ctx.save();
      ctx.translate(baseX + halfW * 0.55 + opts.leftLegDx, baseY + splitY + opts.leftLegDy);
      ctx.rotate(opts.leftLegRot);
      ctx.drawImage(src, 0, splitY, halfW, lowerH, -halfW * 0.55, 0, halfW, lowerH);
      ctx.restore();

      // 2. Front / Right Leg segment (bottom-right half)
      ctx.save();
      ctx.translate(baseX + halfW + (sw - halfW) * 0.45 + opts.rightLegDx, baseY + splitY + opts.rightLegDy);
      ctx.rotate(opts.rightLegRot);
      ctx.drawImage(src, halfW, splitY, sw - halfW, lowerH, -(sw - halfW) * 0.45, 0, sw - halfW, lowerH);
      ctx.restore();

      // 3. Upper Body (Torso / Head / Arms / Weapon) overlapping slightly (+4px) to prevent seam gaps
      const overlap = Math.min(8, Math.round(sh * 0.04));
      ctx.save();
      ctx.translate(baseX + sw * 0.5 + opts.torsoDx, baseY + splitY + opts.torsoDy);
      ctx.rotate(opts.torsoRot);
      ctx.scale(opts.torsoSx ?? 1, opts.torsoSy ?? 1);
      ctx.drawImage(src, 0, 0, sw, splitY + overlap, -sw * 0.5, -splitY, sw, splitY + overlap);
      ctx.restore();

      // Optional bright strike motion arc on Attack frame
      if (opts.slashStreak) {
        ctx.save();
        ctx.strokeStyle = cfg.tintGlow;
        ctx.lineWidth = Math.max(4, Math.round(sw * 0.028));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(baseX + sw * 0.85, baseY + sh * 0.48, sh * 0.34, -0.95, 0.85);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    };

    // Frame 0: Idle Neutral (100% original art)
    drawFrame(0, {
      torsoDx: 0, torsoDy: 0, torsoRot: 0,
      leftLegDx: 0, leftLegDy: 0, leftLegRot: 0,
      rightLegDx: 0, rightLegDy: 0, rightLegRot: 0,
    });

    // Frame 1: Idle Breath-In (smooth gentle rise)
    drawFrame(1, {
      torsoDx: 0, torsoDy: -sh * 0.028, torsoRot: -0.015, torsoSx: 1.018, torsoSy: 1.028,
      leftLegDx: 0, leftLegDy: cfg.isFloat ? -sh * 0.015 : 0, leftLegRot: cfg.isFloat ? -0.04 : 0,
      rightLegDx: 0, rightLegDy: cfg.isFloat ? -sh * 0.015 : 0, rightLegRot: cfg.isFloat ? 0.04 : 0,
    });

    if (cfg.isFloat) {
      // 4-Frame Smooth Airborne Wing/Hem Float Cycle (Frames 2..5)
      drawFrame(2, {
        torsoDx: sw * 0.01, torsoDy: -sh * 0.04, torsoRot: 0.045, torsoSx: 1.02, torsoSy: 0.99,
        leftLegDx: -sw * 0.02, leftLegDy: -sh * 0.035, leftLegRot: -0.09,
        rightLegDx: sw * 0.01, rightLegDy: -sh * 0.025, rightLegRot: 0.07,
      });
      drawFrame(3, {
        torsoDx: sw * 0.018, torsoDy: -sh * 0.015, torsoRot: 0.065, torsoSx: 1.03, torsoSy: 0.98,
        leftLegDx: -sw * 0.01, leftLegDy: -sh * 0.01, leftLegRot: -0.03,
        rightLegDx: sw * 0.02, rightLegDy: -sh * 0.01, rightLegRot: 0.03,
      });
      drawFrame(4, {
        torsoDx: sw * 0.01, torsoDy: sh * 0.022, torsoRot: 0.04, torsoSx: 0.99, torsoSy: 1.02,
        leftLegDx: -sw * 0.015, leftLegDy: sh * 0.025, leftLegRot: 0.06,
        rightLegDx: sw * 0.015, rightLegDy: sh * 0.02, rightLegRot: -0.06,
      });
      drawFrame(5, {
        torsoDx: sw * 0.005, torsoDy: -sh * 0.008, torsoRot: 0.025, torsoSx: 1.01, torsoSy: 1.0,
        leftLegDx: -sw * 0.01, leftLegDy: -sh * 0.005, leftLegRot: -0.04,
        rightLegDx: sw * 0.01, rightLegDy: -sh * 0.005, rightLegRot: 0.04,
      });
    } else {
      // 4-Frame True Smooth Walk/Run Cycle: Contact Left -> Passing A -> Contact Right -> Passing B (Frames 2..5)
      drawFrame(2, {
        torsoDx: sw * 0.018, torsoDy: sh * 0.012, torsoRot: 0.045,
        leftLegDx: sw * 0.078, leftLegDy: -sh * 0.024, leftLegRot: -0.17,
        rightLegDx: -sw * 0.06, rightLegDy: sh * 0.012, rightLegRot: 0.16,
      });
      drawFrame(3, {
        torsoDx: sw * 0.025, torsoDy: -sh * 0.042, torsoRot: 0.068,
        leftLegDx: sw * 0.02, leftLegDy: -sh * 0.048, leftLegRot: -0.06,
        rightLegDx: -sw * 0.015, rightLegDy: -sh * 0.012, rightLegRot: 0.06,
      });
      drawFrame(4, {
        torsoDx: sw * 0.018, torsoDy: sh * 0.012, torsoRot: 0.045,
        leftLegDx: -sw * 0.06, leftLegDy: sh * 0.012, leftLegRot: 0.16,
        rightLegDx: sw * 0.078, rightLegDy: -sh * 0.024, rightLegRot: -0.17,
      });
      drawFrame(5, {
        torsoDx: sw * 0.022, torsoDy: -sh * 0.038, torsoRot: 0.062,
        leftLegDx: -sw * 0.015, leftLegDy: -sh * 0.012, leftLegRot: 0.06,
        rightLegDx: sw * 0.02, rightLegDy: -sh * 0.048, rightLegRot: -0.06,
      });
    }

    // Frame 6: Windup Telegraph (coiled back, crouched, glowing!)
    drawFrame(6, {
      torsoDx: -sw * 0.075, torsoDy: sh * 0.042, torsoRot: -0.17, torsoSx: 1.05, torsoSy: 0.93,
      leftLegDx: -sw * 0.03, leftLegDy: 0, leftLegRot: 0.08,
      rightLegDx: sw * 0.03, rightLegDy: 0, rightLegRot: -0.08,
      glow: true,
    });

    // Frame 7: Attack Strike Peak (snaps forward with power + bright motion arc!)
    drawFrame(7, {
      torsoDx: sw * 0.135, torsoDy: -sh * 0.018, torsoRot: 0.2, torsoSx: 1.07, torsoSy: 0.95,
      leftLegDx: -sw * 0.065, leftLegDy: 0, leftLegRot: 0.18,
      rightLegDx: sw * 0.095, rightLegDy: -sh * 0.02, rightLegRot: -0.14,
      glow: true,
      slashStreak: true,
    });

    // Frame 8: Attack Follow-Through (smooth settle out of lunge!)
    drawFrame(8, {
      torsoDx: sw * 0.075, torsoDy: sh * 0.008, torsoRot: 0.1, torsoSx: 1.03, torsoSy: 0.98,
      leftLegDx: -sw * 0.035, leftLegDy: 0, leftLegRot: 0.1,
      rightLegDx: sw * 0.045, rightLegDy: 0, rightLegRot: -0.08,
    });

    // Frame 9: Hit Flinch (snapped backward on impact)
    drawFrame(9, {
      torsoDx: -sw * 0.095, torsoDy: -sh * 0.028, torsoRot: -0.23, torsoSx: 0.89, torsoSy: 1.09,
      leftLegDx: -sw * 0.035, leftLegDy: 0, leftLegRot: 0.13,
      rightLegDx: -sw * 0.02, rightLegDy: -sh * 0.02, rightLegRot: 0.15,
    });

    // Register as Phaser spritesheet texture
    const tex = scene.textures.addCanvas(cfg.animKey, canvas);
    if (tex) {
      for (let i = 0; i < frames; i++) {
        tex.add(i, 0, i * fw, 0, fw, fh);
      }
    }
  }

  // Bake 4-frame smooth aerodynamic wingbeat spritesheet for Huyết Ảnh Yêu
  if (!scene.textures.exists('anim_mob_huyet_anh_yeu')) {
    const fw = 168;
    const fh = 128;
    const frames = 4;
    const canvas = document.createElement('canvas');
    canvas.width = fw * frames;
    canvas.height = fh;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 4 wingbeat phases: high up -> mid-down -> full down -> mid-up
    const wingAngles = [
      { tipY: -46, midY: -28, lobeY: 2, bodyDy: 3 },
      { tipY: -12, midY: -10, lobeY: 16, bodyDy: -1 },
      { tipY: 28, midY: 14, lobeY: 40, bodyDy: -5 },
      { tipY: -16, midY: -12, lobeY: 14, bodyDy: 0 },
    ];

    wingAngles.forEach((p, idx) => {
      const ox = idx * fw;
      const cx = ox + 84;
      const cy = 66 + p.bodyDy;

      // Crimson-purple demon aura
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 54);
      aura.addColorStop(0, 'rgba(214, 51, 108, 0.36)');
      aura.addColorStop(0.65, 'rgba(134, 46, 156, 0.18)');
      aura.addColorStop(1, 'rgba(134, 46, 156, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(ox, 0, fw, fh);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(side, 1);

        const wGrad = ctx.createLinearGradient(8, 0, 74, p.tipY);
        wGrad.addColorStop(0, '#5f1049');
        wGrad.addColorStop(0.55, '#a61e4d');
        wGrad.addColorStop(1, '#e64980');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(10, -4);
        ctx.quadraticCurveTo(38, p.midY - 10, 74, p.tipY);
        ctx.quadraticCurveTo(64, p.lobeY - 6, 48, p.lobeY);
        ctx.quadraticCurveTo(36, p.lobeY - 10, 26, p.lobeY + 4);
        ctx.quadraticCurveTo(16, 12, 8, 12);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#1b0b26';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.strokeStyle = '#3b154c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, -2);
        ctx.lineTo(48, p.lobeY - 2);
        ctx.moveTo(10, 2);
        ctx.lineTo(26, p.lobeY + 2);
        ctx.stroke();
        ctx.restore();
      }

      // Torso
      const bodyGrad = ctx.createLinearGradient(cx, cy - 22, cx, cy + 32);
      bodyGrad.addColorStop(0, '#491c5c');
      bodyGrad.addColorStop(1, '#1d0a29');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 16, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14061d';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Ears
      ctx.fillStyle = '#3b134d';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 12);
      ctx.lineTo(cx - 18, cy - 32);
      ctx.lineTo(cx - 4, cy - 18);
      ctx.moveTo(cx + 12, cy - 12);
      ctx.lineTo(cx + 18, cy - 32);
      ctx.lineTo(cx + 4, cy - 18);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#5c2373';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing red eyes
      ctx.fillStyle = '#ff2a55';
      ctx.beginPath();
      ctx.ellipse(cx - 6, cy - 10, 3.6, 2.4, 0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 6, cy - 10, 3.6, 2.4, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Pupils & fangs
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 7, cy - 11, 2, 2);
      ctx.fillRect(cx + 5, cy - 11, 2, 2);
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 1);
      ctx.lineTo(cx - 4, cy + 5);
      ctx.lineTo(cx - 2, cy - 1);
      ctx.moveTo(cx + 2, cy - 1);
      ctx.lineTo(cx + 4, cy + 5);
      ctx.lineTo(cx + 6, cy - 1);
      ctx.fill();
    });

    const tex = scene.textures.addCanvas('anim_mob_huyet_anh_yeu', canvas);
    if (tex) {
      for (let i = 0; i < frames; i++) {
        tex.add(i, 0, i * fw, 0, fw, fh);
      }
    }
  }
}

export function getMonsterArchetype(type: MonsterTypeId): MonsterArchetype {
  if (type === 'slime' || type === 'tho_ngoc') return 'hopper';
  if (type === 'huyet_anh_yeu') return 'flyer';
  if (type === 'tinh_linh_may' || type === 'tien_nu_hoa_dao' || type === 'dt_phap_su') return 'floater';
  if (
    type === 'soi_rung' ||
    type === 'lang_ma_u_anh' ||
    type === 'ho_ly_tieu' ||
    type === 'dt_kiem_si' ||
    type === 'dt_thich_khach' ||
    type === 'dt_boss_thanh_phong' ||
    type === 'dt_boss_anh_sat' ||
    type === 'dt_phan_than'
  ) {
    return 'quadruped';
  }
  return 'heavy';
}

/**
 * Smooth 60 FPS Ngọc Rồng Online-style Monster Animation & Choreography Controller.
 * Drives velocity-matched stride/hop/wingbeat cycles, 3-phase attack choreography (windup -> lunge -> recovery),
 * and juicy hit-stun flinch without cardboard sliding or 20Hz snapping.
 */
export class MonsterAnimController {
  public curX: number;
  public curY: number;
  public archetype: MonsterArchetype;
  public monsterType: MonsterTypeId;
  public exactSheet: boolean;
  public boss10Sheet: boolean;
  public boss8Sheet: boolean;
  private jumpSlamElapsed = 0;

  private baseScale: number;
  private baseShadowScale: number;
  private phase: number;
  private strideClock = 0;
  private lastStepIndex = -1;

  // 3-phase attack choreography timer
  private attackActive = false;
  private attackElapsed = 0;
  private attackFacing: 1 | -1 = 1;
  private attackWindupFired = false;
  private attackStrikeFired = false;

  // Hit-stun recoil spring
  private hitElapsed = 999;
  private recoilX = 0;

  constructor(
    type: MonsterTypeId,
    startX: number,
    startY: number,
    baseScale: number,
    baseShadowScale: number,
    exactSheet = false,
    boss10Sheet = false,
    boss8Sheet = false
  ) {
    this.monsterType = type;
    this.archetype = getMonsterArchetype(type);
    this.exactSheet = exactSheet;
    this.boss10Sheet = boss10Sheet;
    this.boss8Sheet = boss8Sheet;
    this.curX = startX;
    this.curY = startY;
    this.baseScale = baseScale;
    this.baseShadowScale = baseShadowScale;
    this.phase = Math.random() * Math.PI * 2;
  }

  public triggerAttack(facing: 1 | -1): void {
    this.attackActive = true;
    this.attackElapsed = 0;
    this.attackFacing = facing;
    this.attackWindupFired = false;
    this.attackStrikeFired = false;
  }

  public triggerHit(pushDir: 1 | -1, isBoss = false): void {
    this.hitElapsed = 0;
    this.recoilX = pushDir * (isBoss ? 10 : 20);
  }

  public snapTo(x: number, y: number): void {
    this.curX = x;
    this.curY = y;
    this.recoilX = 0;
    this.attackActive = false;
  }

  public update(
    dt: number,
    targetX: number,
    targetY: number,
    facing: 1 | -1,
    serverState: string,
    groundY: number
  ): MonsterRigOutput {
    const prevX = this.curX;
    const smoothAlpha = 1 - Math.exp(-13.5 * dt);
    this.curX = Phaser.Math.Linear(this.curX, targetX, smoothAlpha);
    this.curY = Phaser.Math.Linear(this.curY, targetY, 1 - Math.exp(-10 * dt));

    const vx = (this.curX - prevX) / Math.max(0.001, dt);
    const speed = Math.abs(vx);
    const isMoving = speed > 14 || serverState === 'walk' || serverState === 'chase';
    const isChasing = serverState === 'chase' || speed > 85;

    this.recoilX = Phaser.Math.Linear(this.recoilX, 0, 1 - Math.exp(-15 * dt));
    this.hitElapsed += dt;

    let frameIndex = 0;
    let offX = this.recoilX;
    let offY = 0;
    let sx = this.baseScale;
    let sy = this.baseScale;
    let angleDeg = 0;
    let triggerStepDust = false;
    let triggerStrikeVfx = false;
    let triggerWindupGlint = false;

    // 0. 8-Frame Dedicated Boss Sheet (Hắc Sát Ma Tôn: 0-1=idle, 2=walk, 3=dash, 4=windup, 5=cleave, 6=ultimate, 7=hit)
    if (this.boss8Sheet) {
      this.strideClock += dt * (isChasing ? 7.5 : 3.2);
      if (this.hitElapsed < 0.22) {
        frameIndex = 7;
        angleDeg = -facing * 4;
      } else if (serverState === 'dash_rush' || serverState === 'teleport_strike') {
        frameIndex = 3;
        angleDeg = facing * 6;
        offY = -6;
        triggerStepDust = Math.floor(this.strideClock) !== this.lastStepIndex;
        this.lastStepIndex = Math.floor(this.strideClock);
      } else if (serverState === 'windup') {
        frameIndex = 4;
        sx = this.baseScale * 1.04;
        sy = this.baseScale * 0.97;
      } else if (serverState === 'blast' || serverState === 'jump_slam') {
        frameIndex = 6;
        sx = this.baseScale * 1.05;
        sy = this.baseScale * 1.03;
      } else if (this.attackActive || serverState === 'attack') {
        this.attackElapsed += dt;
        if (this.attackElapsed < 0.18) {
          frameIndex = 4; // Windup sword overhead
          offX -= this.attackFacing * 10;
        } else if (this.attackElapsed < 0.48) {
          frameIndex = 5; // Heavy crimson crescent cleave!
          offX += this.attackFacing * 24;
          if (!this.attackStrikeFired) {
            this.attackStrikeFired = true;
            triggerStrikeVfx = true;
          }
        } else {
          this.attackActive = false;
          frameIndex = 0;
        }
      } else if (isMoving) {
        frameIndex = Math.floor(this.strideClock) % 2 === 0 ? 2 : 3;
        const bob = Math.abs(Math.sin(this.strideClock * Math.PI * 0.5)) * 7;
        offY = -bob;
        angleDeg = facing * 2.5;
        if (Math.floor(this.strideClock) !== this.lastStepIndex) {
          this.lastStepIndex = Math.floor(this.strideClock);
          triggerStepDust = true;
        }
      } else {
        frameIndex = Math.floor(this.strideClock * 0.65) % 2; // Smooth idle 1 <-> idle 2!
        const breathe = Math.sin(this.strideClock * 1.4 + this.phase) * 0.025;
        sy = this.baseScale * (1 + breathe);
        sx = this.baseScale * (1 - breathe * 0.5);
      }
      return {
        x: this.curX + offX,
        y: this.curY + offY,
        frameIndex,
        scaleX: sx,
        scaleY: sy,
        angleDeg,
        shadowX: this.curX,
        shadowScaleX: this.baseShadowScale,
        shadowAlpha: 0.5,
        triggerStepDust,
        triggerStrikeVfx,
        triggerWindupGlint,
      };
    }

    // 1. Flying Demon Bat (exact reference sheet: 0=fly_wide, 1=fly_flap, 2=swoop, 3=crimson_slash)
    if (this.archetype === 'flyer') {
      const flapRate = isChasing || this.attackActive ? 9.5 : 6.2;
      this.strideClock += dt * flapRate;
      frameIndex = this.exactSheet
        ? isChasing ? 2 : Math.floor(this.strideClock) % 2
        : Math.floor(this.strideClock) % 4;
      const hover = Math.sin(this.strideClock * (Math.PI * 0.5) + this.phase) * 9;
      offY = hover;
      angleDeg = isChasing ? facing * 10 : Math.sin(this.strideClock * 0.4) * 3;

      if (this.attackActive) {
        this.attackElapsed += dt;
        if (this.attackElapsed < 0.2) {
          if (this.exactSheet) frameIndex = 2; // Swoop down windup!
          if (!this.attackWindupFired) {
            this.attackWindupFired = true;
            triggerWindupGlint = true;
          }
          offX -= this.attackFacing * 16 * (this.attackElapsed / 0.2);
          offY -= 14 * (this.attackElapsed / 0.2);
          angleDeg = -this.attackFacing * 10;
        } else if (this.attackElapsed < 0.44) {
          if (this.exactSheet) frameIndex = 3; // Exact crimson crescent slash pose!
          if (!this.attackStrikeFired) {
            this.attackStrikeFired = true;
            triggerStrikeVfx = !this.exactSheet; // Slash already painted in Frame 3!
          }
          const p = (this.attackElapsed - 0.2) / 0.24;
          offX += this.attackFacing * Phaser.Math.Linear(-16, 42, Math.min(1, p * 1.4));
          offY += Phaser.Math.Linear(-14, 24, Math.min(1, p * 1.4));
          angleDeg = this.attackFacing * 14;
        } else if (this.attackElapsed < 0.62) {
          if (this.exactSheet) frameIndex = 0;
          const p = (this.attackElapsed - 0.44) / 0.18;
          offX += this.attackFacing * Phaser.Math.Linear(42, 0, p);
          offY += Phaser.Math.Linear(24, 0, p);
          angleDeg = this.attackFacing * Phaser.Math.Linear(14, 0, p);
        } else {
          this.attackActive = false;
        }
      }

      if (this.hitElapsed < 0.18) {
        const hp = 1 - this.hitElapsed / 0.18;
        sx = this.baseScale * (1 - 0.12 * hp);
        sy = this.baseScale * (1 + 0.14 * hp);
        angleDeg = -facing * 18 * hp;
      }

      const alt = Math.max(0, groundY - (this.curY + offY));
      return {
        frameIndex,
        x: this.curX + offX,
        y: this.curY + offY,
        scaleX: sx,
        scaleY: sy,
        angleDeg,
        shadowX: this.curX + offX * 0.4,
        shadowScaleX: Math.max(0.32, this.baseShadowScale * (1 - alt / 340)),
        shadowAlpha: Math.max(0.18, 0.46 - alt / 550),
        triggerStepDust: false,
        triggerStrikeVfx,
        triggerWindupGlint,
      };
    }

    // 1A. Doanh Trại 10-Pose Multi-Action Boss Spritesheets
    // (0=Idle, 1=WalkA, 2=WalkB, 3=Windup, 4=DashRush, 5=HeavySlash, 6=JumpSlam, 7=UltimateCast, 8=GuardAura, 9=Hurt)
    if (this.boss10Sheet) {
      if (serverState === 'jump_slam') {
        this.jumpSlamElapsed += dt;
      } else {
        this.jumpSlamElapsed = 0;
      }

      if (this.hitElapsed < 0.24 || serverState === 'hit') {
        frameIndex = 9;
        const hp = Math.max(0.25, 1 - this.hitElapsed / 0.24);
        sx = this.baseScale * (1 - 0.08 * hp);
        sy = this.baseScale * (1 + 0.09 * hp);
        angleDeg = -facing * 9 * hp;
      } else if (serverState === 'guard') {
        frameIndex = 8;
        this.strideClock += dt * 6;
        sx = this.baseScale * (1 + Math.sin(this.strideClock) * 0.03);
        sy = this.baseScale * (1 - Math.sin(this.strideClock) * 0.02);
      } else if (serverState === 'windup') {
        frameIndex = 3;
        this.strideClock += dt * 26;
        offX += Math.sin(this.strideClock) * 5;
        sx = this.baseScale * 1.07;
        sy = this.baseScale * 0.92;
        if (!this.attackWindupFired) {
          this.attackWindupFired = true;
          triggerWindupGlint = true;
        }
      } else if (serverState === 'dash_rush') {
        frameIndex = 4;
        this.attackWindupFired = false;
        this.strideClock += dt * 18;
        offY = -Math.abs(Math.sin(this.strideClock)) * 10;
        angleDeg = facing * 8;
        sx = this.baseScale * 1.08;
        sy = this.baseScale * 0.94;
        triggerStepDust = true;
      } else if (serverState === 'jump_slam') {
        frameIndex = 6;
        const p = Math.min(1, this.jumpSlamElapsed / 0.55);
        offY = -Math.sin(p * Math.PI) * 128;
        angleDeg = facing * (p < 0.5 ? -8 : 12);
        sx = this.baseScale * (p > 0.85 ? 1.14 : 1.02);
        sy = this.baseScale * (p > 0.85 ? 0.86 : 1.04);
      } else if (serverState === 'teleport_strike') {
        frameIndex = 7;
        this.strideClock += dt * 20;
        offX += Math.sin(this.strideClock) * 6;
        sx = this.baseScale * 1.05;
        sy = this.baseScale * 1.05;
      } else if (serverState === 'blast') {
        frameIndex = 7;
        this.strideClock += dt * 10;
        offY = -8 + Math.sin(this.strideClock) * 4;
        sx = this.baseScale * 1.06;
        sy = this.baseScale * 1.02;
      } else if (this.attackActive) {
        this.attackElapsed += dt;
        if (this.attackElapsed < 0.16) {
          frameIndex = 3;
          if (!this.attackWindupFired) {
            this.attackWindupFired = true;
            triggerWindupGlint = true;
          }
          offX -= this.attackFacing * 16 * (this.attackElapsed / 0.16);
        } else if (this.attackElapsed < 0.56) {
          frameIndex = 5;
          if (!this.attackStrikeFired) {
            this.attackStrikeFired = true;
            triggerStrikeVfx = true;
            triggerStepDust = true;
          }
          const p = Math.min(1, (this.attackElapsed - 0.16) / 0.16);
          offX += this.attackFacing * Phaser.Math.Linear(-16, 48, p);
          angleDeg = this.attackFacing * 6;
        } else if (this.attackElapsed < 0.72) {
          frameIndex = 0;
          const p = (this.attackElapsed - 0.56) / 0.16;
          offX += this.attackFacing * Phaser.Math.Linear(48, 0, p);
        } else {
          this.attackActive = false;
        }
      } else if (isMoving) {
        this.attackWindupFired = false;
        this.strideClock += dt * (isChasing ? 9.5 : 6.5);
        const stepIdx = Math.floor(this.strideClock);
        frameIndex = stepIdx % 2 === 0 ? 1 : 2; // True 2-frame stride cycle!
        const arc = Math.sin((this.strideClock - stepIdx) * Math.PI);
        offY = -arc * (isChasing ? 16 : 10);
        angleDeg = facing * (arc * 5.5 - 1.5);
        if (stepIdx !== this.lastStepIndex) {
          this.lastStepIndex = stepIdx;
          triggerStepDust = true;
        }
      } else {
        this.attackWindupFired = false;
        frameIndex = 0;
        this.strideClock += dt * 3.0;
        const b = Math.sin(this.strideClock + this.phase);
        offY = -Math.max(0, b) * 4;
        sx = this.baseScale * (1 - b * 0.022);
        sy = this.baseScale * (1 + b * 0.032);
      }

      const lift = Math.max(0, -offY);
      return {
        frameIndex,
        x: this.curX + offX,
        y: this.curY + offY,
        scaleX: sx,
        scaleY: sy,
        angleDeg,
        shadowX: this.curX + offX * 0.35,
        shadowScaleX: Math.max(0.45, this.baseShadowScale * (1 - lift / 260)),
        shadowAlpha: Math.max(0.2, 0.5 - lift / 360),
        triggerStepDust,
        triggerStrikeVfx,
        triggerWindupGlint,
      };
    }

    // 1B. Wixel Living 4-Pose HD Spritesheets (0=Idle, 1=Move/Run/Hop/Glide, 2=Attack, 3=Hurt!)
    if (this.exactSheet) {
      const isBoss = this.monsterType === 'cuu_vi_ho_tien';
      const isHop = this.monsterType === 'tho_ngoc';
      const isQuad = this.monsterType === 'ho_ly_tieu';

      if (this.hitElapsed < 0.24 || serverState === 'hit') {
        frameIndex = 3; // Exact hand-drawn Hurt pose!
        const hp = Math.max(0.25, 1 - this.hitElapsed / 0.24);
        sx = this.baseScale * (1 - 0.08 * hp);
        sy = this.baseScale * (1 + 0.09 * hp);
        angleDeg = -facing * 9 * hp;
      } else if (serverState === 'tail_sweep' || serverState === 'blossom_burst' || serverState === 'fox_clone') {
        frameIndex = 2; // Exact Boss casting/attack pose!
        this.strideClock += dt * 7;
        offY = -12 + Math.sin(this.strideClock) * 6;
        sx = this.baseScale * (1 + Math.sin(this.strideClock) * 0.03);
        sy = this.baseScale * (1 - Math.sin(this.strideClock) * 0.02);
      } else if (this.attackActive) {
        this.attackElapsed += dt;
        if (this.attackElapsed < 0.16) {
          // Windup coil before strike
          frameIndex = 0;
          if (!this.attackWindupFired) {
            this.attackWindupFired = true;
            triggerWindupGlint = true;
          }
          const p = this.attackElapsed / 0.16;
          offX -= this.attackFacing * 18 * p;
          sx = this.baseScale * (1 + 0.06 * p);
          sy = this.baseScale * (1 - 0.06 * p);
        } else if (this.attackElapsed < 0.58) {
          // Hold exact hand-drawn Wixel Attack pose (Frame 2) cleanly for 420ms so player clearly sees claw arc / staff smash / Moon Orb / Fox Fire!
          frameIndex = 2;
          if (!this.attackStrikeFired) {
            this.attackStrikeFired = true;
            triggerStepDust = !isBoss;
          }
          const p = (this.attackElapsed - 0.16) / 0.42;
          const ease = 1 - Math.pow(1 - Math.min(1, p * 2.2), 3);
          offX += this.attackFacing * Phaser.Math.Linear(-18, isBoss ? 30 : 44, ease);
          offY = -Math.sin(Math.min(1, p * 1.4) * Math.PI) * (isQuad ? 18 : isHop ? 14 : 6);
        } else if (this.attackElapsed < 0.74) {
          frameIndex = 0;
          const p = (this.attackElapsed - 0.58) / 0.16;
          offX += this.attackFacing * Phaser.Math.Linear(isBoss ? 30 : 44, 0, p);
        } else {
          this.attackActive = false;
        }
      } else if (isMoving) {
        // Clear, unmistakable living stride/hop cadence (3.4-4.4 cycles/sec so every pose reads cleanly!)
        const rate = isQuad ? (isChasing ? 4.8 : 3.6) : isHop ? (isChasing ? 4.4 : 3.4) : isBoss ? 3.2 : 3.6;
        this.strideClock += dt * rate;
        const stepIdx = Math.floor(this.strideClock);
        const frac = this.strideClock - stepIdx;
        // Frame 1 (mid-air hop / running lunge / marching step / boss glide) clearly shown on every stride!
        frameIndex = isBoss ? 1 : stepIdx % 2 === 0 ? 1 : 0;
        const arc = Math.sin(frac * Math.PI);
        if (stepIdx % 2 === 0 && stepIdx !== this.lastStepIndex && !isBoss) {
          this.lastStepIndex = stepIdx;
          triggerStepDust = true;
        }
        if (isBoss) {
          offY = -12 + Math.sin(this.strideClock * 1.4 + this.phase) * 11;
          angleDeg = facing * 5.5;
        } else if (isHop) {
          // Thỏ Ngọc: big unmistakable hop when in Frame 1 (mid-air pose), crouched land in Frame 0!
          offY = frameIndex === 1 ? -arc * (isChasing ? 36 : 28) : 0;
          sx = this.baseScale * (frameIndex === 1 ? 0.96 : 1.06);
          sy = this.baseScale * (frameIndex === 1 ? 1.05 : 0.94);
        } else if (isQuad) {
          offY = frameIndex === 1 ? -arc * (isChasing ? 18 : 12) : 0;
          angleDeg = frameIndex === 1 ? facing * (arc * 7) : 0;
        } else {
          offY = frameIndex === 1 ? -arc * 10 : 0;
          angleDeg = facing * (frameIndex === 1 ? 4.5 : -2.5);
        }
      } else {
        // Lively breathing Idle (Frame 0)
        frameIndex = 0;
        this.strideClock += dt * 2.8;
        const breath = Math.sin(this.strideClock + this.phase);
        if (isBoss) {
          offY = -6 + breath * 8;
        } else if (isHop) {
          offY = -Math.max(0, breath) * 7;
        } else {
          offY = -Math.max(0, breath) * 3;
        }
        sx = this.baseScale * (1 - breath * 0.022);
        sy = this.baseScale * (1 + breath * 0.032);
      }

      const lift = Math.max(0, -offY);
      return {
        frameIndex,
        x: this.curX + offX,
        y: this.curY + offY,
        scaleX: sx,
        scaleY: sy,
        angleDeg,
        shadowX: this.curX + offX * 0.35,
        shadowScaleX: Math.max(0.45, this.baseShadowScale * (1 - lift * 0.01)),
        shadowAlpha: Math.max(0.24, 0.48 - lift * 0.006),
        triggerStepDust,
        triggerStrikeVfx: false,
        triggerWindupGlint,
      };
    }

    // 2. Ground & Floater Archetypes (10-frame smooth sheet: 0-1=idle, 2-5=4-frame walk/float, 6=windup, 7-8=attack, 9=hit)
    if (this.hitElapsed < 0.2 || serverState === 'hit') {
      frameIndex = 9;
      const hp = Math.max(0.25, 1 - this.hitElapsed / 0.2);
      sx = this.baseScale * (1 - 0.11 * hp);
      sy = this.baseScale * (1 + 0.13 * hp);
      angleDeg = -facing * 10 * hp;
    } else if (this.attackActive) {
      this.attackElapsed += dt;
      if (this.attackElapsed < 0.2) {
        // Phase 1: NRO Windup Telegraph (Frame 6)
        frameIndex = 6;
        if (!this.attackWindupFired) {
          this.attackWindupFired = true;
          triggerWindupGlint = true;
        }
        const p = this.attackElapsed / 0.2;
        offX -= this.attackFacing * 16 * p;
        sx = this.baseScale * (1 + 0.05 * p);
        sy = this.baseScale * (1 - 0.06 * p);
      } else if (this.attackElapsed < 0.36) {
        // Phase 2: Snappy Forward Lunge Peak (Frame 7)
        frameIndex = 7;
        if (!this.attackStrikeFired) {
          this.attackStrikeFired = true;
          triggerStrikeVfx = true;
          triggerStepDust = this.archetype !== 'floater';
        }
        const p = (this.attackElapsed - 0.2) / 0.16;
        const ease = 1 - Math.pow(1 - p, 3);
        offX += this.attackFacing * Phaser.Math.Linear(-16, 42, ease);
        offY = -Math.sin(p * Math.PI) * (this.archetype === 'quadruped' ? 14 : 6);
        sx = this.baseScale * 1.05;
        sy = this.baseScale * 0.96;
      } else if (this.attackElapsed < 0.56) {
        // Phase 3: Smooth Follow-Through & Recovery Settle (Frame 8 -> Frame 0)
        const p = (this.attackElapsed - 0.36) / 0.2;
        frameIndex = p < 0.5 ? 8 : 0;
        offX += this.attackFacing * Phaser.Math.Linear(42, 0, p);
      } else {
        this.attackActive = false;
      }
    } else if (serverState === 'spin' || serverState === 'tail_sweep') {
      frameIndex = 7;
      this.strideClock += dt * 16;
      angleDeg = Math.sin(this.strideClock) * 14;
      offY = -10;
    } else if (serverState === 'ma_vuc' || serverState === 'blossom_burst' || serverState === 'fox_clone') {
      frameIndex = 6;
      this.strideClock += dt * 6;
      offY = -18 + Math.sin(this.strideClock) * 5;
    } else if (isMoving) {
      const rate =
        this.archetype === 'floater'
          ? isChasing ? 7.8 : 5.6
          : this.archetype === 'hopper'
            ? isChasing ? 8.8 : 6.4
            : this.archetype === 'quadruped'
              ? isChasing ? 11.5 : 8.2
              : isChasing ? 7.4 : 5.4;
      this.strideClock += dt * rate;
      const stepIdx = Math.floor(this.strideClock);
      // Cycle smoothly through all 4 walk/float frames (2 -> 3 -> 4 -> 5)!
      frameIndex = 2 + (stepIdx % 4);

      const frac = this.strideClock - stepIdx;
      const arc = Math.sin(frac * Math.PI);

      if (stepIdx % 2 === 0 && stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        triggerStepDust = this.archetype !== 'floater';
      }

      if (this.archetype === 'floater') {
        // Graceful continuous mid-air floating sine-wave glide + banking tilt!
        offY = Math.sin(this.strideClock * 1.15 + this.phase) * 14;
        angleDeg = facing * (isChasing ? 9 : 5) + Math.sin(this.strideClock * 0.7 + this.phase) * 3.5;
        sx = this.baseScale * (1 + Math.sin(this.strideClock * 1.4 + this.phase) * 0.035);
        sy = this.baseScale * (1 - Math.sin(this.strideClock * 1.4 + this.phase) * 0.03);
        triggerStepDust = false;
      } else if (this.archetype === 'hopper') {
        offY = -arc * (isChasing ? 28 : 20);
        sx = this.baseScale * (1 + (0.45 - arc) * 0.18);
        sy = this.baseScale * (1 - (0.45 - arc) * 0.18);
      } else if (this.archetype === 'quadruped') {
        offY = -arc * (isChasing ? 16 : 11);
        angleDeg = facing * (arc * 6.5 - 2);
      } else {
        // Heavy deliberate stomp with weight shift
        offY = -arc * 9;
        angleDeg = facing * (stepIdx % 2 === 0 ? 3.5 : -2.2);
      }
    } else {
      // Lively, clearly visible Idle animation (never looks like a frozen statue!)
      this.strideClock += dt * (this.archetype === 'floater' ? 3.2 : 2.8);
      const breathWave = Math.sin(this.strideClock + this.phase);
      frameIndex = breathWave > 0.1 ? 1 : 0;
      if (this.archetype === 'floater') {
        offY = breathWave * 13;
        angleDeg = Math.cos(this.strideClock * 0.8 + this.phase) * 4.5;
        sx = this.baseScale * (1 + breathWave * 0.03);
        sy = this.baseScale * (1 - breathWave * 0.025);
      } else if (this.archetype === 'hopper') {
        const hopIdle = Math.max(0, breathWave);
        offY = -hopIdle * 8;
        sx = this.baseScale * (1 + (0.3 - hopIdle) * 0.08);
        sy = this.baseScale * (1 - (0.3 - hopIdle) * 0.08);
      } else {
        offY = -Math.max(0, breathWave) * 3.5;
        sx = this.baseScale * (1 - breathWave * 0.024);
        sy = this.baseScale * (1 + breathWave * 0.036);
      }
    }

    const lift = this.archetype === 'floater' ? Math.max(0, groundY - (this.curY + offY)) : Math.max(0, -offY);
    return {
      frameIndex,
      x: this.curX + offX,
      y: this.curY + offY,
      scaleX: sx,
      scaleY: sy,
      angleDeg,
      shadowX: this.curX + offX * 0.35,
      shadowScaleX:
        this.archetype === 'floater'
          ? Math.max(0.32, this.baseShadowScale * (1 - lift / 360))
          : Math.max(0.45, this.baseShadowScale * (1 - lift * 0.01)),
      shadowAlpha:
        this.archetype === 'floater'
          ? Math.max(0.18, 0.45 - lift / 560)
          : Math.max(0.24, 0.48 - lift * 0.006),
      triggerStepDust,
      triggerStrikeVfx,
      triggerWindupGlint,
    };
  }
}
