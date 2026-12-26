import Phaser from 'phaser';
import { COSTUME_DEFINITIONS, EQUIPMENT_DEFINITIONS, MartialClassId } from '@shared/types';
import { CostumePose, getCostumeTextureKey } from './CostumePixelArt';

/**
 * Base Character Lock renderer:
 *  - Level 1 default (no gear): stage_<class>_t0 (shirtless base character)
 *  - Equipment overlay (Tier 1..4): stage_<class>_t1..t4 keeping 100% locked head/face/hair/style
 *  - Full Costume Transformation (Rule 4): ONLY when equipping 1 of the 3 special Costumes
 *  - Class-specific movement & flight VFX (Earth Sprint, Wind Dash + Wings/Cyclone, Flame Sprint + Phoenix Wings)
 */
export class CharacterRig {
  public readonly root: Phaser.GameObjects.Container;
  private readonly auraGlow: Phaser.GameObjects.Image;
  private readonly wingsSprite: Phaser.GameObjects.Image;
  private readonly cycloneSprite: Phaser.GameObjects.Image;
  private readonly kiChargeSprite: Phaser.GameObjects.Image;
  private readonly charSprite: Phaser.GameObjects.Sprite;
  private readonly punchFistSprite: Phaser.GameObjects.Image;
  private readonly weaponPivot: Phaser.GameObjects.Container;
  private readonly weaponSprite: Phaser.GameObjects.Image;

  private classId: MartialClassId;
  private gearTier = 0;
  private gearAuraColor: number | null = null;
  private maxEnhanceLevel = 0;
  private enhanceGroundRing!: Phaser.GameObjects.Ellipse;
  private enhanceBackHalo!: Phaser.GameObjects.Sprite;
  private costumeId: string | null = null;
  private weaponId: string | null = null;
  private baseScale = 0.45;
  private attackStartAt = 0;
  private attackKind: 'punch' | 'blast' | null = null;
  private punchComboStep: 1 | 2 | 3 = 1;
  private landSquashUntil = 0;
  private hurtUntil = 0;
  private lastGhostAt = 0;

  private curOffsetX = 0;
  private curOffsetY = 0;
  private curScaleX = 1;
  private curScaleY = 1;
  private curTilt = 0;
  private curWeaponAngle = -16;
  private curWeaponX = 22;
  private curWeaponY = -44;
  private curFistExt = 0;

  constructor(private scene: Phaser.Scene, x: number, y: number, classId: MartialClassId) {
    this.classId = classId;
    this.root = scene.add.container(x, y).setDepth(40);

    this.auraGlow = scene.add
      .image(0, -48, 'spark_px')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.0)
      .setAlpha(0.3)
      .setVisible(false);

    this.enhanceGroundRing = scene.add
      .ellipse(0, -2, 84, 24, 0x38d9ff, 0.28)
      .setStrokeStyle(2.5, 0x38d9ff, 0.9)
      .setVisible(false);

    this.enhanceBackHalo = scene.add
      .sprite(0, 8, scene.textures.exists('aura_dbz_sheet') ? 'aura_dbz_sheet' : 'spark_px', 0)
      .setOrigin(0.5, 0.94)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.68)
      .setAlpha(0.88)
      .setVisible(false);

    this.wingsSprite = scene.add
      .image(0, -56, 'vfx_wings_phong_anh')
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setScale(0.75)
      .setAlpha(0.88)
      .setVisible(false);

    this.cycloneSprite = scene.add
      .image(0, -4, 'vfx_cyclone_phong_anh')
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setScale(0.85)
      .setAlpha(0.82)
      .setVisible(false);

    this.kiChargeSprite = scene.add
      .image(0, -56, 'ki_charge_aura')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.05)
      .setAlpha(0.85)
      .setVisible(false);

    this.charSprite = scene.add.sprite(0, 0, `stage_${classId}_t0`).setOrigin(0.5, 0.97);

    // Extending/retracting martial arts punching fist overlay
    this.punchFistSprite = scene.add
      .image(18, -46, 'vfx_punch_fist')
      .setOrigin(0.15, 0.5)
      .setScale(0.85)
      .setAlpha(0)
      .setVisible(false);

    this.weaponPivot = scene.add.container(22, -44);
    this.weaponSprite = scene.add
      .image(0, 0, 'spark_px')
      .setOrigin(0.22, 0.78)
      .setScale(0.95)
      .setVisible(false);
    this.weaponPivot.add(this.weaponSprite);

    this.root.add([
      this.enhanceGroundRing,
      this.enhanceBackHalo,
      this.auraGlow,
      this.wingsSprite,
      this.cycloneSprite,
      this.kiChargeSprite,
      this.charSprite,
      this.punchFistSprite,
      this.weaponPivot,
    ]);
    this.applyTexture();
  }

  private applyTexture(pose: CostumePose | 'fly' = 'idle'): void {
    const visualTier = Math.min(4, this.gearTier);
    let key = `stage_${this.classId}_t${visualTier}`;
    let targetH = this.gearTier >= 4 ? 116 : 106;

    // RULE 4: Full Costume Transformation ONLY when wearing 1 of the special Costumes!
    // Height matched 1:1 with Tier-9 Thần Trang (targetH = 124) per user request!
    if (this.costumeId && COSTUME_DEFINITIONS[this.costumeId]) {
      const flyKey = getCostumeTextureKey(this.costumeId, 'fly');
      const costumePose: CostumePose =
        pose === 'fly' ? (this.scene.textures.exists(flyKey) ? 'fly' : 'run2') : pose;
      const cKey = getCostumeTextureKey(this.costumeId, costumePose);
      if (this.scene.textures.exists(cKey)) {
        key = cKey;
        targetH = 124;
      }
      this.auraGlow.setTint(COSTUME_DEFINITIONS[this.costumeId].auraColor).setVisible(true);
    } else {
      // Tier 9 Chí Tôn full 6-pose animated transformation (idle, run1, run2, attack1, attack2, fly)!
      const t9Pose = pose === 'skill' ? 'attack2' : pose;
      const t9PoseKey = `set_t9_${this.classId}_${t9Pose}`;
      const t9FallbackKey = `set_t9_${this.classId}`;
      if (this.gearTier >= 9 && (this.scene.textures.exists(t9PoseKey) || this.scene.textures.exists(t9FallbackKey))) {
        key = this.scene.textures.exists(t9PoseKey) ? t9PoseKey : t9FallbackKey;
        targetH = 124;
      } else if (!this.scene.textures.exists(key)) {
        key = `char_${this.classId}`;
      }
      if (this.gearTier >= 4) {
        const tierAura =
          this.gearAuraColor ??
          (this.classId === 'phong_anh' ? 0x66f0ff : this.classId === 'hoa_linh' ? 0xff6b2b : 0xffd43b);
        this.auraGlow.setTint(tierAura).setVisible(true);
      } else {
        this.auraGlow.setVisible(false);
      }
    }

    if (this.charSprite.texture.key !== key && this.scene.textures.exists(key)) {
      this.charSprite.setTexture(key);
    }
    this.charSprite.clearTint();
    this.baseScale = targetH / Math.max(1, this.charSprite.height);
    this.charSprite.setScale(this.baseScale);
  }

  public setAppearance(
    classId: MartialClassId,
    equippedWeapon: string | null,
    equippedArmor: string | null,
    equippedPants: string | null = null,
    equippedHead: string | null = null,
    equippedCostume: string | null = null,
    enhanceLevels?: Partial<Record<'weapon' | 'armor' | 'pants' | 'head', number>>
  ): void {
    // Compute highest equipped gear tier (0 = Lv.1 shirtless base, 1..9 = shop gear!)
    const equippedIds = [equippedArmor, equippedPants, equippedWeapon, equippedHead];
    let nextTier = 0;
    let nextAura: number | null = null;
    for (const id of equippedIds) {
      if (!id) continue;
      const item = EQUIPMENT_DEFINITIONS[id];
      if (item?.gearTier && item.gearTier >= nextTier) {
        nextTier = item.gearTier;
        if (item.gearTier >= 5) nextAura = item.tintHex;
      }
    }

    const nextEnh = Math.max(
      equippedWeapon ? enhanceLevels?.weapon || 0 : 0,
      equippedArmor ? enhanceLevels?.armor || 0 : 0,
      equippedPants ? enhanceLevels?.pants || 0 : 0,
      equippedHead ? enhanceLevels?.head || 0 : 0
    );
    this.maxEnhanceLevel = nextEnh;

    if (nextEnh >= 7) {
      const enhColor = nextEnh >= 10 ? 0xff3b30 : nextEnh === 9 ? 0xffd43b : nextEnh === 8 ? 0xcc5de8 : 0x38d9ff;
      this.enhanceGroundRing
        .setVisible(true)
        .setFillStyle(enhColor, nextEnh >= 10 ? 0.34 : 0.22)
        .setStrokeStyle(nextEnh >= 9 ? 3.2 : 2.4, nextEnh >= 10 ? 0xffd43b : enhColor, 0.92);
      if (this.scene.textures.exists('aura_dbz_sheet') && this.enhanceBackHalo.texture.key !== 'aura_dbz_sheet') {
        this.enhanceBackHalo.setTexture('aura_dbz_sheet', 0);
      }
      this.enhanceBackHalo
        .setVisible(true)
        .setTint(enhColor)
        .setAlpha(nextEnh >= 10 ? 0.96 : nextEnh === 9 ? 0.9 : nextEnh === 8 ? 0.84 : 0.78);
      nextAura = enhColor;
    } else {
      this.enhanceGroundRing.setVisible(false);
      this.enhanceBackHalo.setVisible(false);
    }

    if (
      this.classId !== classId ||
      this.gearTier !== nextTier ||
      this.gearAuraColor !== nextAura ||
      this.costumeId !== equippedCostume
    ) {
      this.classId = classId;
      this.gearTier = nextTier;
      this.gearAuraColor = nextAura;
      this.costumeId = equippedCostume;
      this.applyTexture('idle');
    }

    this.weaponId = equippedWeapon;
    this.weaponSprite.setVisible(false);
  }

  public triggerAttack(skill: 'punch' | 'blast', now: number, comboStep: 1 | 2 | 3 = 1): void {
    this.attackKind = skill;
    this.attackStartAt = now;
    this.punchComboStep = comboStep;
  }

  public triggerLandSquash(now: number): void {
    this.landSquashUntil = now + 130;
  }

  public flashHurt(): void {
    const now = this.scene.time.now;
    this.hurtUntil = now + 260;
    this.charSprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (this.charSprite?.active) this.charSprite.setTint(0xff6b6b);
    });
    this.scene.time.delayedCall(210, () => {
      if (this.charSprite?.active) this.charSprite.clearTint();
    });
  }

  private spawnAfterimage(x: number, y: number, facing: 1 | -1, tintHex: number, alpha = 0.42): void {
    const ghost = this.scene.add
      .image(x + this.curOffsetX * facing, y + this.curOffsetY, this.charSprite.texture.key)
      .setOrigin(0.5, 0.97)
      .setScale(this.baseScale * this.curScaleX * facing, this.baseScale * this.curScaleY)
      .setAngle(this.curTilt * facing)
      .setTint(tintHex)
      .setAlpha(alpha)
      .setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 185,
      ease: 'Cubic.easeOut',
      onComplete: () => ghost.destroy(),
    });
  }

  public setVisible(visible: boolean): void {
    this.root.setVisible(visible);
  }

  public getSpriteTextureKey(): string {
    return this.charSprite?.texture?.key || `char_${this.classId}`;
  }

  public destroy(): void {
    this.root.destroy(true);
  }

  public update(
    x: number,
    y: number,
    facing: 1 | -1,
    state: 'idle' | 'run' | 'jump' | 'fly' | 'punch' | 'blast' | 'charge' | 'dash' | 'dead' | 'mount_ride',
    now: number,
    dt: number
  ): void {
    this.root.setPosition(x, y);
    this.root.setScale(facing, 1); // auto flip theo hướng di chuyển

    const t = now * 0.008;
    const smooth = 1 - Math.exp(-20 * dt);
    const handX = 22;
    const handY = -46;

    let tOffX = 0;
    let tOffY = 0;
    let tScaleX = 1;
    let tScaleY = 1;
    let tTilt = 0; // đứng thẳng
    let tWX = handX;
    let tWY = handY;
    let tWA = -16;

    const inPunch = state === 'punch' || (this.attackKind === 'punch' && now - this.attackStartAt < 250);
    const inBlast = state === 'blast' || (this.attackKind === 'blast' && now - this.attackStartAt < 340);
    const inHurt = now < this.hurtUntil;

    // Switch real 6-frame HD sprite poses for Costumes AND Tier-9 Chí Tôn Sets!
    if (this.costumeId && COSTUME_DEFINITIONS[this.costumeId]) {
      let cPose: CostumePose = 'idle';
      if (inPunch) {
        const el = now - this.attackStartAt;
        cPose = el < 85 ? 'attack1' : 'attack2';
      } else if (inBlast) {
        const el = now - this.attackStartAt;
        cPose = el < 105 ? 'attack1' : 'skill';
      } else if (state === 'charge') {
        cPose = 'skill';
      } else if (state === 'mount_ride') {
        cPose = 'idle';
      } else if (state === 'fly' || state === 'jump' || state === 'dash') {
        cPose = 'fly';
      } else if (state === 'run') {
        cPose = Math.floor(now / 115) % 2 === 0 ? 'run1' : 'run2';
      }
      this.applyTexture(cPose);
    } else if (this.gearTier >= 9) {
      let t9Pose: CostumePose | 'fly' = 'idle';
      if (inPunch) {
        t9Pose = 'attack1';
      } else if (inBlast || state === 'charge') {
        t9Pose = 'attack2';
      } else if (state === 'mount_ride') {
        t9Pose = 'idle';
      } else if (state === 'fly' || state === 'jump' || state === 'dash') {
        t9Pose = 'fly';
      } else if (state === 'run') {
        t9Pose = Math.floor(now / 110) % 2 === 0 ? 'run1' : 'run2';
      }
      this.applyTexture(t9Pose);
    }

    const afterimageTint =
      this.costumeId && COSTUME_DEFINITIONS[this.costumeId]
        ? COSTUME_DEFINITIONS[this.costumeId].auraColor
        : 0x66f0ff;

    if (state === 'dead') {
      tTilt = -88;
      tOffY = 14;
      tWA = 60;
    } else if (inHurt) {
      const rem = Math.max(0, (this.hurtUntil - now) / 260); // 1 -> 0
      const jitter = Math.sin(now * 0.09) * 3.5 * rem;
      tOffX = -16 * rem + jitter;
      tOffY = -7 * Math.sin(rem * Math.PI);
      tTilt = -18 * rem;
      tScaleX = 1 - 0.14 * rem;
      tScaleY = 1 + 0.15 * rem;
      tWA = 28 * rem;
    } else if (state === 'charge') {
      tOffX = Math.sin(t * 18) * 2.4;
      tScaleX = 1.07;
      tScaleY = 0.93 + Math.sin(t * 11) * 0.03;
      tWA = -36;
    } else if (state === 'dash') {
      tTilt = 18;
      tScaleX = 1.18;
      tScaleY = 0.86;
      tWA = 44;
      if (now - this.lastGhostAt > 42) {
        this.lastGhostAt = now;
        this.spawnAfterimage(x, y, facing, afterimageTint, 0.45);
      }
    } else if (inPunch) {
      const el = now - this.attackStartAt;
      if (el < 55) {
        // Crisp anticipation crouch before strike
        tOffX = -8;
        tOffY = 3;
        tTilt = -8;
        tScaleX = 0.93;
        tScaleY = 1.07;
        tWX = handX - 10;
        tWY = handY - 12;
        tWA = -115;
      } else if (this.punchComboStep === 2) {
        // Combo 2: Rising uppercut / palm strike
        tOffX = 14;
        tOffY = -10;
        tTilt = -6;
        tScaleX = 1.04;
        tScaleY = 1.08;
        tWX = handX + 12;
        tWY = handY - 16;
        tWA = -42;
      } else if (this.punchComboStep === 3) {
        // Combo 3: Explosive forward lunge finisher + afterimage!
        tOffX = 22;
        tOffY = -4;
        tTilt = 15;
        tScaleX = 1.16;
        tScaleY = 0.89;
        tWX = handX + 18;
        tWY = handY + 4;
        tWA = 74;
        if (now - this.lastGhostAt > 55) {
          this.lastGhostAt = now;
          this.spawnAfterimage(x, y, facing, 0xffe066, 0.4);
        }
      } else {
        // Combo 1: Snappy forward straight punch
        tOffX = 16;
        tTilt = 10;
        tScaleX = 1.11;
        tScaleY = 0.92;
        tWX = handX + 14;
        tWY = handY + 4;
        tWA = 62;
      }
    } else if (inBlast) {
      const el = now - this.attackStartAt;
      if (el < 120) {
        // Gather energy pull-back
        tOffX = -8;
        tTilt = -7;
        tScaleX = 0.95;
        tScaleY = 1.05;
      } else {
        // Thrust forward release!
        tOffX = 12;
        tTilt = 9;
        tScaleX = 1.12;
        tScaleY = 0.93;
        if (now - this.lastGhostAt > 75) {
          this.lastGhostAt = now;
          this.spawnAfterimage(x, y, facing, afterimageTint, 0.36);
        }
      }
      tWX = handX + 8;
      tWY = handY - 4;
      tWA = 14;
    } else if (state === 'mount_ride') {
      // Natural seated posture on flying mount saddle (legs never walk independently!)
      const breath = Math.sin(t * 0.65);
      tScaleX = 0.96 - breath * 0.01;
      tScaleY = 0.94 + breath * 0.02;
      tTilt = 2;
      tOffY = breath * 1.0;
    } else if (state === 'fly') {
      tTilt = 26;
      tOffY = Math.sin(t * 1.5) * 4;
      tScaleX = 1.06;
      tScaleY = 0.94;
      tWX = handX - 8;
      tWY = handY + 4;
      tWA = 38;
      if (now - this.lastGhostAt > 85) {
        this.lastGhostAt = now;
        this.spawnAfterimage(x, y, facing, afterimageTint, 0.25);
      }
    } else if (state === 'jump') {
      tScaleX = 0.89;
      tScaleY = 1.13;
      tTilt = 4;
      tWY = handY - 6;
      tWA = -32;
    } else if (state === 'run') {
      // RULE 6: Class-specific sprint posture matching Image 8!
      const stride = Math.sin(t * 2.55);
      const bounce = Math.abs(stride);
      tOffY = -bounce * (this.classId === 'phong_anh' ? 5.5 : 7.5);
      tTilt = (this.classId === 'phong_anh' ? 13 : this.classId === 'hoa_linh' ? 11 : 8) + stride * 3.8;
      tScaleY = 1 + bounce * 0.055 - (1 - bounce) * 0.03;
      tScaleX = 1 - bounce * 0.035 + (1 - bounce) * 0.035;
      tWX = handX - 4;
      tWY = handY + 2 + tOffY * 0.6;
      tWA = 24 + stride * 12;

      // Phong Ảnh (Tật Phong Hành) & Hỏa Linh (Hỏa Bộ Lướt) speed afterimage while sprinting!
      if ((this.classId === 'phong_anh' || this.classId === 'hoa_linh') && now - this.lastGhostAt > 110) {
        this.lastGhostAt = now;
        const runTint = this.classId === 'phong_anh' ? 0x66f0ff : 0xff6b2b;
        this.spawnAfterimage(x, y, facing, runTint, 0.24);
      }
    } else {
      // Organic 2-harmonic breathing idle
      const breath = Math.sin(t * 0.55);
      tScaleY = 1 + breath * 0.028;
      tScaleX = 1 - breath * 0.016;
      tOffY = -Math.max(0, breath) * 1.2;
      tWY = handY + breath * 2;
      tWA = -14 + breath * 4;
    }

    if (now < this.landSquashUntil && state !== 'fly' && state !== 'jump') {
      tScaleX *= 1.18;
      tScaleY *= 0.84;
    }

    // Smooth extending & retracting punching fist (only for base class without costume/weapon/tier9 — tier9 & costumes have full drawn attack frames!)
    let targetFistExt = 0;
    const hideFist = Boolean(this.weaponId || this.costumeId || this.gearTier >= 9);
    if (inPunch && !hideFist) {
      const el = now - this.attackStartAt;
      if (el >= 35 && el <= 165) {
        targetFistExt = 1; // Full forward punch extension!
      } else {
        targetFistExt = 0; // Smoothly retracts back into shoulder/hand!
      }
    }
    this.curFistExt = Phaser.Math.Linear(this.curFistExt, targetFistExt, 1 - Math.exp(-28 * dt));
    if (this.curFistExt > 0.04 && !hideFist) {
      const yOff = this.punchComboStep === 2 ? -54 : this.punchComboStep === 3 ? -40 : -46;
      const ang = this.punchComboStep === 3 ? -10 : this.punchComboStep === 2 ? 6 : 0;
      this.punchFistSprite
        .setVisible(true)
        .setPosition(10 + this.curFistExt * 36, yOff + this.curOffsetY)
        .setScale(0.6 + this.curFistExt * 0.45, 0.75 + this.curFistExt * 0.25)
        .setAngle(ang)
        .setAlpha(Math.min(1, this.curFistExt * 1.4));
    } else {
      this.punchFistSprite.setVisible(false);
    }

    this.curOffsetX = Phaser.Math.Linear(this.curOffsetX, tOffX, smooth);
    this.curOffsetY = Phaser.Math.Linear(this.curOffsetY, tOffY, smooth);
    this.curScaleX = Phaser.Math.Linear(this.curScaleX, tScaleX, smooth);
    this.curScaleY = Phaser.Math.Linear(this.curScaleY, tScaleY, smooth);
    this.curTilt = Phaser.Math.Linear(this.curTilt, tTilt, smooth);
    this.curWeaponX = Phaser.Math.Linear(this.curWeaponX, tWX, smooth);
    this.curWeaponY = Phaser.Math.Linear(this.curWeaponY, tWY, smooth);
    this.curWeaponAngle = Phaser.Math.Linear(this.curWeaponAngle, tWA, smooth);

    this.charSprite.setPosition(this.curOffsetX, this.curOffsetY);
    this.charSprite.setScale(this.baseScale * this.curScaleX, this.baseScale * this.curScaleY);
    this.charSprite.setAngle(this.curTilt);

    this.weaponPivot.setPosition(this.curOffsetX + this.curWeaponX, this.curOffsetY + this.curWeaponY);
    this.weaponPivot.setAngle(this.curWeaponAngle);

    // RULE 6: Class-specific Flight Wings & Cyclone (Ngự Phong Phi / Phi Thiên Hỏa!)
    const showWings = state === 'fly' && !this.costumeId && (this.classId === 'phong_anh' || this.classId === 'hoa_linh');
    if (showWings) {
      const wKey = this.classId === 'hoa_linh' ? 'vfx_wings_hoa_linh' : 'vfx_wings_phong_anh';
      if (this.wingsSprite.texture.key !== wKey && this.scene.textures.exists(wKey)) {
        this.wingsSprite.setTexture(wKey);
      }
      const flap = Math.sin(t * 2.4);
      this.wingsSprite
        .setVisible(true)
        .setPosition(this.curOffsetX - 6, this.curOffsetY - 58)
        .setScale(0.74 + flap * 0.08, 0.72 - flap * 0.1)
        .setAngle(this.curTilt * 0.5);
    } else {
      this.wingsSprite.setVisible(false);
    }

    const showCyclone = state === 'fly' && !this.costumeId && this.classId === 'phong_anh';
    if (showCyclone) {
      this.cycloneSprite
        .setVisible(true)
        .setPosition(this.curOffsetX - 10, this.curOffsetY + 6)
        .setScale(0.85 + Math.sin(t * 3.2) * 0.1, 0.8)
        .setAlpha(0.78);
    } else {
      this.cycloneSprite.setVisible(false);
    }

    this.kiChargeSprite.setVisible(state === 'charge');
    if (state === 'charge') {
      this.kiChargeSprite.setScale(1.0 + Math.sin(t * 6) * 0.14, 1.05 + Math.cos(t * 7) * 0.14);
      this.kiChargeSprite.setAlpha(0.7 + Math.abs(Math.sin(t * 5)) * 0.28);
    }

    if (this.auraGlow.visible) {
      this.auraGlow.setPosition(this.curOffsetX, this.curOffsetY - 48);
      this.auraGlow.setScale(2.9 + Math.sin(t * 0.9) * 0.25);
      this.auraGlow.setAlpha(0.22 + Math.abs(Math.sin(t * 0.9)) * 0.14);
    }

    if (this.maxEnhanceLevel >= 7) {
      const pulse = Math.sin(t * 1.65);
      if (this.enhanceGroundRing.visible) {
        this.enhanceGroundRing.setScale(1 + pulse * 0.08, 1 + pulse * 0.06);
      }
      if (this.enhanceBackHalo.visible && this.scene.textures.exists('aura_dbz_sheet')) {
        if (this.enhanceBackHalo.texture.key !== 'aura_dbz_sheet') {
          this.enhanceBackHalo.setTexture('aura_dbz_sheet', 0);
        }
        // Dragon Ball / Ngọc Rồng 3-state animated Ki Flame Aura:
        // Row 0 (0..3): Standing Idle | Row 1 (4..7): Moving/Flying Trail | Row 2 (8..11): Combat Power Burst
        const isCombat = inPunch || inBlast || state === 'charge';
        const isMoving = state === 'run' || state === 'fly' || state === 'dash' || state === 'jump';
        const row = isCombat ? 2 : isMoving ? 1 : 0;
        const fpsMs = isCombat ? 70 : isMoving ? 82 : 95;
        const frameIdx = row * 4 + (Math.floor(now / fpsMs) % 4);
        this.enhanceBackHalo.setFrame(frameIdx);

        const tierScale =
          this.maxEnhanceLevel >= 10 ? 0.82 : this.maxEnhanceLevel === 9 ? 0.74 : this.maxEnhanceLevel === 8 ? 0.68 : 0.62;
        const stateBoost = isCombat ? 1.14 : isMoving ? 1.04 : 1.0;
        const sx = tierScale * stateBoost * (1 + pulse * 0.045);
        const sy = tierScale * stateBoost * (1 - pulse * 0.04);
        this.enhanceBackHalo
          .setPosition(this.curOffsetX + (isMoving ? -14 : 0), this.curOffsetY + (isMoving ? 4 : 10))
          .setScale(sx, sy)
          .setAngle(0);
      }
    }
  }
}
