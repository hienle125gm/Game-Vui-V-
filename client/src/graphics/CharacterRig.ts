import Phaser from 'phaser';
import { EQUIPMENT_DEFINITIONS, GearSetId, MartialClassId } from '@shared/types';

interface BaseClassColors {
  hair: number;
  hairShade: number;
  skin: number;
  shirt: number;
  shirtShade: number;
  pants: number;
  boots: number;
  sash: number;
}

const BASE_CLASS_COLORS: Record<MartialClassId, BaseClassColors> = {
  thiet_quyen: {
    hair: 0x1e1a26,
    hairShade: 0x3b334a,
    skin: 0xffd5b0,
    shirt: 0xc92a2a,
    shirtShade: 0x8a1919,
    pants: 0x26293d,
    boots: 0x181924,
    sash: 0xf59f00,
  },
  phong_anh: {
    hair: 0x16242b,
    hairShade: 0x2d4e5e,
    skin: 0xffdbb8,
    shirt: 0x1b7a58,
    shirtShade: 0x0f4c36,
    pants: 0x182b2e,
    boots: 0x101c1f,
    sash: 0x38d9ff,
  },
  hoa_linh: {
    hair: 0x4d2612,
    hairShade: 0x7a3e1e,
    skin: 0xffe0bd,
    shirt: 0xd9480f,
    shirtShade: 0x8c2604,
    pants: 0x4a1c1c,
    boots: 0x241212,
    sash: 0xffd43b,
  },
};

/**
 * 4-Layer Upright Articulated Character Rig:
 *   Layer 1: Base Character Body (upright idle + distinct alternating walk legs & arms)
 *   Layer 2: Equipped Pants (rendered directly on BOTH articulated legs -> synced 100% with walk!)
 *   Layer 3: Equipped Armor (rendered directly on torso + shoulders + back cape/tail -> synced with idle/walk!)
 *   Layer 4: Equipped Head Accessory (rendered directly on head -> synced with head bob/tilt!)
 *   Layer 5: Equipped Sword/Weapon (parented in front hand grip -> synced with idle, walk & 145deg slash!)
 */
export class CharacterRig {
  public readonly root: Phaser.GameObjects.Container;
  private readonly bodyGroup: Phaser.GameObjects.Container;
  private readonly auraGlow: Phaser.GameObjects.Image;

  // Back prop (scarf / dragon tail / jade ribbons / fire plumes)
  private readonly backPropGfx: Phaser.GameObjects.Graphics;

  // Layer 1+2: Articulated Legs (each leg container holds base leg + equipped pants overlay!)
  private readonly backLegGroup: Phaser.GameObjects.Container;
  private readonly backLegBase: Phaser.GameObjects.Graphics;
  private readonly backLegPants: Phaser.GameObjects.Graphics;

  private readonly frontLegGroup: Phaser.GameObjects.Container;
  private readonly frontLegBase: Phaser.GameObjects.Graphics;
  private readonly frontLegPants: Phaser.GameObjects.Graphics;

  // Layer 1+3: Back Arm
  private readonly backArmGroup: Phaser.GameObjects.Container;
  private readonly backArmBase: Phaser.GameObjects.Graphics;
  private readonly backArmArmor: Phaser.GameObjects.Graphics;

  // Layer 1+3: Upright Torso (base shirt + equipped armor overlay!)
  private readonly torsoGroup: Phaser.GameObjects.Container;
  private readonly torsoBase: Phaser.GameObjects.Graphics;
  private readonly torsoArmor: Phaser.GameObjects.Graphics;

  // Layer 1+4: Head (anime face + hair + equipped head accessory!)
  private readonly headGroup: Phaser.GameObjects.Container;
  private readonly headBase: Phaser.GameObjects.Graphics;
  private readonly headGear: Phaser.GameObjects.Graphics;

  // Layer 1+3+5: Front Arm (arm + armor sleeve + weapon in hand + fist fingers over hilt!)
  private readonly frontArmGroup: Phaser.GameObjects.Container;
  private readonly frontArmBase: Phaser.GameObjects.Graphics;
  private readonly frontArmArmor: Phaser.GameObjects.Graphics;
  private readonly weaponSprite: Phaser.GameObjects.Image;
  private readonly frontFistGfx: Phaser.GameObjects.Graphics;

  private classId: MartialClassId;
  private weaponId: string | null = null;
  private armorSet: GearSetId | null = null;
  private pantsSet: GearSetId | null = null;
  private headSet: GearSetId | null = null;

  private attackStartAt = 0;
  private attackKind: 'punch' | 'blast' | null = null;

  // Smoothed 60fps joint state
  private curBackLegAngle = 0;
  private curFrontLegAngle = 0;
  private curBackLegY = -28;
  private curFrontLegY = -28;
  private curBackArmAngle = 0;
  private curFrontArmAngle = 0;
  private curTorsoY = 0;
  private curTorsoTilt = 0;
  private curHeadTilt = 0;
  private curWeaponRot = -16;

  constructor(private scene: Phaser.Scene, x: number, y: number, classId: MartialClassId) {
    this.classId = classId;
    this.root = scene.add.container(x, y).setDepth(10);
    this.bodyGroup = scene.add.container(0, 0);

    this.auraGlow = scene.add
      .image(0, -48, 'spark_px')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.1)
      .setAlpha(0.28)
      .setVisible(false);

    this.backPropGfx = scene.add.graphics().setPosition(-8, -42);

    // Legs pivot cleanly from upright hips (y = -28)
    this.backLegGroup = scene.add.container(-6, -28);
    this.backLegBase = scene.add.graphics();
    this.backLegPants = scene.add.graphics();
    this.backLegGroup.add([this.backLegBase, this.backLegPants]);

    this.frontLegGroup = scene.add.container(6, -28);
    this.frontLegBase = scene.add.graphics();
    this.frontLegPants = scene.add.graphics();
    this.frontLegGroup.add([this.frontLegBase, this.frontLegPants]);

    // Back arm pivots from shoulder
    this.backArmGroup = scene.add.container(-12, -52);
    this.backArmBase = scene.add.graphics();
    this.backArmArmor = scene.add.graphics();
    this.backArmGroup.add([this.backArmBase, this.backArmArmor]);

    // Upright Torso (waist to shoulders)
    this.torsoGroup = scene.add.container(0, -42);
    this.torsoBase = scene.add.graphics();
    this.torsoArmor = scene.add.graphics();
    this.torsoGroup.add([this.torsoBase, this.torsoArmor]);

    // Head pivots cleanly at upright neck (y = -58)
    this.headGroup = scene.add.container(0, -58);
    this.headBase = scene.add.graphics();
    this.headGear = scene.add.graphics();
    this.headGroup.add([this.headBase, this.headGear]);

    // Front arm + weapon socket + fist over hilt
    this.frontArmGroup = scene.add.container(11, -52);
    this.frontArmBase = scene.add.graphics();
    this.frontArmArmor = scene.add.graphics();
    this.weaponSprite = scene.add
      .image(4, 19, 'weapon_sword_thanh_phong')
      .setOrigin(0.22, 0.78)
      .setScale(0.95)
      .setVisible(false);
    this.frontFistGfx = scene.add.graphics();
    this.frontArmGroup.add([this.frontArmBase, this.frontArmArmor, this.weaponSprite, this.frontFistGfx]);

    this.bodyGroup.add([
      this.auraGlow,
      this.backPropGfx,
      this.backLegGroup,
      this.backArmGroup,
      this.torsoGroup,
      this.frontLegGroup,
      this.headGroup,
      this.frontArmGroup,
    ]);
    this.root.add(this.bodyGroup);

    this.redrawAllLayers();
  }

  public setAppearance(
    classId: MartialClassId,
    equippedWeapon: string | null,
    equippedArmor: string | null,
    equippedPants: string | null = null,
    equippedHead: string | null = null
  ): void {
    const nextArmorSet = equippedArmor ? EQUIPMENT_DEFINITIONS[equippedArmor]?.setId || null : null;
    const nextPantsSet = equippedPants ? EQUIPMENT_DEFINITIONS[equippedPants]?.setId || null : null;
    const nextHeadSet = equippedHead ? EQUIPMENT_DEFINITIONS[equippedHead]?.setId || null : null;

    const classChanged = this.classId !== classId;
    const armorChanged = this.armorSet !== nextArmorSet;
    const pantsChanged = this.pantsSet !== nextPantsSet;
    const headChanged = this.headSet !== nextHeadSet;

    this.classId = classId;
    this.armorSet = nextArmorSet;
    this.pantsSet = nextPantsSet;
    this.headSet = nextHeadSet;

    if (classChanged) {
      this.redrawAllLayers();
    } else {
      if (pantsChanged) this.redrawPantsLayer();
      if (armorChanged) this.redrawArmorLayer();
      if (headChanged) this.redrawHeadGearLayer();
      if (armorChanged || pantsChanged || headChanged) this.updateAura();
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
    this.bodyGroup.setAlpha(0.55);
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

  private updateAura(): void {
    const activeSet = this.armorSet || this.headSet || this.pantsSet;
    if (!activeSet) {
      this.auraGlow.setVisible(false);
      return;
    }
    const tint = activeSet === 'than_long' ? 0xffd43b : activeSet === 'hoa_ma' ? 0xff4d1f : 0x63e6be;
    this.auraGlow.setTint(tint).setVisible(true);
  }

  private redrawAllLayers(): void {
    this.redrawBaseLayer();
    this.redrawPantsLayer();
    this.redrawArmorLayer();
    this.redrawHeadGearLayer();
    this.updateAura();
  }

  // === LAYER 1: BASE CHARACTER BODY (Upright Martial Artist) ===
  private redrawBaseLayer(): void {
    const c = BASE_CLASS_COLORS[this.classId];
    const outline = 0x1a1418;

    // Base Legs (straight upright standing legs + martial boots)
    const drawBaseLeg = (g: Phaser.GameObjects.Graphics, dark: boolean) => {
      g.clear();
      g.lineStyle(2.2, outline, 1);
      g.fillStyle(dark ? Phaser.Display.Color.IntegerToColor(c.pants).darken(14).color : c.pants, 1);
      g.fillRoundedRect(-5.5, 0, 11, 18, 4);
      g.strokeRoundedRect(-5.5, 0, 11, 18, 4);
      // Boot
      g.fillStyle(c.boots, 1);
      g.fillRoundedRect(-5.5, 16, 14, 11, 4);
      g.strokeRoundedRect(-5.5, 16, 14, 11, 4);
    };
    drawBaseLeg(this.backLegBase, true);
    drawBaseLeg(this.frontLegBase, false);

    // Base Arms
    this.backArmBase.clear();
    this.backArmBase.lineStyle(2.2, outline, 1);
    this.backArmBase.fillStyle(c.shirtShade, 1);
    this.backArmBase.fillRoundedRect(-4.5, 0, 9, 16, 4);
    this.backArmBase.strokeRoundedRect(-4.5, 0, 9, 16, 4);
    this.backArmBase.fillStyle(c.skin, 1);
    this.backArmBase.fillCircle(0.5, 18, 5);
    this.backArmBase.strokeCircle(0.5, 18, 5);

    this.frontArmBase.clear();
    this.frontArmBase.lineStyle(2.2, outline, 1);
    this.frontArmBase.fillStyle(c.shirt, 1);
    this.frontArmBase.fillRoundedRect(-4.5, 0, 9.5, 16, 4);
    this.frontArmBase.strokeRoundedRect(-4.5, 0, 9.5, 16, 4);

    // Front fist (drawn OVER weapon hilt!)
    this.frontFistGfx.clear();
    this.frontFistGfx.lineStyle(2.2, outline, 1);
    this.frontFistGfx.fillStyle(c.skin, 1);
    this.frontFistGfx.fillCircle(1, 19, 5.2);
    this.frontFistGfx.strokeCircle(1, 19, 5.2);

    // Base Upright Torso
    this.torsoBase.clear();
    this.torsoBase.lineStyle(2.3, outline, 1);
    this.torsoBase.fillStyle(c.shirt, 1);
    this.torsoBase.fillRoundedRect(-12, -14, 24, 29, 7);
    this.torsoBase.strokeRoundedRect(-12, -14, 24, 29, 7);
    // Collar V-neck
    this.torsoBase.fillStyle(c.skin, 1);
    this.torsoBase.fillTriangle(-4, -14, 5, -14, 1, -6);
    // Waist sash
    this.torsoBase.fillStyle(c.sash, 1);
    this.torsoBase.fillRect(-12, 8, 24, 5);
    this.torsoBase.strokeRect(-12, 8, 24, 5);

    // Base Head (Expressive Chibi Anime Face + Spiky Hair)
    this.headBase.clear();
    this.headBase.lineStyle(2.3, outline, 1);
    // Back hair spikes
    this.headBase.fillStyle(c.hair, 1);
    this.headBase.fillTriangle(-17, -14, -25, -24, -7, -25);
    this.headBase.fillTriangle(-13, -22, -17, -38, -2, -26);
    this.headBase.fillTriangle(-4, -27, 4, -42, 12, -25);
    this.headBase.fillTriangle(8, -24, 22, -33, 17, -14);

    // Face
    this.headBase.fillStyle(c.skin, 1);
    this.headBase.fillCircle(0, -13, 15.5);
    this.headBase.strokeCircle(0, -13, 15.5);
    this.headBase.fillCircle(-14.5, -12, 3.2);
    this.headBase.strokeCircle(-14.5, -12, 3.2);

    // Anime Eyes
    this.headBase.fillStyle(0xffffff, 1);
    this.headBase.fillEllipse(2, -11, 5.8, 6.8);
    this.headBase.fillEllipse(10.5, -11, 5.4, 6.8);
    this.headBase.fillStyle(0x141414, 1);
    this.headBase.fillCircle(3, -11, 2.3);
    this.headBase.fillCircle(11.5, -11, 2.3);
    this.headBase.fillStyle(0xffffff, 1);
    this.headBase.fillCircle(2, -12.5, 1);
    this.headBase.fillCircle(10.5, -12.5, 1);

    // Eyebrows & mouth
    this.headBase.lineStyle(2.1, outline, 1);
    this.headBase.lineBetween(-2, -17, 6, -15);
    this.headBase.lineBetween(15, -17, 9, -15);
    this.headBase.lineStyle(1.6, 0x7a3e2b, 1);
    this.headBase.lineBetween(4, -4, 9, -4.5);

    // Front bangs
    this.headBase.lineStyle(2.2, outline, 1);
    this.headBase.fillStyle(c.hair, 1);
    this.headBase.beginPath();
    this.headBase.moveTo(-16, -16);
    this.headBase.lineTo(-10, -29);
    this.headBase.lineTo(0, -33);
    this.headBase.lineTo(13, -28);
    this.headBase.lineTo(16, -16);
    this.headBase.lineTo(10, -20);
    this.headBase.lineTo(5, -16);
    this.headBase.lineTo(-1, -21);
    this.headBase.lineTo(-8, -15);
    this.headBase.closePath();
    this.headBase.fillPath();
    this.headBase.strokePath();
  }

  // === LAYER 2: EQUIPPED PANTS (Drawn directly on BOTH articulated legs!) ===
  private redrawPantsLayer(): void {
    this.backLegPants.clear();
    this.frontLegPants.clear();
    if (!this.pantsSet) return;

    const outline = 0x1a1418;
    const styles: Record<GearSetId, { main: number; trim: number; boot: number }> = {
      thanh_phong: { main: 0xeef7f2, trim: 0x2ecc71, boot: 0x1e8449 },
      hoa_ma: { main: 0x7a161e, trim: 0xff6b2b, boot: 0x2d171c },
      than_long: { main: 0x1e4794, trim: 0xffd43b, boot: 0xd99b1e },
    };
    const st = styles[this.pantsSet];

    const drawPants = (g: Phaser.GameObjects.Graphics, dark: boolean) => {
      g.lineStyle(2.2, outline, 1);
      g.fillStyle(dark ? Phaser.Display.Color.IntegerToColor(st.main).darken(12).color : st.main, 1);
      g.fillRoundedRect(-6, -1, 12, 19, 4);
      g.strokeRoundedRect(-6, -1, 12, 19, 4);
      // Armored knee plate
      g.fillStyle(st.trim, 1);
      g.fillCircle(2, 11, 3.8);
      g.strokeCircle(2, 11, 3.8);
      // Matching greaves/boots
      g.fillStyle(st.boot, 1);
      g.fillRoundedRect(-6, 16, 15, 11, 4);
      g.strokeRoundedRect(-6, 16, 15, 11, 4);
      g.fillStyle(st.trim, 1);
      g.fillRect(-5, 16, 13, 3);
    };

    drawPants(this.backLegPants, true);
    drawPants(this.frontLegPants, false);
  }

  // === LAYER 3: EQUIPPED ARMOR (Torso + Pauldrons + Sleeves + Back Prop!) ===
  private redrawArmorLayer(): void {
    this.torsoArmor.clear();
    this.frontArmArmor.clear();
    this.backArmArmor.clear();
    this.backPropGfx.clear();

    const outline = 0x1a1418;
    if (!this.armorSet) {
      // Default subtle martial scarf tail
      const c = BASE_CLASS_COLORS[this.classId];
      this.backPropGfx.lineStyle(1.8, outline, 1);
      this.backPropGfx.fillStyle(c.sash, 1);
      this.backPropGfx.fillRoundedRect(-18, -12, 16, 5, 2.5);
      this.backPropGfx.strokeRoundedRect(-18, -12, 16, 5, 2.5);
      return;
    }

    if (this.armorSet === 'thanh_phong') {
      // Bộ Thanh Phong: White-jade martial robe + flowing jade silk ribbons
      this.torsoArmor.lineStyle(2.3, outline, 1);
      this.torsoArmor.fillStyle(0xeef7f2, 1);
      this.torsoArmor.fillRoundedRect(-13, -15, 26, 31, 7);
      this.torsoArmor.strokeRoundedRect(-13, -15, 26, 31, 7);
      // Diagonal jade lapel
      this.torsoArmor.fillStyle(0x2ecc71, 1);
      this.torsoArmor.fillTriangle(-9, -14, -2, -14, 7, 9);
      this.torsoArmor.fillRect(-13, 8, 26, 5.5);
      this.torsoArmor.strokeRect(-13, 8, 26, 5.5);
      this.torsoArmor.fillStyle(0x63e6be, 1);
      this.torsoArmor.fillCircle(1, 10.8, 3.8);
      // Front arm sleeve + jade cuff
      this.frontArmArmor.lineStyle(2.2, outline, 1);
      this.frontArmArmor.fillStyle(0xeef7f2, 1);
      this.frontArmArmor.fillRoundedRect(-5, -2, 11, 17, 4);
      this.frontArmArmor.strokeRoundedRect(-5, -2, 11, 17, 4);
      this.frontArmArmor.fillStyle(0x2ecc71, 1);
      this.frontArmArmor.fillRect(-5, 11, 11, 4);
      // Flowing jade ribbons
      this.backPropGfx.lineStyle(1.8, 0x1b4332, 1);
      this.backPropGfx.fillStyle(0x63e6be, 0.92);
      this.backPropGfx.fillRoundedRect(-30, -14, 28, 6.5, 3);
      this.backPropGfx.strokeRoundedRect(-30, -14, 28, 6.5, 3);
      this.backPropGfx.fillRoundedRect(-26, -2, 24, 5.5, 3);
      this.backPropGfx.strokeRoundedRect(-26, -2, 24, 5.5, 3);
    } else if (this.armorSet === 'hoa_ma') {
      // Bộ Hỏa Ma: Black-crimson demonic armor + glowing fire core + flame pauldrons
      this.torsoArmor.lineStyle(2.3, outline, 1);
      this.torsoArmor.fillStyle(0x2d171c, 1);
      this.torsoArmor.fillRoundedRect(-13.5, -15, 27, 31, 7);
      this.torsoArmor.strokeRoundedRect(-13.5, -15, 27, 31, 7);
      this.torsoArmor.fillStyle(0x7a161e, 1);
      this.torsoArmor.fillRoundedRect(-9, -11, 18, 15, 4);
      // Glowing fire core crystal
      this.torsoArmor.fillStyle(0xff6b2b, 1);
      this.torsoArmor.fillCircle(1, -3, 5);
      this.torsoArmor.fillStyle(0xfff3bf, 1);
      this.torsoArmor.fillCircle(1, -3, 2.3);
      this.torsoArmor.fillStyle(0xff4d1f, 1);
      this.torsoArmor.fillRect(-13.5, 8, 27, 5);
      this.torsoArmor.strokeRect(-13.5, 8, 27, 5);
      // Spiked flame pauldron on front arm
      this.frontArmArmor.lineStyle(2.2, outline, 1);
      this.frontArmArmor.fillStyle(0x2d171c, 1);
      this.frontArmArmor.fillRoundedRect(-5.5, -2, 11.5, 17, 4);
      this.frontArmArmor.strokeRoundedRect(-5.5, -2, 11.5, 17, 4);
      this.frontArmArmor.fillStyle(0xff591c, 1);
      this.frontArmArmor.fillTriangle(-5, -2, 0, -12, 6, -2);
      // Flame plumes behind back
      this.backPropGfx.fillStyle(0xff4d1f, 0.92);
      this.backPropGfx.fillTriangle(-2, -10, -24, -22, -10, 2);
      this.backPropGfx.fillStyle(0xffd43b, 0.92);
      this.backPropGfx.fillTriangle(-4, -8, -17, -17, -9, 0);
    } else if (this.armorSet === 'than_long') {
      // Bộ Thần Long: Golden dragon plate + blue-gold waist tassets + golden dragon tail!
      this.torsoArmor.lineStyle(2.3, 0x4a2e00, 1);
      this.torsoArmor.fillStyle(0xf5b82e, 1);
      this.torsoArmor.fillRoundedRect(-14, -15, 28, 31, 7);
      this.torsoArmor.strokeRoundedRect(-14, -15, 28, 31, 7);
      this.torsoArmor.fillStyle(0xffe066, 1);
      this.torsoArmor.fillRoundedRect(-9.5, -11, 19, 14, 4);
      this.torsoArmor.fillStyle(0x1e4794, 1);
      this.torsoArmor.fillRect(-14, 8, 28, 5.5);
      this.torsoArmor.strokeRect(-14, 8, 28, 5.5);
      // Center golden dragon tasset + cyan gem
      this.torsoArmor.fillStyle(0xffd43b, 1);
      this.torsoArmor.fillTriangle(-7, 12, 7, 12, 0, 24);
      this.torsoArmor.strokeTriangle(-7, 12, 7, 12, 0, 24);
      this.torsoArmor.fillStyle(0x38d9ff, 1);
      this.torsoArmor.fillCircle(0, 10.5, 3.5);
      // Sculpted golden dragon pauldron
      this.frontArmArmor.lineStyle(2.2, 0x4a2e00, 1);
      this.frontArmArmor.fillStyle(0x1e4794, 1);
      this.frontArmArmor.fillRoundedRect(-5, 0, 10.5, 16, 4);
      this.frontArmArmor.strokeRoundedRect(-5, 0, 10.5, 16, 4);
      this.frontArmArmor.fillStyle(0xf5b82e, 1);
      this.frontArmArmor.fillEllipse(0, -1, 15, 11);
      this.frontArmArmor.strokeEllipse(0, -1, 15, 11);
      // Golden Dragon Tail waving behind!
      this.backPropGfx.lineStyle(2.2, 0x4a2e00, 1);
      this.backPropGfx.fillStyle(0xf5b82e, 1);
      this.backPropGfx.beginPath();
      this.backPropGfx.moveTo(0, 12);
      this.backPropGfx.lineTo(-22, 18);
      this.backPropGfx.lineTo(-34, 10);
      this.backPropGfx.lineTo(-24, 5);
      this.backPropGfx.lineTo(-10, 8);
      this.backPropGfx.closePath();
      this.backPropGfx.fillPath();
      this.backPropGfx.strokePath();
    }
  }

  // === LAYER 4: EQUIPPED HEAD ACCESSORY (Crown / Horns / Jade Headband) ===
  private redrawHeadGearLayer(): void {
    this.headGear.clear();
    if (!this.headSet) return;
    const outline = 0x1a1418;

    if (this.headSet === 'thanh_phong') {
      // Khăn Thanh Phong (jade headband + center gem + side ribbon)
      this.headGear.lineStyle(2, 0x1b4332, 1);
      this.headGear.fillStyle(0x2ecc71, 1);
      this.headGear.fillRoundedRect(-16, -24, 32, 5.5, 2.5);
      this.headGear.strokeRoundedRect(-16, -24, 32, 5.5, 2.5);
      this.headGear.fillStyle(0xeef7f2, 1);
      this.headGear.fillCircle(3, -21.2, 3);
      this.headGear.fillStyle(0x63e6be, 1);
      this.headGear.fillRoundedRect(-26, -22, 12, 4.5, 2);
      this.headGear.strokeRoundedRect(-26, -22, 12, 4.5, 2);
    } else if (this.headSet === 'hoa_ma') {
      // Sừng Hỏa Ma (glowing fiery curved horns)
      this.headGear.lineStyle(2, outline, 1);
      this.headGear.fillStyle(0xff4d1f, 1);
      this.headGear.fillTriangle(-11, -24, -20, -43, -3, -28);
      this.headGear.strokeTriangle(-11, -24, -20, -43, -3, -28);
      this.headGear.fillTriangle(11, -24, 20, -43, 3, -28);
      this.headGear.strokeTriangle(11, -24, 20, -43, 3, -28);
      this.headGear.fillStyle(0xffd43b, 1);
      this.headGear.fillCircle(-14, -34, 2.6);
      this.headGear.fillCircle(14, -34, 2.6);
    } else if (this.headSet === 'than_long') {
      // Vương Miện Thần Long (golden dragon crown + cyan dragon gem)
      this.headGear.lineStyle(2, 0x4a2e00, 1);
      this.headGear.fillStyle(0xf5b82e, 1);
      this.headGear.fillTriangle(-13, -23, -19, -40, -4, -26);
      this.headGear.strokeTriangle(-13, -23, -19, -40, -4, -26);
      this.headGear.fillTriangle(13, -23, 19, -40, 4, -26);
      this.headGear.strokeTriangle(13, -23, 19, -40, 4, -26);
      this.headGear.fillRoundedRect(-13, -26, 26, 6.5, 2.5);
      this.headGear.strokeRoundedRect(-13, -26, 26, 6.5, 2.5);
      this.headGear.fillStyle(0x38d9ff, 1);
      this.headGear.fillCircle(2, -23, 3.8);
      this.headGear.strokeCircle(2, -23, 3.8);
    }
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
    this.root.setScale(facing, 1); // Auto flip horizontal!

    const t = now * 0.0085;
    const hasSword = Boolean(this.weaponId);
    const smooth = Math.min(1, dt * 18);

    // Default: UPRIGHT STANDING IDLE (0 deg lean!)
    let tBackLegAngle = 0;
    let tFrontLegAngle = 0;
    let tBackLegY = -28;
    let tFrontLegY = -28;
    let tBackArmAngle = 6;
    let tFrontArmAngle = hasSword ? -16 : -6;
    let tTorsoY = 0;
    let tTorsoTilt = 0; // Upright 0°!
    let tHeadTilt = 0;
    let tWeaponRot = -14;

    if (state === 'dead') {
      tTorsoTilt = -88;
      tTorsoY = 18;
    } else if (state === 'punch' || (this.attackKind === 'punch' && now - this.attackStartAt < 250)) {
      const elapsed = now - this.attackStartAt;
      if (elapsed < 65) {
        tFrontArmAngle = hasSword ? -125 : -92;
        tWeaponRot = -45;
        tTorsoTilt = -6;
        tBackArmAngle = 35;
      } else {
        tFrontArmAngle = hasSword ? 42 : -82;
        tWeaponRot = hasSword ? 48 : 0;
        tTorsoTilt = 10;
        tBackArmAngle = 48;
        tFrontLegAngle = -16;
        tBackLegAngle = 18;
      }
    } else if (state === 'blast' || (this.attackKind === 'blast' && now - this.attackStartAt < 320)) {
      tFrontArmAngle = -84;
      tBackArmAngle = -72;
      tWeaponRot = 16;
      tTorsoTilt = 6;
    } else if (state === 'jump') {
      tFrontLegAngle = -26;
      tBackLegAngle = 24;
      tFrontLegY = -31;
      tFrontArmAngle = hasSword ? -44 : -36;
      tBackArmAngle = 34;
    } else if (state === 'run') {
      // Clear alternating walk/run footstep animation!
      const stride = Math.sin(t * 2.15);
      tFrontLegAngle = stride * 38;
      tBackLegAngle = -stride * 38;
      // Lift whichever foot is swinging forward!
      tFrontLegY = -28 - Math.max(0, stride) * 6;
      tBackLegY = -28 - Math.max(0, -stride) * 6;
      // Counter-phase arm swing
      tBackArmAngle = stride * 32;
      tFrontArmAngle = hasSword ? 26 + stride * 10 : -stride * 32;
      tWeaponRot = hasSword ? 20 : -14;
      tTorsoY = -Math.abs(stride) * 4.5;
      tTorsoTilt = 4; // Slight natural walk lean, staying upright
      tHeadTilt = -2;
    } else {
      // UPRIGHT IDLE with gentle upper-body breathing!
      const breath = Math.sin(t * 0.55);
      tTorsoY = breath * 2.2;
      tFrontArmAngle = (hasSword ? -14 : -5) + breath * 3;
      tBackArmAngle = 5 - breath * 3;
      tHeadTilt = breath * 1.5;
      tWeaponRot = -14 + breath * 3;
    }

    this.curBackLegAngle = Phaser.Math.Linear(this.curBackLegAngle, tBackLegAngle, smooth);
    this.curFrontLegAngle = Phaser.Math.Linear(this.curFrontLegAngle, tFrontLegAngle, smooth);
    this.curBackLegY = Phaser.Math.Linear(this.curBackLegY, tBackLegY, smooth);
    this.curFrontLegY = Phaser.Math.Linear(this.curFrontLegY, tFrontLegY, smooth);
    this.curBackArmAngle = Phaser.Math.Linear(this.curBackArmAngle, tBackArmAngle, smooth);
    this.curFrontArmAngle = Phaser.Math.Linear(this.curFrontArmAngle, tFrontArmAngle, smooth);
    this.curTorsoY = Phaser.Math.Linear(this.curTorsoY, tTorsoY, smooth);
    this.curTorsoTilt = Phaser.Math.Linear(this.curTorsoTilt, tTorsoTilt, smooth);
    this.curHeadTilt = Phaser.Math.Linear(this.curHeadTilt, tHeadTilt, smooth);
    this.curWeaponRot = Phaser.Math.Linear(this.curWeaponRot, tWeaponRot, smooth);

    // Apply transforms: legs stay grounded at hip & step alternately; upper body breathes!
    this.backLegGroup.setPosition(-6, this.curBackLegY).setAngle(this.curBackLegAngle);
    this.frontLegGroup.setPosition(6, this.curFrontLegY).setAngle(this.curFrontLegAngle);

    this.torsoGroup.setPosition(0, -42 + this.curTorsoY).setAngle(this.curTorsoTilt);
    this.backArmGroup.setPosition(-12, -52 + this.curTorsoY).setAngle(this.curBackArmAngle);
    this.frontArmGroup.setPosition(11, -52 + this.curTorsoY).setAngle(this.curFrontArmAngle);
    this.headGroup.setPosition(0, -58 + this.curTorsoY).setAngle(this.curHeadTilt);
    this.weaponSprite.setAngle(this.curWeaponRot);

    this.backPropGfx.setPosition(-8, -42 + this.curTorsoY).setAngle(Math.sin(t * 1.4) * 9 + (state === 'run' ? 14 : 0));

    if (this.auraGlow.visible) {
      this.auraGlow.setScale(2.9 + Math.sin(t * 0.9) * 0.25);
      this.auraGlow.setAlpha(0.22 + Math.abs(Math.sin(t * 0.9)) * 0.14);
    }
  }
}
