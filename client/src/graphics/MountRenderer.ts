import Phaser from 'phaser';
import { MOUNT_DEFINITIONS, MountAnimState } from '@shared/types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

function drawCraneBody(
  ctx: CanvasRenderingContext2D,
  legMode: 'stand' | 'crouch' | 'air',
  headPitchDeg = 0
): void {
  const cx = 110;
  const cy = 116;

  // 1. Legs (golden-amber with subtle red-brown joints)
  ctx.save();
  ctx.strokeStyle = '#d98a2b';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (legMode === 'stand') {
    // Back leg
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 16);
    ctx.lineTo(cx - 12, cy + 40);
    ctx.lineTo(cx - 6, cy + 62);
    ctx.lineTo(cx + 4, cy + 64);
    ctx.stroke();
    // Front leg
    ctx.strokeStyle = '#f59f00';
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 16);
    ctx.lineTo(cx + 4, cy + 40);
    ctx.lineTo(cx + 12, cy + 62);
    ctx.lineTo(cx + 24, cy + 64);
    ctx.stroke();
  } else if (legMode === 'crouch') {
    // Slightly bent legs for takeoff/landing
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 14);
    ctx.lineTo(cx - 20, cy + 36);
    ctx.lineTo(cx - 4, cy + 56);
    ctx.lineTo(cx + 8, cy + 58);
    ctx.stroke();
    ctx.strokeStyle = '#f59f00';
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 14);
    ctx.lineTo(cx - 4, cy + 36);
    ctx.lineTo(cx + 14, cy + 56);
    ctx.lineTo(cx + 26, cy + 58);
    ctx.stroke();
  } else {
    // Elegantly tucked legs trailing back during flight
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 16);
    ctx.lineTo(cx - 34, cy + 28);
    ctx.lineTo(cx - 56, cy + 34);
    ctx.stroke();
    ctx.strokeStyle = '#f59f00';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy + 16);
    ctx.lineTo(cx - 22, cy + 30);
    ctx.lineTo(cx - 44, cy + 38);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Flowing White-to-Blue Tail Plumes
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const tg = ctx.createLinearGradient(cx - 28, cy + 2, cx - 82, cy + 8 + i * 7);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.6, '#a5d8ff');
    tg.addColorStop(1, '#339af0');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#1c3554';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 2 + i * 4);
    ctx.quadraticCurveTo(cx - 58, cy - 6 + i * 8, cx - 84 + i * 6, cy + 8 + i * 9);
    ctx.quadraticCurveTo(cx - 54, cy + 12 + i * 6, cx - 24, cy + 12 + i * 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 3. White Crane Torso (pearl gradient + crisp dark-navy outline)
  ctx.save();
  const bodyGrad = ctx.createRadialGradient(cx + 8, cy - 8, 6, cx, cy + 4, 48);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.68, '#eef6ff');
  bodyGrad.addColorStop(1, '#b8d8f8');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#1b2c42';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 42, 23, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. Ornate Golden-Blue Immortal Saddle on back
  ctx.fillStyle = '#1c7ed6';
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(cx - 24, cy - 17, 42, 18, 7);
  ctx.fill();
  ctx.stroke();
  // Gold saddle trim & front/rear pommel
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(cx - 20, cy - 15, 4.5, 0, Math.PI * 2);
  ctx.arc(cx + 14, cy - 15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Golden chest strap
  ctx.strokeStyle = '#fab005';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 14, cy - 10);
  ctx.quadraticCurveTo(cx + 34, cy + 2, cx + 22, cy + 19);
  ctx.stroke();
  ctx.restore();

  // 5. Graceful S-Curved White Neck & Head + Crimson Crown + Golden Beak
  ctx.save();
  ctx.translate(cx + 30, cy - 2);
  ctx.rotate((headPitchDeg * Math.PI) / 180);

  // Neck
  const neckGrad = ctx.createLinearGradient(0, 6, 28, -42);
  neckGrad.addColorStop(0, '#eef6ff');
  neckGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = neckGrad;
  ctx.strokeStyle = '#1b2c42';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.bezierCurveTo(10, 6, 14, -22, 20, -40);
  ctx.lineTo(34, -36);
  ctx.bezierCurveTo(28, -14, 24, 14, 6, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(30, -40, 14, 11, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crimson Immortal Crane Crown (đỉnh hạc đỏ rực!)
  ctx.fillStyle = '#e03131';
  ctx.beginPath();
  ctx.ellipse(26, -49, 8.5, 4.8, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Golden-Orange Pointed Beak
  const beakGrad = ctx.createLinearGradient(40, -42, 66, -38);
  beakGrad.addColorStop(0, '#ffd43b');
  beakGrad.addColorStop(1, '#f76707');
  ctx.fillStyle = beakGrad;
  ctx.strokeStyle = '#5c2d0c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(41, -44);
  ctx.lineTo(66, -38);
  ctx.lineTo(41, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye with gold highlight
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(33, -41, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(34, -42, 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCraneWing(ctx: CanvasRenderingContext2D, phase: 0 | 1 | 2 | 3, isBack: boolean): void {
  // Wing pivot is at (110, 108)
  ctx.save();
  ctx.translate(110, 108);
  const alpha = isBack ? 0.85 : 1.0;
  ctx.globalAlpha = alpha;

  // 4 distinct wingbeat poses:
  // 0 = High Upstroke, 1 = Wide Spread Glide, 2 = Powerful Downstroke, 3 = Soft Tucked Idle
  const rotMap = [-0.62, -0.12, 0.48, 0.22];
  const scaleYMap = [1.08, 0.92, 1.05, 0.62];
  ctx.rotate(rotMap[phase]);
  ctx.scale(1, scaleYMap[phase]);

  // Layered white-to-azure feathers (matching Hạc Tiên reference!)
  const feathers = 6;
  for (let i = 0; i < feathers; i++) {
    const ang = -0.35 - i * 0.14;
    const len = 84 - i * 7;
    ctx.save();
    ctx.rotate(ang);
    const fg = ctx.createLinearGradient(0, 0, -len, -10);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.52, '#d0ebff');
    fg.addColorStop(0.82, '#4dabf7');
    fg.addColorStop(1, '#1971c2');
    ctx.fillStyle = fg;
    ctx.strokeStyle = isBack ? '#2c4c70' : '#1b2c42';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.quadraticCurveTo(-len * 0.55, -20, -len, -4);
    ctx.quadraticCurveTo(-len * 0.52, 12, 4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Soft bright inner wing shoulder coverts
  const sh = ctx.createRadialGradient(-14, -4, 4, -18, -4, 34);
  sh.addColorStop(0, '#ffffff');
  sh.addColorStop(1, '#a5d8ff');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(-18, -4, 28, 13, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function generateAllMountTextures(scene: Phaser.Scene): void {
  // Preload Hạc Tiên portrait icon
  for (const def of Object.values(MOUNT_DEFINITIONS)) {
    const iconKey = `${def.id}_icon`;
    if (!scene.textures.exists(iconKey) && def.iconPath) {
      // Icon is used in HTML DOM directly; Phaser textures are generated below
    }
  }

  // Generate Hạc Tiên body poses (transparent 220x200)
  const bodyModes: Array<{ key: string; leg: 'stand' | 'crouch' | 'air'; pitch: number }> = [
    { key: 'mount_hac_tien_body_ground', leg: 'stand', pitch: 0 },
    { key: 'mount_hac_tien_body_crouch', leg: 'crouch', pitch: -6 },
    { key: 'mount_hac_tien_body_air', leg: 'air', pitch: 4 },
  ];
  for (const bm of bodyModes) {
    if (!scene.textures.exists(bm.key)) {
      const [c, ctx] = makeCanvas(220, 200);
      drawCraneBody(ctx, bm.leg, bm.pitch);
      scene.textures.addCanvas(bm.key, c);
    }
  }

  // Generate 4 wingbeat phases (back & front wings)
  for (let p = 0 as 0 | 1 | 2 | 3; p <= 3; p = (p + 1) as 0 | 1 | 2 | 3) {
    const backKey = `mount_hac_tien_wing_back_${p}`;
    if (!scene.textures.exists(backKey)) {
      const [c, ctx] = makeCanvas(220, 200);
      drawCraneWing(ctx, p, true);
      scene.textures.addCanvas(backKey, c);
    }
    const frontKey = `mount_hac_tien_wing_front_${p}`;
    if (!scene.textures.exists(frontKey)) {
      const [c, ctx] = makeCanvas(220, 200);
      drawCraneWing(ctx, p, false);
      scene.textures.addCanvas(frontKey, c);
    }
  }

  // Blue immortal cloud puff texture for takeoff / landing / flying trails
  if (!scene.textures.exists('mount_cloud_puff')) {
    const [c, ctx] = makeCanvas(76, 44);
    const g = ctx.createRadialGradient(38, 24, 4, 38, 24, 34);
    g.addColorStop(0, 'rgba(240, 250, 255, 0.95)');
    g.addColorStop(0.55, 'rgba(116, 192, 252, 0.72)');
    g.addColorStop(1, 'rgba(51, 154, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(24, 26, 13, 0, Math.PI * 2);
    ctx.arc(38, 19, 16, 0, Math.PI * 2);
    ctx.arc(52, 26, 12, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('mount_cloud_puff', c);
  }
}

/**
 * Modular, FPS-independent Flying Mount Renderer & Animation State Machine.
 * Renders Back Wing + Crane Body behind the rider (depth 9) and Front Wing in front (depth 11),
 * so the player's own CharacterRig sits naturally right on the golden saddle!
 */
export class MountRig {
  private readonly backContainer: Phaser.GameObjects.Container;
  private readonly frontContainer: Phaser.GameObjects.Container;
  private readonly glowSprite: Phaser.GameObjects.Image;
  private readonly backWing: Phaser.GameObjects.Image;
  private readonly bodySprite: Phaser.GameObjects.Image;
  private readonly frontWing: Phaser.GameObjects.Image;

  private mountId = 'mount_hac_tien';
  private baseScale = 0.72;
  private state: MountAnimState = 'idle';
  private animTime = 0;
  private curPitch = 0;
  private curBobY = 0;
  private lastTrailAt = 0;
  private visible = false;

  constructor(private scene: Phaser.Scene, x: number, y: number, mountId = 'mount_hac_tien') {
    this.mountId = MOUNT_DEFINITIONS[mountId] ? mountId : 'mount_hac_tien';
    const def = MOUNT_DEFINITIONS[this.mountId];
    this.baseScale = def.scaleHeight / 192;

    this.backContainer = scene.add.container(x, y).setDepth(39).setVisible(false);
    this.frontContainer = scene.add.container(x, y).setDepth(41).setVisible(false);

    this.glowSprite = scene.add
      .image(0, -48, 'spark_px')
      .setTint(def.trailColor)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.8)
      .setAlpha(0.24);

    this.backWing = scene.add
      .image(8, -10, `${this.mountId}_wing_back_3`)
      .setOrigin(0.5, 0.92)
      .setScale(this.baseScale);

    this.bodySprite = scene.add
      .image(0, 0, `${this.mountId}_body_ground`)
      .setOrigin(0.5, 0.92)
      .setScale(this.baseScale);

    this.frontWing = scene.add
      .image(-4, 2, `${this.mountId}_wing_front_3`)
      .setOrigin(0.5, 0.92)
      .setScale(this.baseScale);

    this.backContainer.add([this.glowSprite, this.backWing, this.bodySprite]);
    this.frontContainer.add([this.frontWing]);
  }

  public setMount(mountId: string): void {
    if (!MOUNT_DEFINITIONS[mountId] || this.mountId === mountId) return;
    this.mountId = mountId;
    const def = MOUNT_DEFINITIONS[mountId];
    const sheetKey = `sheet6_${mountId}`;
    const isSheetMount = this.scene.textures.exists(sheetKey);
    this.baseScale = isSheetMount ? def.scaleHeight / 256 : def.scaleHeight / 192;
    this.glowSprite.setTint(def.trailColor);
    this.backWing.setVisible(!isSheetMount).setScale(this.baseScale);
    this.frontWing.setVisible(!isSheetMount).setScale(this.baseScale);
    if (isSheetMount) {
      this.bodySprite.setTexture(sheetKey, 0).setOrigin(0.5, 0.88).setScale(this.baseScale);
    } else {
      this.bodySprite.setTexture(`${mountId}_body_ground`).setOrigin(0.5, 0.92).setScale(this.baseScale);
    }
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.backContainer.setVisible(visible);
    this.frontContainer.setVisible(visible);
  }

  public destroy(): void {
    this.backContainer.destroy(true);
    this.frontContainer.destroy(true);
  }

  /** Returns the exact world coordinates where the player's CharacterRig sits on the saddle. */
  public getRiderSeat(x: number, y: number, facing: 1 | -1): { x: number; y: number } {
    const def = MOUNT_DEFINITIONS[this.mountId] || MOUNT_DEFINITIONS.mount_hac_tien;
    return {
      x: x + def.seatOffsetX * facing,
      y: y + def.seatOffsetY + this.curBobY,
    };
  }

  public spawnCloudBurst(x: number, y: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      const puff = this.scene.add
        .image(x + Phaser.Math.Between(-26, 26), y - Phaser.Math.Between(4, 18), 'mount_cloud_puff')
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setScale(Phaser.Math.FloatBetween(0.55, 0.95))
        .setAlpha(0.82)
        .setDepth(8);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-34, 34),
        y: puff.y - Phaser.Math.Between(8, 22),
        scale: 1.35,
        alpha: 0,
        duration: Phaser.Math.Between(340, 480),
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  public update(
    x: number,
    y: number,
    facing: 1 | -1,
    nextState: MountAnimState,
    now: number,
    dt: number
  ): void {
    if (!this.visible) return;

    if (this.state !== nextState) {
      this.state = nextState;
      this.animTime = 0;
      if (nextState === 'takeoff' || nextState === 'landing') {
        this.spawnCloudBurst(x, y, 5);
      }
    }
    this.animTime += dt;

    // Select body texture, wing cycle, target pitch & smooth bob per FSM state
    let bodyKey = `${this.mountId}_body_ground`;
    let wingPhase: 0 | 1 | 2 | 3 = 3;
    let targetPitch = 0;
    let targetBob = 0;

    if (this.state === 'idle') {
      bodyKey = `${this.mountId}_body_ground`;
      // Gentle periodic wing flutter + breathing bob on ground
      const cycle = Math.floor(this.animTime * 2.4) % 4;
      wingPhase = cycle === 1 ? 1 : 3;
      targetBob = Math.sin(this.animTime * 3.0) * 2.2;
      targetPitch = 0;
    } else if (this.state === 'takeoff') {
      bodyKey = this.animTime < 0.12 ? `${this.mountId}_body_crouch` : `${this.mountId}_body_air`;
      const seq: Array<0 | 1 | 2 | 3> = [1, 0, 2, 1];
      wingPhase = seq[Math.floor(this.animTime * 12) % seq.length];
      targetPitch = -10;
      targetBob = -Math.sin(this.animTime * 10) * 4;
    } else if (this.state === 'fly_up') {
      bodyKey = `${this.mountId}_body_air`;
      const seq: Array<0 | 1 | 2 | 3> = [0, 1, 2, 1];
      wingPhase = seq[Math.floor(this.animTime * 11) % seq.length];
      targetPitch = -15;
      targetBob = Math.sin(this.animTime * 11) * 4.5;
    } else if (this.state === 'fly_down') {
      bodyKey = `${this.mountId}_body_air`;
      wingPhase = Math.floor(this.animTime * 3.5) % 2 === 0 ? 1 : 0;
      targetPitch = 13;
      targetBob = Math.sin(this.animTime * 5) * 2.5;
    } else if (this.state === 'landing') {
      bodyKey = this.animTime < 0.16 ? `${this.mountId}_body_crouch` : `${this.mountId}_body_ground`;
      wingPhase = this.animTime < 0.14 ? 1 : 3;
      targetPitch = -4;
      targetBob = 2;
    } else {
      // 'fly' — smooth horizontal flight
      bodyKey = `${this.mountId}_body_air`;
      const seq: Array<0 | 1 | 2 | 3> = [0, 1, 2, 1];
      wingPhase = seq[Math.floor(this.animTime * 8.2) % seq.length];
      targetPitch = 2;
      targetBob = Math.sin(this.animTime * 8.2) * 4.2;
    }

    const smooth = 1 - Math.exp(-14 * dt);
    this.curPitch = Phaser.Math.Linear(this.curPitch, targetPitch, smooth);
    this.curBobY = Phaser.Math.Linear(this.curBobY, targetBob, smooth);

    const sheetKey = `sheet6_${this.mountId}`;
    if (this.scene.textures.exists(sheetKey)) {
      // 6-pose HD Spritesheet Mount (Hoàng Kim Thần Long / Chu Tước Phượng Hoàng Lửa):
      // 0=Idle, 1=Takeoff, 2=Fly1, 3=Fly2, 4=FlyUp, 5=FlyDown/Landing
      const frameIdx =
        this.state === 'idle'
          ? Math.floor(this.animTime * 2.2) % 2 === 0
            ? 0
            : 2
          : this.state === 'takeoff'
            ? 1
            : this.state === 'fly_up'
              ? 4
              : this.state === 'fly_down' || this.state === 'landing'
                ? 5
                : Math.floor(this.animTime * 6.5) % 2 === 0
                  ? 2
                  : 3;
      this.backWing.setVisible(false);
      this.frontWing.setVisible(false);
      this.bodySprite.setTexture(sheetKey, frameIdx).setOrigin(0.5, 0.88).setScale(this.baseScale);
    } else {
      this.backWing.setVisible(true);
      this.frontWing.setVisible(true);
      const bWingKey = `${this.mountId}_wing_back_${wingPhase}`;
      const fWingKey = `${this.mountId}_wing_front_${wingPhase}`;
      if (this.bodySprite.texture.key !== bodyKey && this.scene.textures.exists(bodyKey)) {
        this.bodySprite.setTexture(bodyKey);
      }
      if (this.backWing.texture.key !== bWingKey && this.scene.textures.exists(bWingKey)) {
        this.backWing.setTexture(bWingKey);
      }
      if (this.frontWing.texture.key !== fWingKey && this.scene.textures.exists(fWingKey)) {
        this.frontWing.setTexture(fWingKey);
      }
    }

    // Apply unified position, clean horizontal flip (Turn), and smooth pitch
    const drawY = y + this.curBobY;
    const defTrail = MOUNT_DEFINITIONS[this.mountId]?.trailColor ?? 0x74c0fc;
    this.backContainer.setPosition(x, drawY).setScale(facing, 1).setAngle(this.curPitch * facing);
    this.frontContainer.setPosition(x, drawY).setScale(facing, 1).setAngle(this.curPitch * facing);

    // Subtle glowing aura pulse
    this.glowSprite.setAlpha(0.18 + Math.abs(Math.sin(now * 0.004)) * 0.14);

    // Rate-limited tinted cloud & fire/gold trail while airborne (optimized — max 1 puff per 135ms)
    if (
      (this.state === 'fly' || this.state === 'fly_up' || this.state === 'fly_down' || this.state === 'takeoff') &&
      now - this.lastTrailAt > 135
    ) {
      this.lastTrailAt = now;
      const puff = this.scene.add
        .image(x - facing * 34, drawY - 14 + Phaser.Math.Between(-8, 8), 'mount_cloud_puff')
        .setTint(defTrail)
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setScale(Phaser.Math.FloatBetween(0.45, 0.72))
        .setAlpha(0.68)
        .setDepth(8);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x - facing * 36,
        y: puff.y + (this.state === 'fly_up' ? 18 : 4),
        scale: 1.15,
        alpha: 0,
        duration: 380,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }
}
