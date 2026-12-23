import Phaser from 'phaser';
import { EQUIPMENT_DEFINITIONS, MartialClassId } from '@shared/types';

export type RigVisualSet = 'default' | 'thanh_y' | 'xich_hoa' | 'huyen_vu' | 'tien_phong' | 'hoa_ma' | 'than_long';

export class CharacterRig {
  public readonly root: Phaser.GameObjects.Container;
  private readonly auraGlow: Phaser.GameObjects.Image;
  private readonly charSprite: Phaser.GameObjects.Sprite;
  private readonly weaponPivot: Phaser.GameObjects.Container;
  private readonly weaponSprite: Phaser.GameObjects.Image;

  private classId: MartialClassId;
  private visualSet: RigVisualSet = 'default';
  private weaponId: string | null = null;
  private baseScale = 0.45;
  private attackStartAt = 0;
  private attackKind: 'punch' | 'blast' | null = null;
  private lastAfterimageAt = 0;

  // Smooth spring-interpolated motion values
  private curOffsetX = 0;
  private curOffsetY = 0;
  private curScaleX = 1;
  private curScaleY = 1;
  private curTilt = 0;
  private curWeaponAngle = -20;
  private curWeaponX = 24;
  private curWeaponY = -44;

  constructor(private scene: Phaser.Scene, x: number, y: number, classId: MartialClassId) {
    this.classId = classId;
    this.root = scene.add.container(x, y).setDepth(10);

    this.auraGlow = scene.add
      .image(0, -46, 'spark_px')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.0)
      .setAlpha(0.32)
      .setVisible(false);

    this.charSprite = scene.add.sprite(0, 0, `char_${classId}`).setOrigin(0.5, 0.96);

    // Weapon pivot positioned right at the character's front hand grip
    this.weaponPivot = scene.add.container(24, -44);
    this.weaponSprite = scene.add
      .image(0, 0, 'weapon_sword_thanh_phong')
      .setOrigin(0.22, 0.78)
      .setScale(0.95)
      .setVisible(false);
    this.weaponPivot.add(this.weaponSprite);

    this.root.add([this.auraGlow, this.charSprite, this.weaponPivot]);
    this.applySpriteTexture();
  }

  private applySpriteTexture(): void {
    let texKey = `char_${this.classId}`;
    let targetH = 100;

    if (this.visualSet === 'than_long' && this.scene.textures.exists('outfit_than_long')) {
      texKey = 'outfit_than_long';
      targetH = 104;
      this.auraGlow.setTint(0xffd43b).setVisible(true);
      this.charSprite.clearTint();
    } else if (this.visualSet === 'hoa_ma' && this.scene.textures.exists('outfit_hoa_ma')) {
      texKey = 'outfit_hoa_ma';
      targetH = 104;
      this.auraGlow.setTint(0xff4d1f).setVisible(true);
      this.charSprite.clearTint();
    } else if (this.visualSet === 'tien_phong' && this.scene.textures.exists('outfit_tien_phong')) {
      texKey = 'outfit_tien_phong';
      targetH = 104;
      this.auraGlow.setTint(0x63e6be).setVisible(true);
      this.charSprite.clearTint();
    } else if (this.visualSet === 'thanh_y') {
      this.auraGlow.setTint(0x20c997).setVisible(true);
      this.charSprite.setTint(0xa8f5e2);
    } else if (this.visualSet === 'xich_hoa') {
      this.auraGlow.setTint(0xff6b35).setVisible(true);
      this.charSprite.setTint(0xffccb3);
    } else {
      this.auraGlow.setVisible(false);
      this.charSprite.clearTint();
    }

    if (this.charSprite.texture.key !== texKey && this.scene.textures.exists(texKey)) {
      this.charSprite.setTexture(texKey);
    }
    this.baseScale = targetH / Math.max(1, this.charSprite.height);
    this.charSprite.setScale(this.baseScale);
  }

  public setAppearance(classId: MartialClassId, equippedWeapon: string | null, equippedArmor: string | null): void {
    const nextSet: RigVisualSet =
      equippedArmor && EQUIPMENT_DEFINITIONS[equippedArmor]?.visualSet
        ? EQUIPMENT_DEFINITIONS[equippedArmor].visualSet!
        : 'default';

    if (this.classId !== classId || this.visualSet !== nextSet) {
      this.classId = classId;
      this.visualSet = nextSet;
      this.applySpriteTexture();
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
    this.charSprite.setTintFill(0xff6b6b);
    this.scene.time.delayedCall(110, () => {
      if (!this.charSprite || !this.charSprite.active) return;
      this.applySpriteTexture();
    });
  }

  public setVisible(visible: boolean): void {
    this.root.setVisible(visible);
  }

  public destroy(): void {
    this.root.destroy(true);
  }

  private getHandAnchor(): { x: number; y: number } {
    if (this.visualSet === 'than_long' || this.visualSet === 'hoa_ma' || this.visualSet === 'tien_phong') {
      return { x: 26, y: -44 };
    }
    return { x: 20, y: -46 };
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
    const smooth = Math.min(1, dt * 18);
    const hand = this.getHandAnchor();

    let tOffX = 0;
    let tOffY = 0;
    let tScaleX = 1;
    let tScaleY = 1;
    let tTilt = 0;
    let tWeaponX = hand.x;
    let tWeaponY = hand.y;
    let tWeaponAngle = -16;

    if (state === 'dead') {
      tTilt = -88;
      tOffY = 14;
      tWeaponAngle = 60;
    } else if (state === 'punch' || (this.attackKind === 'punch' && now - this.attackStartAt < 250)) {
      const elapsed = now - this.attackStartAt;
      if (elapsed < 65) {
        // Snappy anime wind-up
        tOffX = -6;
        tTilt = -8;
        tScaleX = 0.94;
        tScaleY = 1.06;
        tWeaponX = hand.x - 10;
        tWeaponY = hand.y - 12;
        tWeaponAngle = -115;
      } else {
        // Explosive forward slash lunge!
        tOffX = 16;
        tTilt = 11;
        tScaleX = 1.12;
        tScaleY = 0.92;
        tWeaponX = hand.x + 14;
        tWeaponY = hand.y + 4;
        tWeaponAngle = 62;
      }
    } else if (state === 'blast' || (this.attackKind === 'blast' && now - this.attackStartAt < 320)) {
      tOffX = -5;
      tTilt = -5;
      tScaleX = 1.08;
      tScaleY = 0.95;
      tWeaponX = hand.x + 10;
      tWeaponY = hand.y - 4;
      tWeaponAngle = 15;
    } else if (state === 'jump') {
      tScaleX = 0.93;
      tScaleY = 1.09;
      tTilt = 4;
      tWeaponX = hand.x - 2;
      tWeaponY = hand.y - 6;
      tWeaponAngle = -34;
    } else if (state === 'run') {
      const stride = Math.sin(t * 2.2);
      tOffY = -Math.abs(stride) * 7.5;
      tTilt = 8.5 + stride * 2.5;
      tScaleX = 1.03 - Math.abs(stride) * 0.04;
      tScaleY = 0.97 + Math.abs(stride) * 0.06;
      // Sleek anime sword-carry while sprinting
      tWeaponX = hand.x - 6;
      tWeaponY = hand.y + 2 + tOffY * 0.6;
      tWeaponAngle = 28 + stride * 9;

      // Subtle motion afterimage for fluid speed feel
      if (this.visualSet !== 'default' && now - this.lastAfterimageAt > 120) {
        this.lastAfterimageAt = now;
        const ghost = this.scene.add
          .sprite(x, y + this.curOffsetY, this.charSprite.texture.key)
          .setOrigin(0.5, 0.96)
          .setScale(this.baseScale * facing, this.baseScale)
          .setTint(this.auraGlow.tintTopLeft)
          .setAlpha(0.28)
          .setDepth(8);
        this.scene.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 180,
          onComplete: () => ghost.destroy(),
        });
      }
    } else {
      // Smooth rhythmic breathing idle
      const breath = Math.sin(t * 0.55);
      tScaleY = 1 + breath * 0.028;
      tScaleX = 1 - breath * 0.018;
      tWeaponY = hand.y + breath * 2.5;
      tWeaponAngle = -14 + breath * 5;
    }

    this.curOffsetX = Phaser.Math.Linear(this.curOffsetX, tOffX, smooth);
    this.curOffsetY = Phaser.Math.Linear(this.curOffsetY, tOffY, smooth);
    this.curScaleX = Phaser.Math.Linear(this.curScaleX, tScaleX, smooth);
    this.curScaleY = Phaser.Math.Linear(this.curScaleY, tScaleY, smooth);
    this.curTilt = Phaser.Math.Linear(this.curTilt, tTilt, smooth);
    this.curWeaponX = Phaser.Math.Linear(this.curWeaponX, tWeaponX, smooth);
    this.curWeaponY = Phaser.Math.Linear(this.curWeaponY, tWeaponY, smooth);
    this.curWeaponAngle = Phaser.Math.Linear(this.curWeaponAngle, tWeaponAngle, smooth);

    this.charSprite.setPosition(this.curOffsetX, this.curOffsetY);
    this.charSprite.setScale(this.baseScale * this.curScaleX, this.baseScale * this.curScaleY);
    this.charSprite.setAngle(this.curTilt);

    this.weaponPivot.setPosition(this.curOffsetX + this.curWeaponX, this.curOffsetY + this.curWeaponY);
    this.weaponPivot.setAngle(this.curWeaponAngle);

    if (this.auraGlow.visible) {
      this.auraGlow.setPosition(this.curOffsetX, this.curOffsetY - 46);
      this.auraGlow.setScale(2.9 + Math.sin(t * 0.9) * 0.28);
      this.auraGlow.setAlpha(0.26 + Math.abs(Math.sin(t * 0.9)) * 0.14);
    }
  }
}
