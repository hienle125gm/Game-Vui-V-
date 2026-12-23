import Phaser from 'phaser';
import { EQUIPMENT_DEFINITIONS, MartialClassId } from '@shared/types';

export type RigVisualSet = 'default' | 'thanh_y' | 'xich_hoa' | 'huyen_vu' | 'tien_phong' | 'hoa_ma' | 'than_long';

interface RigPalette {
  hair: number;
  hairHighlight: number;
  skin: number;
  armorPrimary: number;
  armorSecondary: number;
  armorTrim: number;
  pants: number;
  boots: number;
  belt: number;
  aura: number;
  accessory: 'headband' | 'crown_dragon' | 'horns_fire' | 'scarf_celestial';
  backProp: 'scarf' | 'dragon_tail' | 'fire_plumes' | 'jade_ribbons';
  coreGlow?: number;
}

function getPalette(classId: MartialClassId, visualSet: RigVisualSet): RigPalette {
  if (visualSet === 'than_long') {
    return {
      hair: 0x262124,
      hairHighlight: 0x5c4b37,
      skin: 0xffd5b0,
      armorPrimary: 0xf5b82e,
      armorSecondary: 0x2654a8,
      armorTrim: 0xfff099,
      pants: 0x1e4794,
      boots: 0xd99b1e,
      belt: 0xffd43b,
      aura: 0xffd43b,
      accessory: 'crown_dragon',
      backProp: 'dragon_tail',
    };
  }
  if (visualSet === 'hoa_ma') {
    return {
      hair: 0x2b1216,
      hairHighlight: 0xff4d1f,
      skin: 0xffcfa6,
      armorPrimary: 0x2f181c,
      armorSecondary: 0x8f1d24,
      armorTrim: 0xff6b2b,
      pants: 0x6b151c,
      boots: 0x261214,
      belt: 0xff4d1f,
      aura: 0xff4d1f,
      accessory: 'horns_fire',
      backProp: 'fire_plumes',
      coreGlow: 0xff8c24,
    };
  }
  if (visualSet === 'tien_phong') {
    return {
      hair: 0xe9eef5,
      hairHighlight: 0xffffff,
      skin: 0xffe0c2,
      armorPrimary: 0xf1f5f9,
      armorSecondary: 0x2bb68c,
      armorTrim: 0x74f2ce,
      pants: 0xe2ece9,
      boots: 0x238c6e,
      belt: 0x20c997,
      aura: 0x63e6be,
      accessory: 'scarf_celestial',
      backProp: 'jade_ribbons',
    };
  }
  if (visualSet === 'thanh_y') {
    return {
      hair: 0x1a2630,
      hairHighlight: 0x3b5b6b,
      skin: 0xffdbb8,
      armorPrimary: 0x1b8a6b,
      armorSecondary: 0x0f5743,
      armorTrim: 0x74f2ce,
      pants: 0x163832,
      boots: 0x102421,
      belt: 0x38d9ff,
      aura: 0x20c997,
      accessory: 'headband',
      backProp: 'scarf',
    };
  }
  if (visualSet === 'xich_hoa') {
    return {
      hair: 0x301610,
      hairHighlight: 0x7a2b17,
      skin: 0xffd5b0,
      armorPrimary: 0xc92a2a,
      armorSecondary: 0x6e1414,
      armorTrim: 0xffa94d,
      pants: 0x3b1818,
      boots: 0x1f0e0e,
      belt: 0xffd43b,
      aura: 0xff6b35,
      accessory: 'headband',
      backProp: 'scarf',
    };
  }

  // Default class palettes
  if (classId === 'phong_anh') {
    return {
      hair: 0x16242b,
      hairHighlight: 0x2b4e5c,
      skin: 0xffdbb8,
      armorPrimary: 0x1b7a58,
      armorSecondary: 0x114f39,
      armorTrim: 0x4be8ff,
      pants: 0x182b2e,
      boots: 0x0f1a1c,
      belt: 0x38d9ff,
      aura: 0x38d9ff,
      accessory: 'headband',
      backProp: 'scarf',
    };
  }
  if (classId === 'hoa_linh') {
    return {
      hair: 0x4d2612,
      hairHighlight: 0x8a4522,
      skin: 0xffe0bd,
      armorPrimary: 0xd9480f,
      armorSecondary: 0x8c2604,
      armorTrim: 0xffd43b,
      pants: 0x4a1c1c,
      boots: 0x241212,
      belt: 0xffd43b,
      aura: 0xff922b,
      accessory: 'headband',
      backProp: 'scarf',
    };
  }
  // thiet_quyen
  return {
    hair: 0x1d1924,
    hairHighlight: 0x423852,
    skin: 0xffd2a6,
    armorPrimary: 0xc92a2a,
    armorSecondary: 0x2b2d42,
    armorTrim: 0xf59f00,
    pants: 0x26293d,
    boots: 0x171824,
    belt: 0xf59f00,
    aura: 0xff4d4f,
    accessory: 'headband',
    backProp: 'scarf',
  };
}

export class CharacterRig {
  public readonly root: Phaser.GameObjects.Container;
  private readonly bodyGroup: Phaser.GameObjects.Container;
  private readonly auraGlow: Phaser.GameObjects.Image;
  private readonly backProp: Phaser.GameObjects.Graphics;
  private readonly backLeg: Phaser.GameObjects.Graphics;
  private readonly backArm: Phaser.GameObjects.Graphics;
  private readonly torso: Phaser.GameObjects.Graphics;
  private readonly frontLeg: Phaser.GameObjects.Graphics;
  private readonly headGroup: Phaser.GameObjects.Container;
  private readonly headGfx: Phaser.GameObjects.Graphics;
  private readonly frontArmGroup: Phaser.GameObjects.Container;
  private readonly frontArmGfx: Phaser.GameObjects.Graphics;
  private readonly weaponSprite: Phaser.GameObjects.Image;
  private readonly frontFistGfx: Phaser.GameObjects.Graphics;

  private classId: MartialClassId;
  private visualSet: RigVisualSet = 'default';
  private weaponId: string | null = null;
  private attackStartAt = 0;
  private attackKind: 'punch' | 'blast' | null = null;

  // Smoothed joint angles (degrees)
  private curBackLeg = 0;
  private curFrontLeg = 0;
  private curBackArm = 0;
  private curFrontArm = 0;
  private curTorsoTilt = 0;
  private curHeadTilt = 0;
  private curBodyY = 0;
  private curWeaponRot = -18;

  constructor(private scene: Phaser.Scene, x: number, y: number, classId: MartialClassId) {
    this.classId = classId;
    this.root = scene.add.container(x, y).setDepth(10);
    this.bodyGroup = scene.add.container(0, 0);

    this.auraGlow = scene.add
      .image(0, -44, 'spark_px')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.1)
      .setAlpha(0.28);

    this.backProp = scene.add.graphics().setPosition(-10, -34);
    this.backLeg = scene.add.graphics().setPosition(-6, -24);
    this.backArm = scene.add.graphics().setPosition(-11, -44);
    this.torso = scene.add.graphics().setPosition(0, -34);
    this.frontLeg = scene.add.graphics().setPosition(6, -24);

    this.headGroup = scene.add.container(0, -52);
    this.headGfx = scene.add.graphics();
    this.headGroup.add(this.headGfx);

    // Front arm container holds arm -> weapon (in hand socket) -> fist fingers OVER hilt!
    this.frontArmGroup = scene.add.container(10, -44);
    this.frontArmGfx = scene.add.graphics();
    this.weaponSprite = scene.add
      .image(5, 16, 'weapon_sword_thanh_phong')
      .setOrigin(0.22, 0.78)
      .setScale(0.92)
      .setVisible(false);
    this.frontFistGfx = scene.add.graphics();
    this.frontArmGroup.add([this.frontArmGfx, this.weaponSprite, this.frontFistGfx]);

    this.bodyGroup.add([
      this.auraGlow,
      this.backProp,
      this.backLeg,
      this.backArm,
      this.torso,
      this.frontLeg,
      this.headGroup,
      this.frontArmGroup,
    ]);
    this.root.add(this.bodyGroup);

    this.redrawParts();
  }

  public setAppearance(classId: MartialClassId, equippedWeapon: string | null, equippedArmor: string | null): void {
    const nextSet: RigVisualSet =
      equippedArmor && EQUIPMENT_DEFINITIONS[equippedArmor]?.visualSet
        ? EQUIPMENT_DEFINITIONS[equippedArmor].visualSet!
        : 'default';

    const appearanceChanged = this.classId !== classId || this.visualSet !== nextSet;
    this.classId = classId;
    this.visualSet = nextSet;

    if (appearanceChanged) {
      this.redrawParts();
    }

    if (this.weaponId !== equippedWeapon) {
      this.weaponId = equippedWeapon;
      if (equippedWeapon && this.scene.textures.exists(`weapon_${equippedWeapon}`)) {
        this.weaponSprite.setTexture(`weapon_${equippedWeapon}`);
        this.weaponSprite.setVisible(true);
      } else {
        this.weaponSprite.setVisible(false);
      }
    }
  }

  public triggerAttack(skill: 'punch' | 'blast', now: number): void {
    this.attackKind = skill;
    this.attackStartAt = now;
  }

  public flashHurt(): void {
    this.bodyGroup.setAlpha(0.6);
    this.scene.time.delayedCall(100, () => {
      if (this.bodyGroup && this.bodyGroup.active) this.bodyGroup.setAlpha(1);
    });
  }

  public setVisible(visible: boolean): void {
    this.root.setVisible(visible);
  }

  public destroy(): void {
    this.root.destroy(true);
  }

  private redrawParts(): void {
    const p = getPalette(this.classId, this.visualSet);
    const outline = 0x1a1418;

    this.auraGlow.setTint(p.aura);
    this.auraGlow.setVisible(this.visualSet !== 'default');

    // 1. Back Prop (Tail / Ribbons / Flame Plumes / Scarf)
    this.backProp.clear();
    if (p.backProp === 'dragon_tail') {
      this.backProp.lineStyle(2.5, outline, 1);
      this.backProp.fillStyle(0xf5b82e, 1);
      this.backProp.beginPath();
      this.backProp.moveTo(0, 8);
      this.backProp.lineTo(-22, 14);
      this.backProp.lineTo(-34, 6);
      this.backProp.lineTo(-24, 2);
      this.backProp.lineTo(-10, 4);
      this.backProp.closePath();
      this.backProp.fillPath();
      this.backProp.strokePath();
      this.backProp.fillStyle(0xfff099, 1);
      this.backProp.fillTriangle(-24, 5, -34, 6, -26, 11);
    } else if (p.backProp === 'jade_ribbons') {
      this.backProp.lineStyle(2, 0x1a5c4b, 0.9);
      this.backProp.fillStyle(0x74f2ce, 0.92);
      this.backProp.fillRoundedRect(-30, -14, 28, 7, 4);
      this.backProp.strokeRoundedRect(-30, -14, 28, 7, 4);
      this.backProp.fillRoundedRect(-26, -2, 24, 6, 3);
      this.backProp.strokeRoundedRect(-26, -2, 24, 6, 3);
    } else if (p.backProp === 'fire_plumes') {
      this.backProp.fillStyle(0xff4d1f, 0.9);
      this.backProp.fillTriangle(-4, -12, -24, -22, -12, 0);
      this.backProp.fillStyle(0xffd43b, 0.9);
      this.backProp.fillTriangle(-6, -10, -18, -17, -10, -2);
    } else {
      this.backProp.lineStyle(2, outline, 1);
      this.backProp.fillStyle(p.armorTrim, 1);
      this.backProp.fillRoundedRect(-22, -12, 20, 6, 3);
      this.backProp.strokeRoundedRect(-22, -12, 20, 6, 3);
    }

    // 2. Legs (backLeg & frontLeg)
    const drawLeg = (g: Phaser.GameObjects.Graphics, shade: boolean) => {
      g.clear();
      g.lineStyle(2.5, outline, 1);
      // Thigh / Pants
      g.fillStyle(shade ? Phaser.Display.Color.IntegerToColor(p.pants).darken(15).color : p.pants, 1);
      g.fillRoundedRect(-6, -2, 12, 16, 4);
      g.strokeRoundedRect(-6, -2, 12, 16, 4);
      // Knee guard
      g.fillStyle(p.armorTrim, 1);
      g.fillCircle(2, 10, 3.5);
      // Boot
      g.fillStyle(p.boots, 1);
      g.fillRoundedRect(-6, 12, 15, 11, 4);
      g.strokeRoundedRect(-6, 12, 15, 11, 4);
      g.fillStyle(p.armorTrim, 1);
      g.fillRect(-5, 12, 12, 2.5);
    };
    drawLeg(this.backLeg, true);
    drawLeg(this.frontLeg, false);

    // 3. Back Arm
    this.backArm.clear();
    this.backArm.lineStyle(2.5, outline, 1);
    this.backArm.fillStyle(p.armorSecondary, 1);
    this.backArm.fillRoundedRect(-5, -2, 10, 15, 4);
    this.backArm.strokeRoundedRect(-5, -2, 10, 15, 4);
    this.backArm.fillStyle(p.skin, 1);
    this.backArm.fillCircle(1, 15, 5.5);
    this.backArm.strokeCircle(1, 15, 5.5);

    // 4. Torso (Armored Chestplate / Celestial Robe / Gi)
    this.torso.clear();
    this.torso.lineStyle(2.5, outline, 1);
    this.torso.fillStyle(p.armorPrimary, 1);
    this.torso.fillRoundedRect(-13, -14, 26, 26, 7);
    this.torso.strokeRoundedRect(-13, -14, 26, 26, 7);

    // Chest detailing
    this.torso.fillStyle(p.armorSecondary, 1);
    this.torso.fillRoundedRect(-9, -11, 18, 12, 4);
    this.torso.fillStyle(p.armorTrim, 1);
    this.torso.fillRect(-13, 6, 26, 5); // Waist belt
    this.torso.strokeRect(-13, 6, 26, 5);
    // Belt buckle / tasset flap
    this.torso.fillStyle(p.armorPrimary, 1);
    this.torso.fillTriangle(-6, 10, 6, 10, 0, 20);
    this.torso.strokeTriangle(-6, 10, 6, 10, 0, 20);

    // Glowing fiery core for Bộ Hỏa Ma
    if (p.coreGlow) {
      this.torso.fillStyle(p.coreGlow, 1);
      this.torso.fillCircle(2, -5, 4.5);
      this.torso.fillStyle(0xffffff, 0.9);
      this.torso.fillCircle(2, -5, 2);
    } else if (this.visualSet === 'than_long') {
      // Golden dragon emblem
      this.torso.fillStyle(0x38d9ff, 1);
      this.torso.fillCircle(2, -5, 3.5);
    }

    // 5. Head (Chibi Anime Face + Spiky Hair + Outfit Accessory)
    this.headGfx.clear();
    this.headGfx.lineStyle(2.5, outline, 1);

    // Back hair spikes
    this.headGfx.fillStyle(p.hair, 1);
    this.headGfx.fillTriangle(-18, -14, -26, -24, -8, -24);
    this.headGfx.fillTriangle(-14, -22, -18, -38, -2, -26);
    this.headGfx.fillTriangle(-4, -26, 4, -42, 12, -24);
    this.headGfx.fillTriangle(8, -24, 22, -34, 18, -14);

    // Chibi Head base
    this.headGfx.fillStyle(p.skin, 1);
    this.headGfx.fillCircle(0, -12, 16);
    this.headGfx.strokeCircle(0, -12, 16);

    // Ear
    this.headGfx.fillStyle(p.skin, 1);
    this.headGfx.fillCircle(-15, -11, 3.5);
    this.headGfx.strokeCircle(-15, -11, 3.5);

    // Expressive Anime Eyes (facing right)
    // Left eye
    this.headGfx.fillStyle(0xffffff, 1);
    this.headGfx.fillEllipse(2, -10, 6, 7);
    this.headGfx.fillStyle(0x141414, 1);
    this.headGfx.fillCircle(3, -10, 2.4);
    this.headGfx.fillStyle(0xffffff, 1);
    this.headGfx.fillCircle(2, -11.5, 1);

    // Right eye
    this.headGfx.fillStyle(0xffffff, 1);
    this.headGfx.fillEllipse(11, -10, 5.5, 7);
    this.headGfx.fillStyle(0x141414, 1);
    this.headGfx.fillCircle(12, -10, 2.4);
    this.headGfx.fillStyle(0xffffff, 1);
    this.headGfx.fillCircle(11, -11.5, 1);

    // Fierce determined eyebrows
    this.headGfx.lineStyle(2.2, outline, 1);
    this.headGfx.lineBetween(-2, -16, 6, -14);
    this.headGfx.lineBetween(15, -16, 9, -14);
    // Confident martial smirk
    this.headGfx.lineStyle(1.8, 0x7a3e2b, 1);
    this.headGfx.lineBetween(4, -3, 9, -4);

    // Front spiky bangs
    this.headGfx.lineStyle(2.2, outline, 1);
    this.headGfx.fillStyle(p.hair, 1);
    this.headGfx.beginPath();
    this.headGfx.moveTo(-16, -15);
    this.headGfx.lineTo(-10, -28);
    this.headGfx.lineTo(0, -32);
    this.headGfx.lineTo(13, -27);
    this.headGfx.lineTo(17, -15);
    this.headGfx.lineTo(10, -19);
    this.headGfx.lineTo(5, -15);
    this.headGfx.lineTo(-1, -20);
    this.headGfx.lineTo(-8, -14);
    this.headGfx.closePath();
    this.headGfx.fillPath();
    this.headGfx.strokePath();

    // Hair highlight streak
    this.headGfx.fillStyle(p.hairHighlight, 0.75);
    this.headGfx.fillTriangle(-4, -28, 3, -36, 6, -26);

    // Head Accessory!
    if (p.accessory === 'crown_dragon') {
      // Vương Miện Thần Long
      this.headGfx.lineStyle(2, outline, 1);
      this.headGfx.fillStyle(0xffd43b, 1);
      this.headGfx.fillTriangle(-12, -22, -18, -36, -4, -25);
      this.headGfx.fillTriangle(12, -22, 18, -36, 4, -25);
      this.headGfx.fillRoundedRect(-12, -25, 24, 6, 2);
      this.headGfx.strokeRoundedRect(-12, -25, 24, 6, 2);
      // Cyan dragon gem
      this.headGfx.fillStyle(0x38d9ff, 1);
      this.headGfx.fillCircle(2, -22, 3.5);
    } else if (p.accessory === 'horns_fire') {
      // Sừng Hỏa Ma
      this.headGfx.lineStyle(2, outline, 1);
      this.headGfx.fillStyle(0xff4d1f, 1);
      this.headGfx.fillTriangle(-11, -23, -19, -40, -3, -27);
      this.headGfx.strokeTriangle(-11, -23, -19, -40, -3, -27);
      this.headGfx.fillTriangle(11, -23, 19, -40, 3, -27);
      this.headGfx.strokeTriangle(11, -23, 19, -40, 3, -27);
      this.headGfx.fillStyle(0xffd43b, 1);
      this.headGfx.fillCircle(-13, -32, 2.5);
      this.headGfx.fillCircle(13, -32, 2.5);
    } else if (p.accessory === 'scarf_celestial') {
      // Khăn Tiên Phong
      this.headGfx.lineStyle(2, outline, 1);
      this.headGfx.fillStyle(0x63e6be, 1);
      this.headGfx.fillRoundedRect(-16, -23, 32, 5, 2);
      this.headGfx.strokeRoundedRect(-16, -23, 32, 5, 2);
      this.headGfx.fillStyle(0xffffff, 1);
      this.headGfx.fillCircle(3, -20.5, 2.5);
    } else {
      // Classic martial headband
      this.headGfx.lineStyle(1.8, outline, 1);
      this.headGfx.fillStyle(p.armorTrim, 1);
      this.headGfx.fillRoundedRect(-16, -22, 32, 4.5, 2);
      this.headGfx.strokeRoundedRect(-16, -22, 32, 4.5, 2);
    }

    // 6. Front Arm & Pauldron (behind sword hilt)
    this.frontArmGfx.clear();
    this.frontArmGfx.lineStyle(2.5, outline, 1);
    // Shoulder pauldron
    this.frontArmGfx.fillStyle(p.armorTrim, 1);
    this.frontArmGfx.fillEllipse(0, 0, 14, 11);
    this.frontArmGfx.strokeEllipse(0, 0, 14, 11);
    // Upper arm / sleeve
    this.frontArmGfx.fillStyle(p.armorPrimary, 1);
    this.frontArmGfx.fillRoundedRect(-4.5, 2, 9.5, 14, 4);
    this.frontArmGfx.strokeRoundedRect(-4.5, 2, 9.5, 14, 4);
    // Bracer
    this.frontArmGfx.fillStyle(p.armorSecondary, 1);
    this.frontArmGfx.fillRect(-4.5, 10, 9.5, 4);

    // 7. Front Fist (drawn OVER the sword hilt so character truly grips the sword!)
    this.frontFistGfx.clear();
    this.frontFistGfx.lineStyle(2.2, outline, 1);
    this.frontFistGfx.fillStyle(p.skin, 1);
    this.frontFistGfx.fillCircle(2, 16, 5.5);
    this.frontFistGfx.strokeCircle(2, 16, 5.5);
    // Knuckle highlight
    this.frontFistGfx.fillStyle(0xffffff, 0.4);
    this.frontFistGfx.fillCircle(3.5, 14.5, 1.8);
  }

  public update(
    x: number,
    y: number,
    facing: 1 | -1,
    state: 'idle' | 'run' | 'jump' | 'punch' | 'blast' | 'dead',
    now: number,
    dt: number
  ): void {
    this.root.setPosition(x, y);
    this.root.setScale(facing, 1);

    const t = now * 0.008;
    const hasSword = Boolean(this.weaponId);
    const smooth = Math.min(1, dt * 18);

    // Target joint angles
    let tBackLeg = 0;
    let tFrontLeg = 0;
    let tBackArm = 18;
    let tFrontArm = hasSword ? -22 : -18;
    let tTorsoTilt = 0;
    let tHeadTilt = 0;
    let tBodyY = 0;
    let tWeaponRot = -18;

    if (state === 'dead') {
      tTorsoTilt = -88;
      tBodyY = 18;
      tFrontArm = -40;
      tBackArm = 40;
    } else if (state === 'punch' || (this.attackKind === 'punch' && now - this.attackStartAt < 250)) {
      const elapsed = now - this.attackStartAt;
      if (elapsed < 65) {
        // Snappy wind-up!
        tFrontArm = hasSword ? -125 : -95;
        tWeaponRot = -45;
        tTorsoTilt = -8;
        tBackArm = 40;
      } else {
        // Explosive forward slash / punch follow-through!
        tFrontArm = hasSword ? 42 : -82;
        tWeaponRot = hasSword ? 48 : 0;
        tTorsoTilt = 14;
        tBackArm = 55;
        tFrontLeg = -18;
        tBackLeg = 22;
      }
    } else if (state === 'blast' || (this.attackKind === 'blast' && now - this.attackStartAt < 320)) {
      tFrontArm = -84;
      tBackArm = -72;
      tWeaponRot = 18;
      tTorsoTilt = 8;
      tFrontLeg = -14;
      tBackLeg = 16;
    } else if (state === 'jump') {
      tFrontLeg = -28;
      tBackLeg = 26;
      tFrontArm = hasSword ? -48 : -40;
      tBackArm = 38;
      tTorsoTilt = 4;
      tWeaponRot = -24;
    } else if (state === 'run') {
      const stride = Math.sin(t * 2.15);
      tFrontLeg = stride * 38;
      tBackLeg = -stride * 38;
      tBackArm = stride * 34;
      // Sleek anime sword-sprint carry when holding a weapon!
      tFrontArm = hasSword ? 36 + stride * 8 : -stride * 34;
      tWeaponRot = hasSword ? 22 : -18;
      tTorsoTilt = 10;
      tHeadTilt = -4;
      tBodyY = -Math.abs(stride) * 6;
    } else {
      // Smooth breathing idle
      const breath = Math.sin(t * 0.55);
      tBodyY = breath * 2.2;
      tFrontArm = (hasSword ? -20 : -16) + breath * 4;
      tBackArm = 16 - breath * 4;
      tHeadTilt = breath * 2;
      tWeaponRot = -18 + breath * 3;
    }

    this.curBackLeg = Phaser.Math.Linear(this.curBackLeg, tBackLeg, smooth);
    this.curFrontLeg = Phaser.Math.Linear(this.curFrontLeg, tFrontLeg, smooth);
    this.curBackArm = Phaser.Math.Linear(this.curBackArm, tBackArm, smooth);
    this.curFrontArm = Phaser.Math.Linear(this.curFrontArm, tFrontArm, smooth);
    this.curTorsoTilt = Phaser.Math.Linear(this.curTorsoTilt, tTorsoTilt, smooth);
    this.curHeadTilt = Phaser.Math.Linear(this.curHeadTilt, tHeadTilt, smooth);
    this.curBodyY = Phaser.Math.Linear(this.curBodyY, tBodyY, smooth);
    this.curWeaponRot = Phaser.Math.Linear(this.curWeaponRot, tWeaponRot, smooth);

    this.bodyGroup.y = this.curBodyY;
    this.bodyGroup.setAngle(this.curTorsoTilt);
    this.backLeg.setAngle(this.curBackLeg - this.curTorsoTilt * 0.6);
    this.frontLeg.setAngle(this.curFrontLeg - this.curTorsoTilt * 0.6);
    this.backArm.setAngle(this.curBackArm);
    this.frontArmGroup.setAngle(this.curFrontArm);
    this.headGroup.setAngle(this.curHeadTilt - this.curTorsoTilt * 0.45);
    this.weaponSprite.setAngle(this.curWeaponRot);

    // Dynamic fluttering tail / ribbons / scarf
    this.backProp.setAngle(Math.sin(t * 1.4) * 10 + (state === 'run' ? 16 : 0));

    if (this.auraGlow.visible) {
      this.auraGlow.setScale(2.9 + Math.sin(t * 0.9) * 0.28);
      this.auraGlow.setAlpha(0.24 + Math.abs(Math.sin(t * 0.9)) * 0.14);
    }
  }
}
