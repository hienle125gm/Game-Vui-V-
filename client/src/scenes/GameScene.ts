import Phaser from 'phaser';
import {
  AttackBroadcast,
  CLASS_DEFINITIONS,
  COMBAT_CONFIG,
  COSTUME_DEFINITIONS,
  DamageEvent,
  DoanhTraiLobbyInfo,
  DummyState,
  EQUIPMENT_DEFINITIONS,
  getSkillCooldownMultiplier,
  MAP_CONFIGS,
  MapId,
  MartialClassId,
  MONSTER_DEFINITIONS,
  MonsterState,
  MOUNT_DEFINITIONS,
  MountAnimState,
  PlayerState,
  SkillType,
  STAT_UPGRADE_CONFIGS,
  VILLAGE_NPCS,
  WORLD_CONFIG,
  WorldSnapshot,
} from '@shared/types';
import { THAN_TIEN_DAO_CONFIG } from '@shared/thanTienDaoConfig';
import { generateAllGameTextures, preloadGameAssets } from '../graphics/PixelArtGenerator';
import { generateAllCostumeTextures, preloadCostumeAssets } from '../graphics/CostumePixelArt';
import { generateAllMountTextures, MountRig } from '../graphics/MountRenderer';
import { BossAnimationRig } from '../graphics/BossController';
import { bakeAnimatedMonsterSheets, MonsterAnimController } from '../graphics/MonsterRig';
import { bakeBossFinisherSpritesheets } from '../graphics/BossFinisherSprites';
import { CharacterRig } from '../graphics/CharacterRig';
import { gameSocket, JoinedData } from '../network/socket';
import { soundFX } from '../audio/SoundFX';

interface PlayerVisual {
  rig: CharacterRig;
  mountRig: MountRig;
  shadow: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  hitZone?: Phaser.GameObjects.Zone;
  shieldSprite?: Phaser.GameObjects.Image;
  discipleSprite?: Phaser.GameObjects.Sprite;
  discipleShadow?: Phaser.GameObjects.Image;
  discipleName?: Phaser.GameObjects.Text;
  discipleCurX?: number;
  discipleCurY?: number;
  discipleClassId?: MartialClassId;
  latestState: PlayerState;
  curX: number;
  curY: number;
  targetX: number;
  targetY: number;
  mapId: MapId;
  classId: MartialClassId;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  isMounted: boolean;
  mountId: string | null;
  mountState: MountAnimState;
  facing: 1 | -1;
  anim: PlayerState['anim'];
  attackUntil: number;
  alive: boolean;
}

interface MonsterVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpTrail: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  hpTargetW: number;
  targetX: number;
  targetY: number;
  mapId: MapId;
  type: MonsterState['type'];
  state: MonsterState['state'];
  facing: 1 | -1;
  alive: boolean;
  baseScale: number;
  baseShadowScale: number;
  phaseOffset: number;
  bossRig?: BossAnimationRig;
  animCtrl?: MonsterAnimController;
  bossActionKind?: 'none' | 'punch' | 'blast';
  bossActionStartedAt?: number;
  bossStrikeShakeDone?: boolean;
  bossChargeRing?: Phaser.GameObjects.Image;
  lastAuraAt?: number;
  lastStepDustAt?: number;
  recoilX?: number;
  lungeUntil?: number;
  lungeDir?: 1 | -1;
}

interface DummyVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  hpText: Phaser.GameObjects.Text;
  x: number;
  y: number;
}

export type VillageInteractTarget = 'quest' | 'shop' | 'chest' | 'master' | 'tower';

interface LootCoin {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  bornAt: number;
}

export interface HudBridge {
  onSelfStateUpdate: (player: PlayerState) => void;
  onCooldownTrigger: (skill: SkillType | 'dash', cooldownMs: number) => void;
  onMinimapUpdate: (snapshot: WorldSnapshot, selfId: string, currentMap: MapId) => void;
  onMapChanged: (mapId: MapId) => void;
  onInteractNpc: (target: VillageInteractTarget) => void;
  onComboHit: () => void;
  onBossUpdate: (boss: { name: string; hp: number; maxHp: number } | null) => void;
  onDoanhTraiUpdate?: (info: DoanhTraiLobbyInfo) => void;
  onPlayerClick?: (player: PlayerState, screenX: number, screenY: number) => void;
  onAutoGrindChange?: (enabled: boolean) => void;
  isInputBlocked: () => boolean;
}

export class GameScene extends Phaser.Scene {
  private selfId = '';
  private selfPlayer: PlayerState | null = null;
  private currentMap: MapId = 'rung_linh_thu';
  private localX: number = WORLD_CONFIG.SPAWN_X;
  private localY: number = WORLD_CONFIG.GROUND_Y;
  private localVx = 0;
  private localVy = 0;
  private localFacing: 1 | -1 = 1;
  private onGround = true;
  private localAttackAnim: 'punch' | 'blast' | null = null;
  private localAttackUntil = 0;

  private lastPunchClientAt = 0;
  private lastBlastClientAt = 0;
  private lastTacticalClientAt = 0;
  private lastUltimateClientAt = 0;
  private lastFinisherClientAt = 0;
  private lastDashClientAt = 0;
  private lastMoveSentAt = 0;
  private lastDustAt = 0;
  private lastPortalAt = 0;
  private lastChargeSfxAt = 0;
  private isLocalCharging = false;
  private isDashing = false;
  private isFlying = false;
  private airHoldMs = 0;
  private lastJetstreamAt = 0;
  private coyoteUntil = 0;
  private jumpBufferUntil = 0;
  private punchBufferUntil = 0;
  private dashBufferUntil = 0;
  private cameraLookAheadX = 0;
  private lockedTargetId: string | null = null;
  private manualTargetLock = false;
  private targetArrow!: Phaser.GameObjects.Text;
  private autoGrindEnabled = false;
  private autoGrindChargeUntil = 0;
  private speechBubbles = new Map<string, { container: Phaser.GameObjects.Container; expiresAt: number }>();
  private hitstopUntil = 0;
  private animClock = 0;

  private forestContainer!: Phaser.GameObjects.Container;
  private villageContainer!: Phaser.GameObjects.Container;
  private voAnhContainer!: Phaser.GameObjects.Container;
  private voDaiContainer!: Phaser.GameObjects.Container;
  private vanYeuContainer!: Phaser.GameObjects.Container;
  private bossContainer!: Phaser.GameObjects.Container;
  private thienTienDaoContainer!: Phaser.GameObjects.Container;
  private ttdWaterfalls: Phaser.GameObjects.TileSprite[] = [];
  private ttdLanterns: Phaser.GameObjects.Image[] = [];
  private ttdClouds: Array<{ obj: Phaser.GameObjects.Image; speed: number }> = [];
  private ttdPlatforms: Array<{ x: number; y: number; width: number }> = [];
  private questMarkerText!: Phaser.GameObjects.Text;
  private interactHintText!: Phaser.GameObjects.Text;
  private portalSprites: Phaser.GameObjects.Image[] = [];

  private playerVisuals = new Map<string, PlayerVisual>();
  private monsterVisuals = new Map<string, MonsterVisual>();
  private dummyVisuals = new Map<string, DummyVisual>();
  private projectileSprites = new Map<
    string,
    { sprite: Phaser.GameObjects.Sprite; classId: MartialClassId; mapId: MapId; skillLevel: number }
  >();
  private platforms: Array<{ x: number; y: number; width: number }> = [];
  private dtContainers: Partial<Record<'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4', Phaser.GameObjects.Container>> = {};
  private dtGateVisuals: Partial<
    Record<
      'dt_map1' | 'dt_map2' | 'dt_map3',
      { portal: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }
    >
  > = {};
  private latestDoanhTrai: DoanhTraiLobbyInfo | null = null;
  private fireflies: Array<{ obj: Phaser.GameObjects.Image; baseX: number; baseY: number; speed: number; phase: number }> = [];
  private fallingLeaves: Array<{ obj: Phaser.GameObjects.Image; vx: number; vy: number; spin: number }> = [];
  private lootCoins: LootCoin[] = [];
  private foregroundGrass!: Phaser.GameObjects.Graphics;

  private keys!: {
    A: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    W: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    J: Phaser.Input.Keyboard.Key;
    K: Phaser.Input.Keyboard.Key;
    U: Phaser.Input.Keyboard.Key;
    I: Phaser.Input.Keyboard.Key;
    O: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    C: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    TAB: Phaser.Input.Keyboard.Key;
    M: Phaser.Input.Keyboard.Key;
    T: Phaser.Input.Keyboard.Key;
  };

  private isMounted = false;
  private mountState: MountAnimState = 'idle';
  private mountTakeoffUntil = 0;
  private mountLandingUntil = 0;

  // Mobile / Touch Virtual Controls Bridge (zero conflict with keyboard!)
  public virtualInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    charge: false,
    jumpJustPressed: false,
    punchJustPressed: false,
    blastJustPressed: false,
    tacticalJustPressed: false,
    ultimateJustPressed: false,
    finisherJustPressed: false,
    dashJustPressed: false,
    interactJustPressed: false,
    mountJustPressed: false,
  };

  private hudBridge!: HudBridge;
  private joinedData: JoinedData | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  public configure(hudBridge: HudBridge, joinedData: JoinedData): void {
    this.hudBridge = hudBridge;
    this.joinedData = joinedData;
  }

  public preload(): void {
    preloadGameAssets(this);
    preloadCostumeAssets(this);
    // Doanh Trại Thí Luyện (4 Maps + 10 4-Pose Spritesheets + NPC Tháp Chủ)
    this.load.image('bg_dt_map1', '/assets/doanhtrai/bg_dt_map1.jpg');
    this.load.image('bg_dt_map2', '/assets/doanhtrai/bg_dt_map2.jpg');
    this.load.image('bg_dt_map3', '/assets/doanhtrai/bg_dt_map3.jpg');
    this.load.image('bg_dt_map4', '/assets/doanhtrai/bg_dt_map4.jpg');
    this.load.image('npc_thap_chu', '/assets/doanhtrai/npc_thap_chu.png');
    const dtMobSheets = ['dt_linh_giap', 'dt_cung_thu', 'dt_kiem_si', 'dt_phap_su', 'dt_thich_khach', 'dt_ve_binh'];
    for (const k of dtMobSheets) {
      this.load.spritesheet(`sheet_${k}`, `/assets/doanhtrai/sheet_${k}.png`, { frameWidth: 256, frameHeight: 256 });
    }
    const dtBossSheets = ['dt_boss_thiet_khoi', 'dt_boss_thanh_phong', 'dt_boss_anh_sat', 'dt_boss_chien_than'];
    for (const k of dtBossSheets) {
      this.load.spritesheet(`sheet_${k}`, `/assets/doanhtrai/sheet_${k}.png`, { frameWidth: 320, frameHeight: 320 });
      this.load.spritesheet(`sheet10_${k}`, `/assets/doanhtrai/sheet10_${k}.png`, { frameWidth: 320, frameHeight: 320 });
    }
    // 6 New Class Skills ([U] Tactical & [I] Ultimate) Transparent HD VFX
    const skillV2Vfx = [
      'vfx_tq_shield',
      'vfx_tq_lion',
      'vfx_pa_crescent',
      'vfx_pa_sword',
      'vfx_pa_ring',
      'vfx_hl_lotus',
      'vfx_hl_meteor',
    ];
    for (const k of skillV2Vfx) {
      this.load.image(k, `/assets/skills_v2/${k}.png`);
    }
    // Map Vô Ảnh Ma Cốc + Boss Hắc Sát Ma Tôn (8-frame) + Tiểu Sư Đệ (3 classes x 8-frame)
    this.load.image('bg_vo_anh_ma_coc', '/assets/maps/map_vo_anh_ma_coc.jpg');
    this.load.spritesheet('sheet8_hac_sat_ma_ton', '/assets/boss/sheet8_hac_sat_ma_ton.png', {
      frameWidth: 320,
      frameHeight: 320,
    });
    this.load.spritesheet('sheet24_hac_long_ma_de', '/assets/boss/sheet24_hac_long_ma_de.png', {
      frameWidth: 320,
      frameHeight: 320,
    });
    this.load.spritesheet('sheet6_mount_rong_vang', '/assets/mounts/sheet6_mount_rong_vang.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('sheet6_mount_phuong_hoang', '/assets/mounts/sheet6_mount_phuong_hoang.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('sheet8_disciple_thiet_quyen', '/assets/disciple/sheet8_disciple_thiet_quyen.png', {
      frameWidth: 224,
      frameHeight: 224,
    });
    this.load.spritesheet('sheet8_disciple_phong_anh', '/assets/disciple/sheet8_disciple_phong_anh.png', {
      frameWidth: 224,
      frameHeight: 224,
    });
    this.load.spritesheet('sheet8_disciple_hoa_linh', '/assets/disciple/sheet8_disciple_hoa_linh.png', {
      frameWidth: 224,
      frameHeight: 224,
    });
    // Tier 9 Chí Tôn Equipped Hero Full-Set 6-Pose Animated Spritesheets
    const t9Classes = ['thiet_quyen', 'phong_anh', 'hoa_linh'];
    const t9Poses = ['idle', 'run1', 'run2', 'attack1', 'attack2', 'fly'];
    for (const cls of t9Classes) {
      this.load.image(`set_t9_${cls}`, `/assets/gear/set_t9_${cls}.png`);
      for (const pose of t9Poses) {
        this.load.image(`set_t9_${cls}_${pose}`, `/assets/gear/set_t9_${cls}_${pose}.png`);
      }
    }
    // Dragon Ball / Ngọc Rồng 12-Frame Animated Enhancement Ki Flame Aura (Idle / Move / Combat)
    this.load.spritesheet('aura_dbz_sheet', '/assets/enhance/aura_dbz_sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    // Võ Đài Tỷ Thí (Solo 1v1 Arena)
    this.load.image('bg_vo_dai', '/assets/maps/map_vo_dai.jpg');
  }

  public create(): void {
    generateAllGameTextures(this);
    bakeAnimatedMonsterSheets(this);
    bakeBossFinisherSpritesheets(this);
    generateAllCostumeTextures(this);
    generateAllMountTextures(this);
    this.buildForestMap();
    this.buildVillageMap();
    this.buildVoAnhMaCocMap();
    this.buildVoDaiMap();
    this.buildVanYeuMap();
    this.buildBossMap();
    this.buildThienTienDaoMap();
    this.buildDoanhTraiMaps();
    this.buildAtmosphericDepth();
    this.setupKeyboard();
    this.setupNetworkListeners();

    this.interactHintText = this.add
      .text(0, 0, '[E] Tương tác', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: 'rgba(12, 20, 32, 0.85)',
        padding: { x: 8, y: 3 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setVisible(false);

    // Ngọc Rồng Online red targeting arrow above locked monster/dummy/PvP opponent
    this.targetArrow = this.add
      .text(0, 0, '▼', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ff3b30',
        stroke: '#fff3bf',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(68)
      .setVisible(false);

    this.switchActiveMap('rung_linh_thu');

    if (this.joinedData) {
      this.applyJoinedData(this.joinedData);
    }
  }

  private buildForestMap(): void {
    this.forestContainer = this.add.container(0, 0).setDepth(0);
    const W = MAP_CONFIGS.rung_linh_thu.width;
    const H = WORLD_CONFIG.HEIGHT;

    const bgTex = this.textures.get('bg_forest').getSourceImage() as HTMLImageElement;
    const aspect = bgTex && bgTex.height > 0 ? bgTex.width / bgTex.height : 16 / 9;
    const tileW = Math.round(H * aspect);
    const tileCount = Math.ceil(W / tileW) + 1;

    for (let i = 0; i < tileCount; i++) {
      const img = this.add.image(i * tileW + tileW / 2, H / 2, 'bg_forest');
      img.setDisplaySize(tileW + 2, H);
      if (i % 2 === 1) img.setFlipX(true);
      this.forestContainer.add(img);
    }

    const floorBlend = this.add.graphics();
    floorBlend.fillGradientStyle(0x0b1f14, 0x0b1f14, 0x08150e, 0x08150e, 0, 0, 0.32, 0.32);
    floorBlend.fillRect(0, WORLD_CONFIG.GROUND_Y - 12, W, H - WORLD_CONFIG.GROUND_Y + 20);
    this.forestContainer.add(floorBlend);

    // Portal on left edge leading to Làng Linh Thú
    const portal = this.add.image(VILLAGE_NPCS.FOREST_PORTAL_TO_VILLAGE_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex');
    portal.setScale(0.92);
    this.portalSprites.push(portal);
    this.forestContainer.add(portal);

    const portalLabel = this.add
      .text(VILLAGE_NPCS.FOREST_PORTAL_TO_VILLAGE_X + 26, WORLD_CONFIG.GROUND_Y - 146, '⛩ Cổng Làng Linh Thú (← Đi trái)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: 'rgba(18, 28, 40, 0.82)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.forestContainer.add(portalLabel);

    // Portal on RIGHT edge leading to Cấm Địa Vạn Yêu
    const bossPortal = this.add
      .image(VILLAGE_NPCS.FOREST_PORTAL_TO_BOSS_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
      .setTint(0xae3ec9)
      .setScale(1.0);
    this.portalSprites.push(bossPortal);
    this.forestContainer.add(bossPortal);

    const bossPortalLabel = this.add
      .text(VILLAGE_NPCS.FOREST_PORTAL_TO_BOSS_X - 40, WORLD_CONFIG.GROUND_Y - 150, '🌙 Cấm Địa Vạn Yêu (→ Đi phải)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#e599f7',
        backgroundColor: 'rgba(28, 12, 48, 0.88)',
        padding: { x: 9, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.forestContainer.add(bossPortalLabel);

    for (let i = 0; i < 32; i++) {
      const fx = Phaser.Math.Between(80, W - 60);
      const fy = Phaser.Math.Between(120, WORLD_CONFIG.GROUND_Y - 30);
      const mote = this.add
        .image(fx, fy, 'spark_px')
        .setTint(i % 3 === 0 ? 0xd8f5a2 : 0xfff3bf)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.22, 0.45))
        .setAlpha(0.6);
      this.forestContainer.add(mote);
      this.fireflies.push({
        obj: mote,
        baseX: fx,
        baseY: fy,
        speed: Phaser.Math.FloatBetween(0.6, 1.4),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    const zoneSigns = [
      { x: 250, label: '⛩ Cổng Rừng Linh Thú' },
      { x: 740, label: '🌿 Bãi Slime' },
      { x: 1520, label: '🐺 Lãnh Địa Sói Rừng' },
      { x: 2140, label: '😈 Hang Ổ Ma Thú' },
    ];
    for (const sign of zoneSigns) {
      this.forestContainer.add(
        this.add
          .text(sign.x, 125, sign.label, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fff9db',
            backgroundColor: 'rgba(18, 28, 40, 0.72)',
            padding: { x: 12, y: 5 },
            stroke: '#000000',
            strokeThickness: 2,
          })
          .setOrigin(0.5)
      );
    }

    this.platforms = [
      { x: 420, y: 392, width: 156 },
      { x: 960, y: 386, width: 156 },
      { x: 1520, y: 390, width: 156 },
      { x: 2050, y: 384, width: 156 },
    ];
    for (const plat of this.platforms) {
      this.forestContainer.add(
        this.add.image(plat.x, plat.y + 12, 'platform_tile').setDisplaySize(plat.width, 30)
      );
    }
  }

  private buildVillageMap(): void {
    this.villageContainer = this.add.container(0, 0).setDepth(0);
    const W = MAP_CONFIGS.lang_linh_thu.width;
    const H = WORLD_CONFIG.HEIGHT;

    const bgTex = this.textures.get('bg_village').getSourceImage() as HTMLImageElement;
    const aspect = bgTex && bgTex.height > 0 ? bgTex.width / bgTex.height : 16 / 9;
    const tileW = Math.round(H * aspect);
    const tileCount = Math.ceil(W / tileW) + 1;

    for (let i = 0; i < tileCount; i++) {
      const img = this.add.image(i * tileW + tileW / 2, H / 2, 'bg_village');
      img.setDisplaySize(tileW + 2, H);
      if (i % 2 === 1) img.setFlipX(true);
      this.villageContainer.add(img);
    }

    // Safe Zone Banner
    this.villageContainer.add(
      this.add
        .text(500, 120, '🏮 Làng Linh Thú – Khu An Toàn', {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fff3bf',
          backgroundColor: 'rgba(18, 28, 40, 0.78)',
          padding: { x: 14, y: 6 },
          stroke: '#000',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
    );

    // 1. NPC Trưởng Làng (Nhiệm Vụ)
    const qShadow = this.add.image(VILLAGE_NPCS.QUEST_X, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.8);
    const qNpc = this.add
      .sprite(VILLAGE_NPCS.QUEST_X, WORLD_CONFIG.GROUND_Y, 'npc_quest')
      .setOrigin(0.5, 0.96)
      .setFlipX(true)
      .setInteractive({ useHandCursor: true });
    qNpc.setScale(116 / Math.max(1, qNpc.height));
    qNpc.on('pointerdown', () => this.hudBridge.onInteractNpc('quest'));

    const qLabel = this.add
      .text(VILLAGE_NPCS.QUEST_X, WORLD_CONFIG.GROUND_Y - 128, 'Trưởng Làng\n(Nhiệm Vụ)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        align: 'center',
        color: '#fff3bf',
        backgroundColor: 'rgba(15, 24, 36, 0.8)',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5);

    this.questMarkerText = this.add
      .text(VILLAGE_NPCS.QUEST_X, WORLD_CONFIG.GROUND_Y - 166, '!', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffd43b',
        stroke: '#5c2b00',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.villageContainer.add([qShadow, qNpc, qLabel, this.questMarkerText]);

    // 1.5. NPC Tháp Chủ Huyền Cơ (Doanh Trại Thí Luyện — 1 Lượt/Ngày + Co-op 1-4 người)
    const tShadow = this.add.image(VILLAGE_NPCS.TOWER_X, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.9);
    const tNpc = this.add
      .sprite(VILLAGE_NPCS.TOWER_X, WORLD_CONFIG.GROUND_Y, this.textures.exists('npc_thap_chu') ? 'npc_thap_chu' : 'npc_quest')
      .setOrigin(0.5, 0.96)
      .setInteractive({ useHandCursor: true });
    tNpc.setScale(124 / Math.max(1, tNpc.height));
    tNpc.on('pointerdown', () => this.hudBridge.onInteractNpc('tower'));
    const tLabel = this.add
      .text(VILLAGE_NPCS.TOWER_X, WORLD_CONFIG.GROUND_Y - 138, '🏯 Tháp Chủ Huyền Cơ\n(Doanh Trại • 1 Lượt/Ngày)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        align: 'center',
        color: '#e599f7',
        backgroundColor: 'rgba(24, 14, 42, 0.88)',
        padding: { x: 7, y: 3 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.villageContainer.add([tShadow, tNpc, tLabel]);

    // 2. NPC Thợ Rèn (Bán Trang Bị)
    const sShadow = this.add.image(VILLAGE_NPCS.SHOP_X, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.85);
    const sNpc = this.add
      .sprite(VILLAGE_NPCS.SHOP_X, WORLD_CONFIG.GROUND_Y, 'npc_shop')
      .setOrigin(0.5, 0.96)
      .setInteractive({ useHandCursor: true });
    sNpc.setScale(122 / Math.max(1, sNpc.height));
    sNpc.on('pointerdown', () => this.hudBridge.onInteractNpc('shop'));

    const sLabel = this.add
      .text(VILLAGE_NPCS.SHOP_X, WORLD_CONFIG.GROUND_Y - 134, '⚒ Thợ Rèn\n(Bán Trang Bị)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        align: 'center',
        color: '#ffd8a8',
        backgroundColor: 'rgba(15, 24, 36, 0.8)',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5);

    this.villageContainer.add([sShadow, sNpc, sLabel]);

    // 3. Rương Chứa Đồ
    const cShadow = this.add.image(VILLAGE_NPCS.CHEST_X, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.85);
    const chest = this.add
      .sprite(VILLAGE_NPCS.CHEST_X, WORLD_CONFIG.GROUND_Y, 'prop_chest')
      .setOrigin(0.5, 0.95)
      .setInteractive({ useHandCursor: true });
    chest.setScale(72 / Math.max(1, chest.height));
    chest.on('pointerdown', () => this.hudBridge.onInteractNpc('chest'));

    const cLabel = this.add
      .text(VILLAGE_NPCS.CHEST_X, WORLD_CONFIG.GROUND_Y - 88, '📦 Rương Chứa Đồ', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: 'rgba(15, 24, 36, 0.8)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);

    this.villageContainer.add([cShadow, chest, cLabel]);

    // 3b. NPC Đại Sư Võ Quán (Bán Sách Nâng Cấp Chiêu – đứng sát bên trái Bãi Tập Bù Nhìn!)
    const mShadow = this.add.image(VILLAGE_NPCS.MASTER_X, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.88);
    const mAura = this.add
      .image(VILLAGE_NPCS.MASTER_X, WORLD_CONFIG.GROUND_Y - 52, 'spark_px')
      .setTint(0xffd43b)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.8)
      .setAlpha(0.28);
    const mNpc = this.add
      .sprite(VILLAGE_NPCS.MASTER_X, WORLD_CONFIG.GROUND_Y, 'npc_master')
      .setOrigin(0.5, 0.96)
      .setInteractive({ useHandCursor: true });
    mNpc.setScale(128 / Math.max(1, mNpc.height));
    mNpc.on('pointerdown', () => this.hudBridge.onInteractNpc('master'));

    const mLabel = this.add
      .text(VILLAGE_NPCS.MASTER_X, WORLD_CONFIG.GROUND_Y - 134, '🥋 Đại Sư Võ Quán\n(Bán Sách Chiêu)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        align: 'center',
        color: '#ffe066',
        backgroundColor: 'rgba(28, 18, 8, 0.86)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);

    this.villageContainer.add([mShadow, mAura, mNpc, mLabel]);

    // 4. Bãi Tập Bù Nhìn (wooden stage + banner)
    const stageCenterX = 1290;
    const stage = this.add.image(stageCenterX, WORLD_CONFIG.GROUND_Y + 6, 'training_stage').setDisplaySize(460, 26);
    const stageBanner = this.add
      .text(stageCenterX, WORLD_CONFIG.GROUND_Y - 148, '🌿 Bãi Tập Bù Nhìn (Đấm J / Chưởng K để thử sát thương)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#b2f2bb',
        backgroundColor: 'rgba(15, 28, 22, 0.82)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);
    this.villageContainer.add([stage, stageBanner]);

    // 5. Portal on right edge returning to Rừng Linh Thú
    const portal = this.add.image(VILLAGE_NPCS.PORTAL_TO_FOREST_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex');
    portal.setScale(0.95);
    this.portalSprites.push(portal);

    // Left Portal in Làng Linh Thú -> Vô Ảnh Ma Cốc (Boss Nhận Tiểu Sư Đệ!)
    const voAnhPortal = this.add
      .image(VILLAGE_NPCS.PORTAL_TO_VO_ANH_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
      .setTint(0xff4d6d)
      .setScale(0.95);
    this.portalSprites.push(voAnhPortal);
    const voAnhLabel = this.add
      .text(VILLAGE_NPCS.PORTAL_TO_VO_ANH_X + 76, WORLD_CONFIG.GROUND_Y - 146, '⚔️ Vô Ảnh Ma Cốc – Boss Đệ Tử (← Đi trái)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ff8787',
        backgroundColor: 'rgba(36, 10, 18, 0.88)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.villageContainer.add([voAnhPortal, voAnhLabel]);
    const portalLabel = this.add
      .text(VILLAGE_NPCS.PORTAL_TO_FOREST_X - 24, WORLD_CONFIG.GROUND_Y - 146, '⛩ Cổng Rừng Linh Thú (Đi phải →)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: 'rgba(18, 28, 40, 0.84)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // 6. Sky Cloud Portal at top of Làng Linh Thú -> Fly UP to enter Thần Tiên Đảo!
    const skyPortal = this.add
      .image(900, 148, 'portal_vortex')
      .setTint(0x74c0fc)
      .setScale(0.96, 0.52)
      .setAlpha(0.92);
    this.portalSprites.push(skyPortal);
    const skyLabel = this.add
      .text(900, 198, '☁️ Bay lên trời → Thần Tiên Đảo ↑ (Cưỡi Hạc [M] + Space)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#a5d8ff',
        backgroundColor: 'rgba(14, 34, 62, 0.86)',
        padding: { x: 10, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    this.villageContainer.add([portal, portalLabel, skyPortal, skyLabel]);
  }

  private buildVanYeuMap(): void {
    this.vanYeuContainer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const W = MAP_CONFIGS.cam_dia_van_yeu.width;
    const H = WORLD_CONFIG.HEIGHT;

    // 1. Seamless HD moonlit ruins background (exact half-width coverage: ZERO gap!)
    const panelW = Math.ceil(W * 0.5) + 6;
    const bgLeft = this.add.image(panelW * 0.5 - 2, H / 2, 'bg_van_yeu').setDisplaySize(panelW, H);
    const bgRight = this.add.image(W - panelW * 0.5 + 2, H / 2, 'bg_van_yeu').setDisplaySize(panelW, H).setFlipX(true);
    this.vanYeuContainer.add([bgLeft, bgRight]);

    // Soft atmospheric mist veil to smoothly merge the center transition & add moonlit depth
    const seamMist = this.add.graphics();
    seamMist.fillGradientStyle(0x160d2b, 0x160d2b, 0x160d2b, 0x160d2b, 0, 0.55, 0, 0.55);
    seamMist.fillRect(W * 0.5 - 190, 0, 190, WORLD_CONFIG.GROUND_Y);
    seamMist.fillGradientStyle(0x160d2b, 0x160d2b, 0x160d2b, 0x160d2b, 0.55, 0, 0.55, 0);
    seamMist.fillRect(W * 0.5, 0, 190, WORLD_CONFIG.GROUND_Y);
    this.vanYeuContainer.add(seamMist);

    // 2. Crisp HD Carved Ancient Stone Road along GROUND_Y (zero blur, glowing purple rune cracks!)
    if (this.textures.exists('vanyeu_stone_road')) {
      const road = this.add
        .tileSprite(W / 2, WORLD_CONFIG.GROUND_Y + 52, W, 118, 'vanyeu_stone_road')
        .setDepth(2);
      this.vanYeuContainer.add(road);
    }

    // Soft purple spirit mist hovering right above the ancient stone road
    const groundMist = this.add.graphics();
    groundMist.fillGradientStyle(0x7048e8, 0x7048e8, 0x120924, 0x120924, 0, 0, 0.24, 0.24);
    groundMist.fillRect(0, WORLD_CONFIG.GROUND_Y - 36, W, 38);
    this.vanYeuContainer.add(groundMist);

    // 3. Ambient glowing cyan crystal motes & purple demon wisps across Cấm Địa Vạn Yêu
    for (let i = 0; i < 40; i++) {
      const fx = Phaser.Math.Between(90, W - 90);
      const fy = Phaser.Math.Between(100, WORLD_CONFIG.GROUND_Y - 12);
      const mote = this.add
        .image(fx, fy, 'spark_px')
        .setTint(i % 3 === 0 ? 0x38d9ff : i % 2 === 0 ? 0xcc5de8 : 0xda77f2)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.24, 0.56))
        .setAlpha(0.65);
      this.vanYeuContainer.add(mote);
      this.fireflies.push({
        obj: mote,
        baseX: fx,
        baseY: fy,
        speed: Phaser.Math.FloatBetween(0.7, 1.5),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Left Portal -> Rừng Linh Thú
    const leftPortal = this.add
      .image(VILLAGE_NPCS.VANYEU_PORTAL_TO_FOREST_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
      .setTint(0x63e6be)
      .setScale(0.92);
    this.portalSprites.push(leftPortal);
    const leftLabel = this.add
      .text(VILLAGE_NPCS.VANYEU_PORTAL_TO_FOREST_X + 34, WORLD_CONFIG.GROUND_Y - 148, '🌲 Về Rừng Linh Thú (← Đi trái)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#96f2d7',
        backgroundColor: 'rgba(14, 24, 38, 0.86)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Right Portal -> Cấm Địa Ma Thú
    const rightPortal = this.add
      .image(VILLAGE_NPCS.VANYEU_PORTAL_TO_BOSS_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
      .setTint(0xff4d6d)
      .setScale(1.0);
    this.portalSprites.push(rightPortal);
    const rightLabel = this.add
      .text(VILLAGE_NPCS.VANYEU_PORTAL_TO_BOSS_X - 42, WORLD_CONFIG.GROUND_Y - 148, '👹 Cấm Địa Ma Thú – BOSS (→ Đi phải)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#ff8787',
        backgroundColor: 'rgba(40, 10, 22, 0.88)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    this.vanYeuContainer.add([leftPortal, leftLabel, rightPortal, rightLabel]);
  }

  private buildVoAnhMaCocMap(): void {
    this.voAnhContainer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const W = MAP_CONFIGS.vo_anh_ma_coc.width;
    const H = WORLD_CONFIG.HEIGHT;

    const bg = this.add.image(W / 2, H / 2, 'bg_vo_anh_ma_coc').setDepth(0);
    bg.setDisplaySize(W, H);
    this.voAnhContainer.add(bg);

    // Subtle right-edge portal label matching the dragon stone archway painted on the artwork!
    const exitLabel = this.add
      .text(VILLAGE_NPCS.VO_ANH_PORTAL_TO_VILLAGE_X - 40, WORLD_CONFIG.GROUND_Y - 165, '⛩ Về Làng Linh Thú (Đi phải →)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#a5f3fc',
        backgroundColor: 'rgba(12, 22, 36, 0.86)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(12);
    const sealTitle = this.add
      .text(680, WORLD_CONFIG.GROUND_Y - 220, '🔥 ĐÀI PHONG ẤN ĐỆ TỬ – HẠ HẮC SÁT MA TÔN ĐỂ NHẬN TIỂU SƯ ĐỆ!', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#ffd43b',
        backgroundColor: 'rgba(32, 8, 16, 0.82)',
        padding: { x: 10, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(12);
    this.voAnhContainer.add([exitLabel, sealTitle]);
  }

  private buildVoDaiMap(): void {
    this.voDaiContainer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const W = MAP_CONFIGS.vo_dai_ty_thi.width;
    const H = WORLD_CONFIG.HEIGHT;

    const bg = this.add.image(W / 2, H / 2, 'bg_vo_dai').setDepth(0);
    bg.setDisplaySize(W, H);
    this.voDaiContainer.add(bg);

    const arenaRing = this.add
      .ellipse(W / 2, WORLD_CONFIG.GROUND_Y + 6, 460, 44, 0xffd43b, 0.14)
      .setStrokeStyle(2.5, 0xffd43b, 0.72)
      .setDepth(2);
    this.tweens.add({
      targets: arenaRing,
      alpha: 0.45,
      scaleX: 1.04,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const bannerTitle = this.add
      .text(W / 2, 118, '⚔️ VÕ ĐÀI TỶ THÍ — SOLO 1v1 ⚔️', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: 'rgba(84, 14, 18, 0.84)',
        padding: { x: 16, y: 6 },
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(12);

    const subHint = this.add
      .text(W / 2, 152, 'Đánh bại đối thủ để chiến thắng • Xong trận tự động trở về bản đồ cũ!', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd8a8',
        backgroundColor: 'rgba(20, 10, 14, 0.72)',
        padding: { x: 10, y: 3 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.voDaiContainer.add([arenaRing, bannerTitle, subHint]);
  }

  private buildBossMap(): void {
    this.bossContainer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const W = MAP_CONFIGS.cam_dia_ma_thu.width;
    const H = WORLD_CONFIG.HEIGHT;

    const bg = this.add.image(W / 2, H / 2, 'bg_cam_dia_ma_thu').setDepth(0);
    bg.setDisplaySize(W, H);
    this.bossContainer.add(bg);

    // Portal 1 (Left wooden glowing portal painted in BG at xRatio = 0.11 -> 198px): NO default portal sprite!
    const leftX = Math.round(W * 0.11);
    const rightX = Math.round(W * 0.89);
    const portalY = Math.round(H * 0.68);

    const leftLabel = this.add
      .text(leftX, portalY - 96, '🌙 Về Cấm Địa Vạn Yêu (← Đi trái)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#e599f7',
        backgroundColor: 'rgba(24, 12, 42, 0.86)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(10);

    const rightLabel = this.add
      .text(rightX, portalY - 96, '👹 Cổng Ma Giới (Tầng tiếp theo)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e599f7',
        backgroundColor: 'rgba(30, 10, 38, 0.84)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.bossContainer.add([leftLabel, rightLabel]);

    // Subtle glowing portal particles only (depth 10) over the 2 painted portals
    for (let i = 0; i < 8; i++) {
      const pL = this.add
        .image(leftX + Phaser.Math.Between(-32, 32), portalY + Phaser.Math.Between(-45, 45), 'spark_px')
        .setTint(0x66f0ff)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.28, 0.55))
        .setAlpha(0.5)
        .setDepth(10);
      this.bossContainer.add(pL);

      const pR = this.add
        .image(rightX + Phaser.Math.Between(-32, 32), portalY + Phaser.Math.Between(-45, 45), 'spark_px')
        .setTint(i % 2 === 0 ? 0xcc5de8 : 0xff4d6d)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.28, 0.55))
        .setAlpha(0.5)
        .setDepth(10);
    this.bossContainer.add([pR]);
    }
  }

  private buildThienTienDaoMap(): void {
    this.thienTienDaoContainer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const W = THAN_TIEN_DAO_CONFIG.WIDTH;
    const H = WORLD_CONFIG.HEIGHT;

    // 1. User's crisp HD painted Thần Tiên Đảo sky-island background tiled seamlessly across 5200px (4 exact panels, zero gap!)
    const panelCount = 4;
    const panelW = Math.ceil(W / panelCount) + 4;
    for (let i = 0; i < panelCount; i++) {
      const cx = i * (W / panelCount) + (W / panelCount) * 0.5;
      const img = this.add.image(cx, H / 2, 'bg_thien_tien_dao').setDisplaySize(panelW, H);
      if (i % 2 === 1) img.setFlipX(true);
      this.thienTienDaoContainer.add(img);
    }

    // 2. Subtle sunlit floating cloud puffs & sparkles for living atmosphere
    for (let i = 0; i < 36; i++) {
      const fx = Phaser.Math.Between(90, W - 90);
      const fy = Phaser.Math.Between(90, WORLD_CONFIG.GROUND_Y - 20);
      const mote = this.add
        .image(fx, fy, 'spark_px')
        .setTint(i % 2 === 0 ? 0xfff3bf : 0xffdeeb)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.22, 0.48))
        .setAlpha(0.6);
      this.thienTienDaoContainer.add(mote);
      this.fireflies.push({
        obj: mote,
        baseX: fx,
        baseY: fy,
        speed: Phaser.Math.FloatBetween(0.6, 1.3),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // 3. Zone Signs for all 5 Zones
    for (const z of THAN_TIEN_DAO_CONFIG.ZONES) {
      const signX = z.id === 'ben_may' ? 385 : z.startX + 180;
      const sign = this.add
        .text(signX, WORLD_CONFIG.GROUND_Y - 235, `🌸 ${z.name}`, {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: z.id === 'dien_cuu_vi' ? '#ff8787' : '#ffe066',
          backgroundColor: 'rgba(18, 30, 56, 0.84)',
          padding: { x: 10, y: 4 },
          stroke: '#000',
          strokeThickness: 2,
        })
        .setOrigin(0.5);
      this.thienTienDaoContainer.add(sign);
    }

    // 4. Elevated Platforms (Khu B, C, D)
    this.ttdPlatforms = [...THAN_TIEN_DAO_CONFIG.PLATFORMS];
    for (const plat of this.ttdPlatforms) {
      const pImg = this.add.image(plat.x, plat.y + 8, 'platform_tile').setDisplaySize(plat.width, 32);
      this.thienTienDaoContainer.add(pImg);
    }

    // 5. Return Portal to Làng Linh Thú (Khu A — Bến Mây)
    const retPortal = this.add
      .image(THAN_TIEN_DAO_CONFIG.PORTAL_TO_VILLAGE_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
      .setTint(0x74c0fc)
      .setScale(0.95);
    this.portalSprites.push(retPortal);
    const retLabel = this.add
      .text(THAN_TIEN_DAO_CONFIG.PORTAL_TO_VILLAGE_X + 24, WORLD_CONFIG.GROUND_Y - 148, '☁️ Về Làng Linh Thú (← Đi trái)', {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a5d8ff',
        backgroundColor: 'rgba(14, 30, 56, 0.86)',
        padding: { x: 8, y: 4 },
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.thienTienDaoContainer.add([retPortal, retLabel]);

    // 6. 4 Interactive NPCs + Cloud Chest
    const addTtdNpc = (x: number, tex: string, label: string, color: string, target: VillageInteractTarget, h = 112) => {
      const sh = this.add.image(x, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse').setScale(0.85);
      const sp = this.add
        .image(x, WORLD_CONFIG.GROUND_Y + 2, tex)
        .setOrigin(0.5, 0.96)
        .setInteractive({ useHandCursor: true });
      sp.setScale(h / Math.max(1, sp.height));
      sp.on('pointerdown', () => this.hudBridge.onInteractNpc(target));
      const tx = this.add
        .text(x, WORLD_CONFIG.GROUND_Y - h - 14, label, {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color,
          backgroundColor: 'rgba(12, 24, 42, 0.84)',
          padding: { x: 7, y: 3 },
          stroke: '#000',
          strokeThickness: 2,
        })
        .setOrigin(0.5);
      this.thienTienDaoContainer.add([sh, sp, tx]);
    };

    addTtdNpc(THAN_TIEN_DAO_CONFIG.NPCS.TIEN_DONG_X, 'npc_quest', 'Tiên Đồng Bến Mây (Nhiệm Vụ)', '#ffe066', 'quest');
    addTtdNpc(THAN_TIEN_DAO_CONFIG.NPCS.THO_REN_MAY_X, 'npc_shop', 'Thợ Rèn Mây (Trang Bị)', '#74c0fc', 'shop');
    addTtdNpc(THAN_TIEN_DAO_CONFIG.NPCS.CHEST_MAY_X, 'prop_chest', 'Rương Mây (Kho Đồ)', '#a5d8ff', 'chest', 68);
    addTtdNpc(THAN_TIEN_DAO_CONFIG.NPCS.BA_CHU_DAO_VIEN_X, 'npc_shop', 'Bà Chủ Đào Viên (Đổi Đồ)', '#faa2c1', 'shop');
    addTtdNpc(THAN_TIEN_DAO_CONFIG.NPCS.DAO_SI_TRONG_DEN_X, 'npc_master', 'Đạo Sĩ Trông Đền (Điện Cửu Vĩ)', '#ffd43b', 'quest');
  }

  private buildDoanhTraiMaps(): void {
    const stages: Array<{ id: 'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4'; bgKey: string; nextName?: string }> = [
      { id: 'dt_map1', bgKey: 'bg_dt_map1', nextName: 'Ải 2: Doanh Trại Luyện Binh' },
      { id: 'dt_map2', bgKey: 'bg_dt_map2', nextName: 'Ải 3: Mật Đạo Ảnh Sát' },
      { id: 'dt_map3', bgKey: 'bg_dt_map3', nextName: 'Ải 4: Đại Điện Chiến Thần' },
      { id: 'dt_map4', bgKey: 'bg_dt_map4' },
    ];
    const H = WORLD_CONFIG.HEIGHT;

    for (const st of stages) {
      const W = MAP_CONFIGS[st.id].width;
      const container = this.add.container(0, 0).setDepth(0).setVisible(false);
      if (this.textures.exists(st.bgKey)) {
        const bgTex = this.textures.get(st.bgKey).getSourceImage() as HTMLImageElement;
        const aspect = bgTex && bgTex.height > 0 ? bgTex.width / bgTex.height : 16 / 9;
        const tileW = Math.round(H * aspect);
        const count = Math.ceil(W / tileW) + 1;
        for (let i = 0; i < count; i++) {
          const img = this.add.image(i * tileW + tileW / 2, H / 2, st.bgKey);
          img.setDisplaySize(tileW + 2, H);
          if (i % 2 === 1) img.setFlipX(true);
          container.add(img);
        }
      }
      // Left exit portal back to Làng Linh Thú
      const exitPortal = this.add
        .image(VILLAGE_NPCS.DT_PORTAL_EXIT_X, WORLD_CONFIG.GROUND_Y - 62, 'portal_vortex')
        .setTint(0x74c0fc)
        .setScale(0.88);
      this.portalSprites.push(exitPortal);
      const exitLabel = this.add
        .text(VILLAGE_NPCS.DT_PORTAL_EXIT_X + 22, WORLD_CONFIG.GROUND_Y - 144, '🚪 Rời Doanh Trại\n(← Về Làng)', {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          align: 'center',
          color: '#a5d8ff',
          backgroundColor: 'rgba(12, 20, 34, 0.85)',
          padding: { x: 7, y: 3 },
          stroke: '#000',
          strokeThickness: 2,
        })
        .setOrigin(0.5);
      container.add([exitPortal, exitLabel]);

      // Right Gate (Locked in crimson until all mobs + Boss in this stage are defeated!)
      if (st.nextName && st.id !== 'dt_map4') {
        const gatePortal = this.add
          .image(VILLAGE_NPCS.DT_PORTAL_NEXT_X, WORLD_CONFIG.GROUND_Y - 64, 'portal_vortex')
          .setTint(0xff4d4f)
          .setAlpha(0.65)
          .setScale(0.98);
        this.portalSprites.push(gatePortal);
        const gateLabel = this.add
          .text(VILLAGE_NPCS.DT_PORTAL_NEXT_X - 24, WORLD_CONFIG.GROUND_Y - 152, `🔒 CỔNG KHÓA\nDiệt hết lính & Boss để mở`, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            align: 'center',
            color: '#ff8787',
            backgroundColor: 'rgba(42, 10, 14, 0.88)',
            padding: { x: 8, y: 4 },
            stroke: '#000',
            strokeThickness: 2,
          })
          .setOrigin(0.5);
        container.add([gatePortal, gateLabel]);
        this.dtGateVisuals[st.id] = { portal: gatePortal, label: gateLabel };
      }
      this.dtContainers[st.id] = container;
    }
  }

  private buildAtmosphericDepth(): void {
    // Sunbeam god-rays in Rừng Linh Thú
    const rays = this.add.graphics();
    rays.fillStyle(0xfff9db, 0.075);
    for (let rx = 180; rx < 2200; rx += 420) {
      rays.fillTriangle(rx, 0, rx + 110, 0, rx - 80, WORLD_CONFIG.HEIGHT);
      rays.fillTriangle(rx + 110, 0, rx + 140, WORLD_CONFIG.HEIGHT, rx - 80, WORLD_CONFIG.HEIGHT);
    }
    this.forestContainer.add(rays);

    // Falling leaves / sakura petals (world-wide ambient depth)
    for (let i = 0; i < 22; i++) {
      const leaf = this.add
        .image(Phaser.Math.Between(0, 2400), Phaser.Math.Between(0, WORLD_CONFIG.GROUND_Y), 'leaf_petal')
        .setTint(0xa8f07a)
        .setScale(Phaser.Math.FloatBetween(0.55, 1.0))
        .setAlpha(0.75)
        .setDepth(17);
      this.fallingLeaves.push({
        obj: leaf,
        vx: Phaser.Math.FloatBetween(-26, -10),
        vy: Phaser.Math.FloatBetween(18, 36),
        spin: Phaser.Math.FloatBetween(-1.8, 1.8),
      });
    }

    // Foreground parallax grass silhouettes (scrolls 1.15x faster for console 2.5D depth!)
    this.foregroundGrass = this.add.graphics().setDepth(18).setScrollFactor(1.15, 1);
    this.foregroundGrass.fillStyle(0x0b2616, 0.72);
    for (let gx = -40; gx < 2800; gx += 48) {
      const h = 24 + ((gx * 13) % 22);
      this.foregroundGrass.fillTriangle(gx, 600, gx + 14, 600 - h, gx + 28, 600);
      this.foregroundGrass.fillTriangle(gx + 18, 600, gx + 34, 600 - h * 0.85, gx + 48, 600);
    }
  }

  private switchActiveMap(mapId: MapId): void {
    this.currentMap = mapId;
    this.lockedTargetId = null;
    this.manualTargetLock = false;
    this.targetArrow?.setVisible(false);
    this.forestContainer.setVisible(mapId === 'rung_linh_thu');
    this.villageContainer.setVisible(mapId === 'lang_linh_thu');
    this.voAnhContainer.setVisible(mapId === 'vo_anh_ma_coc');
    this.voDaiContainer.setVisible(mapId === 'vo_dai_ty_thi');
    this.vanYeuContainer.setVisible(mapId === 'cam_dia_van_yeu');
    this.bossContainer.setVisible(mapId === 'cam_dia_ma_thu');
    this.thienTienDaoContainer.setVisible(mapId === 'map_thien_tien_dao');
    for (const k of ['dt_map1', 'dt_map2', 'dt_map3', 'dt_map4'] as const) {
      this.dtContainers[k]?.setVisible(mapId === k);
    }
    if (this.foregroundGrass) {
      this.foregroundGrass.setVisible(mapId === 'rung_linh_thu');
    }
    for (let i = 0; i < this.fallingLeaves.length; i++) {
      this.fallingLeaves[i].obj.setTint(
        mapId === 'lang_linh_thu' || mapId === 'map_thien_tien_dao'
          ? i % 2 === 0
            ? 0xffb3c6
            : 0xffdeeb
          : mapId === 'cam_dia_van_yeu'
            ? i % 3 === 0
              ? 0x38d9ff
              : 0xcc5de8
            : mapId === 'cam_dia_ma_thu'
              ? i % 2 === 0
                ? 0xcc5de8
                : 0xff6b2b
              : i % 3 === 0
                ? 0xffe066
                : 0x8ce99a
      );
    }
    soundFX.startBgm(mapId === 'lang_linh_thu' || mapId === 'map_thien_tien_dao' ? 'village' : 'forest');

    this.cameras.main.fadeIn(280, 8, 12, 20);
    const mapTitle = this.add
      .text(this.cameras.main.width / 2, 165, `⛩ ${MAP_CONFIGS[mapId].name} ⛩`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#1a0a00',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(35)
      .setAlpha(0);
    this.tweens.add({
      targets: mapTitle,
      alpha: 1,
      y: 148,
      duration: 320,
      hold: 950,
      yoyo: true,
      onComplete: () => mapTitle.destroy(),
    });

    const mapW = MAP_CONFIGS[mapId].width;
    this.cameras.main.setBounds(0, 0, mapW, WORLD_CONFIG.HEIGHT);

    for (const vis of this.monsterVisuals.values()) {
      const show = vis.mapId === mapId && vis.alive;
      vis.sprite.setVisible(show);
      vis.shadow.setVisible(show);
      vis.nameText.setVisible(show);
      vis.hpBg.setVisible(show);
      vis.hpTrail.setVisible(show);
      vis.hpBar.setVisible(show);
    }

    for (const dVis of this.dummyVisuals.values()) {
      const show = mapId === 'lang_linh_thu';
      dVis.sprite.setVisible(show);
      dVis.shadow.setVisible(show);
      dVis.nameText.setVisible(show);
      dVis.hpBg.setVisible(show);
      dVis.hpBar.setVisible(show);
      dVis.hpText.setVisible(show);
    }

    this.hudBridge.onMapChanged(mapId);
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT, false),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, false),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP, false),
      DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN, false),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false),
      J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J, false),
      K: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K, false),
      U: kb.addKey(Phaser.Input.Keyboard.KeyCodes.U, false),
      I: kb.addKey(Phaser.Input.Keyboard.KeyCodes.I, false),
      O: kb.addKey(Phaser.Input.Keyboard.KeyCodes.O, false),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
      C: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C, false),
      SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false),
      TAB: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB, true),
      M: kb.addKey(Phaser.Input.Keyboard.KeyCodes.M, false),
      T: kb.addKey(Phaser.Input.Keyboard.KeyCodes.T, false),
    };
  }

  private setupNetworkListeners(): void {
    gameSocket.onSnapshot((snapshot) => this.applySnapshot(snapshot));
    gameSocket.onAttacked((event) => this.handleAttackBroadcast(event));
    gameSocket.onDamage((event) => this.handleDamageEvent(event));
    gameSocket.onMonsterDied((data) => this.handleMonsterDied(data));
    gameSocket.onMonsterRespawn((monster) => this.handleMonsterRespawn(monster));
    gameSocket.onLevelUp((data) => this.handleLevelUp(data));
    gameSocket.onSkillUpgraded((data) => this.handleSkillUpgraded(data));
    gameSocket.onClassSwitched((player) => {
      if (player.id === this.selfId) {
        this.selfPlayer = player;
        this.lastPunchClientAt = 0;
        this.lastBlastClientAt = 0;
        this.lastTacticalClientAt = 0;
        this.lastUltimateClientAt = 0;
        this.lastFinisherClientAt = 0;
        this.hudBridge.onSelfStateUpdate(player);
      }
    });
    gameSocket.onMapChanged((player) => {
      if (player.id === this.selfId) {
        this.selfPlayer = player;
        this.localX = player.x;
        this.localY = player.y;
        this.localVx = 0;
        this.localVy = 0;
        this.localFacing = player.facing;
        this.switchActiveMap(player.mapId);
        this.hudBridge.onSelfStateUpdate(player);
      }
    });
  }

  public applyJoinedData(data: JoinedData): void {
    this.selfId = data.selfId;
    this.selfPlayer = data.player;
    this.localX = data.player.x;
    this.localY = data.player.y;
    this.localFacing = data.player.facing;
    this.switchActiveMap(data.player.mapId);
    this.hudBridge.onSelfStateUpdate(data.player);
    this.applySnapshot(data.snapshot);
  }

  private updateQuestMarker(player: PlayerState): void {
    if (!this.questMarkerText) return;
    const states = Object.values(player.quests || {});
    const hasCompleted = states.some((q) => q.status === 'completed');
    const hasAvailable = states.some((q) => q.status === 'available');
    if (hasCompleted) {
      this.questMarkerText.setText('?');
      this.questMarkerText.setColor('#69db7c');
      this.questMarkerText.setVisible(true);
    } else if (hasAvailable) {
      this.questMarkerText.setText('!');
      this.questMarkerText.setColor('#ffd43b');
      this.questMarkerText.setVisible(true);
    } else {
      this.questMarkerText.setVisible(false);
    }
  }

  private applySnapshot(snapshot: WorldSnapshot): void {
    const activePlayerIds = new Set<string>();

    for (const p of snapshot.players) {
      activePlayerIds.add(p.id);
      if (p.id === this.selfId) {
        const wasAlive = this.selfPlayer?.alive ?? true;
        const prevMap = this.selfPlayer?.mapId;
        const prevClass = this.selfPlayer?.classId;
        this.selfPlayer = p;
        if (prevClass && prevClass !== p.classId) {
          this.lastPunchClientAt = 0;
          this.lastBlastClientAt = 0;
          this.lastTacticalClientAt = 0;
          this.lastUltimateClientAt = 0;
          this.lastFinisherClientAt = 0;
        }
        const serverMounted = Boolean(p.isMounted && p.equippedMount);
        if (serverMounted !== this.isMounted) {
          this.isMounted = serverMounted;
          if (serverMounted) {
            this.isFlying = false;
            this.isLocalCharging = false;
            this.mountState = this.onGround ? 'idle' : 'fly';
            this.playerVisuals.get(this.selfId)?.mountRig.spawnCloudBurst(this.localX, this.localY, 5);
          } else {
            this.mountState = 'idle';
          }
        }
        if ((!wasAlive && p.alive) || (prevMap && prevMap !== p.mapId)) {
          this.localX = p.x;
          this.localY = p.y;
          this.localVx = 0;
          this.localVy = 0;
          if (p.mapId !== this.currentMap) {
            this.switchActiveMap(p.mapId);
          }
        }
        this.updateQuestMarker(p);
        this.hudBridge.onSelfStateUpdate(p);
      }

      let vis = this.playerVisuals.get(p.id);
      if (!vis) {
        vis = this.createPlayerVisual(p);
        this.playerVisuals.set(p.id, vis);
      }

      vis.classId = p.classId;
      vis.equippedWeapon = p.equippedWeapon;
      vis.equippedArmor = p.equippedArmor;
      vis.rig.setAppearance(
        p.classId,
        p.equippedWeapon,
        p.equippedArmor,
        p.equippedPants,
        p.equippedHead,
        p.equippedCostume,
        p.enhanceLevels
      );

      vis.mapId = p.mapId;
      vis.latestState = p;
      vis.alive = p.alive;
      vis.isMounted = Boolean(p.isMounted && p.equippedMount);
      vis.mountId = p.equippedMount || null;
      if (p.id !== this.selfId) {
        vis.targetX = p.x;
        vis.targetY = p.y;
        vis.facing = p.facing;
        vis.anim = p.anim;
        vis.mountState = p.mountState || 'idle';
      }

      const sameMap = p.mapId === this.currentMap;
      vis.rig.setVisible(sameMap);
      vis.mountRig.setVisible(sameMap && vis.isMounted && p.alive);
      vis.shadow.setVisible(sameMap);
      vis.nameText.setVisible(sameMap);
      vis.hpBg.setVisible(sameMap);
      vis.hpBar.setVisible(sameMap);

      vis.nameText.setText(`${p.name} (Lv.${p.level})`);
      const hpRatio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
      vis.hpBar.width = 56 * hpRatio;
      vis.rig.root.setAlpha(p.alive ? 1 : 0.4);
    }

    for (const [id, vis] of this.playerVisuals.entries()) {
      if (!activePlayerIds.has(id)) {
        vis.rig.destroy();
        vis.mountRig.destroy();
        vis.shadow.destroy();
        vis.nameText.destroy();
        vis.hpBg.destroy();
        vis.hpBar.destroy();
        vis.hitZone?.destroy();
        vis.shieldSprite?.destroy();
        this.playerVisuals.delete(id);
      }
    }

    // Sync Doanh Trại gate visuals & HUD banner
    if (snapshot.doanhTrai) {
      this.latestDoanhTrai = snapshot.doanhTrai;
      this.hudBridge.onDoanhTraiUpdate?.(snapshot.doanhTrai);
      const nextNames: Record<'dt_map1' | 'dt_map2' | 'dt_map3', string> = {
        dt_map1: 'Ải 2: Doanh Trại Luyện Binh',
        dt_map2: 'Ải 3: Mật Đạo Ảnh Sát',
        dt_map3: 'Ải 4: Đại Điện Chiến Thần',
      };
      for (const sid of ['dt_map1', 'dt_map2', 'dt_map3'] as const) {
        const gv = this.dtGateVisuals[sid];
        if (!gv) continue;
        const unlocked = snapshot.doanhTrai.stageUnlocked[sid];
        const rem = snapshot.doanhTrai.remainingMobs[sid];
        if (unlocked) {
          gv.portal.setTint(0x51cf66).setAlpha(1);
          gv.label
            .setText(`🔓 CỔNG ĐÃ MỞ ▶\nSang ${nextNames[sid]}`)
            .setColor('#69db7c')
            .setBackgroundColor('rgba(10, 42, 24, 0.9)');
        } else {
          gv.portal.setTint(0xff4d4f).setAlpha(0.6);
          gv.label
            .setText(`🔒 CỔNG KHÓA (Còn ${rem} quái)\nDiệt sạch lính & Boss để mở`)
            .setColor('#ff8787')
            .setBackgroundColor('rgba(42, 10, 14, 0.88)');
        }
      }
    }

    // Sync monsters (Rừng Linh Thú, Cấm Địa, Thần Tiên Đảo & Doanh Trại 4 Ải) + detect Boss!
    let activeBoss: { name: string; hp: number; maxHp: number } | null = null;
    let bestBossDist = 1800;
    const activeMobIds = new Set<string>();
    for (const m of snapshot.monsters) {
      activeMobIds.add(m.id);
      let vis = this.monsterVisuals.get(m.id);
      if (!vis) {
        vis = this.createMonsterVisual(m);
        this.monsterVisuals.set(m.id, vis);
      }

      vis.mapId = m.mapId;
      vis.alive = m.alive;
      const prevState = vis.state;
      vis.state = m.state;
      vis.facing = m.facing;
      vis.targetX = m.x;
      vis.targetY = m.y;

      if (m.type === 'dt_boss_anh_sat' && vis.animCtrl && Math.abs(m.x - vis.animCtrl.curX) > 160 && m.mapId === this.currentMap) {
        this.spawnBurstParticles(vis.animCtrl.curX, vis.animCtrl.curY - 85, 0xcc5de8, 14);
        vis.animCtrl.snapTo(m.x, m.y);
        this.spawnBurstParticles(m.x, m.y - 85, 0xcc5de8, 16);
      }

      // Trigger synchronized 3-phase Punch / Blast sequences for Đại Ma Vương + Ma Tôn Vạn Cốt Skills + natural lunge for normal mobs!
      if (m.type === 'dai_ma_vuong' && vis.bossRig) {
        if (m.state === 'attack' && prevState !== 'attack') {
          vis.bossActionKind = 'punch';
          vis.bossActionStartedAt = this.time.now;
          vis.bossStrikeShakeDone = false;
        } else if (m.state === 'blast' && prevState !== 'blast') {
          vis.bossActionKind = 'blast';
          vis.bossActionStartedAt = this.time.now;
          vis.bossStrikeShakeDone = false;
        }
      } else if (m.type === 'ma_ton_van_cot' && m.mapId === this.currentMap && m.alive) {
        if (m.state === 'spin' && prevState !== 'spin') {
          // Attack 3 — Vạn Cốt Ma Trảm (360° giant purple scythe vortex!)
          this.cameras.main.shake(220, 0.01);
          const ring = this.add
            .image(m.x, m.y - 115, 'vfx_van_cot_spin')
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.35)
            .setDepth(50);
          this.tweens.add({
            targets: ring,
            scale: 1.85,
            angle: 420,
            alpha: 0,
            duration: 720,
            ease: 'Cubic.easeOut',
            onComplete: () => ring.destroy(),
          });
          this.spawnBurstParticles(m.x, m.y - 110, 0xcc5de8, 22);
        } else if (m.state === 'ma_vuc' && prevState !== 'ma_vuc') {
          // Skill Đặc Biệt — MA VỰC (Ground warning runes 850ms -> 3 towering purple demon pillars!)
          const cx = m.skillTargetX || this.localX;
          const pillarXs = [cx - 140, cx, cx + 140];
          const warnTxt = this.add
            .text(m.x, m.y - 345, '⚠ MA TÔN THI TRIỂN: MA VỰC! ⚠', {
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: '15px',
              fontStyle: 'bold',
              color: '#ff8787',
              backgroundColor: 'rgba(34, 8, 48, 0.88)',
              padding: { x: 10, y: 4 },
              stroke: '#000',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(62);
          this.tweens.add({
            targets: warnTxt,
            y: warnTxt.y - 22,
            alpha: 0,
            delay: 650,
            duration: 350,
            onComplete: () => warnTxt.destroy(),
          });

          for (const px of pillarXs) {
            const rune = this.add
              .image(px, WORLD_CONFIG.GROUND_Y - 2, 'vfx_ma_vuc_rune')
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(0.5)
              .setAlpha(0.85)
              .setDepth(18);
            this.tweens.add({
              targets: rune,
              scale: 1.15,
              alpha: { from: 0.45, to: 1 },
              yoyo: true,
              repeat: 2,
              duration: 260,
              onComplete: () => rune.destroy(),
            });
          }

          this.time.delayedCall(840, () => {
            if (this.currentMap !== 'cam_dia_van_yeu') return;
            this.cameras.main.shake(260, 0.012);
            for (const px of pillarXs) {
              const pillar = this.add
                .image(px, WORLD_CONFIG.GROUND_Y + 6, 'vfx_ma_vuc_pillar')
                .setOrigin(0.5, 1)
                .setBlendMode(Phaser.BlendModes.SCREEN)
                .setScale(0.35, 0.15)
                .setDepth(50);
              this.tweens.add({
                targets: pillar,
                scaleX: 1.25,
                scaleY: 1.22,
                duration: 180,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                  this.tweens.add({
                    targets: pillar,
                    alpha: 0,
                    scaleX: 0.4,
                    duration: 420,
                    onComplete: () => pillar.destroy(),
                  });
                },
              });
              this.spawnBurstParticles(px, WORLD_CONFIG.GROUND_Y - 60, 0xda77f2, 14);
            }
          });
        } else if (m.state === 'attack' && prevState !== 'attack') {
          vis.animCtrl?.triggerAttack(m.facing);
        }
      } else if ((m.state === 'blossom_burst' || m.state === 'fox_clone') && prevState !== m.state && m.mapId === this.currentMap && m.alive) {
        // Telegraphed Blossom Burst / Fox Clone Ground Zones (850ms warning -> blooming sakura pillars!)
        const cx = m.skillTargetX || this.localX;
        const xs = m.type === 'cuu_vi_ho_tien' ? [cx - 140, cx, cx + 140] : [cx];
        if (m.type === 'cuu_vi_ho_tien') {
          const warnTxt = this.add
            .text(m.x, m.y - 315, m.state === 'fox_clone' ? '🦊 CỬU VĨ PHÂN THÂN CUỒNG NỘ!' : '🌸 CỬU VĨ KHAI TRẬN HOA ĐÀO!', {
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: '14px',
              fontStyle: 'bold',
              color: '#ffdeeb',
              backgroundColor: 'rgba(134, 24, 72, 0.9)',
              padding: { x: 10, y: 4 },
              stroke: '#000',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(62);
          this.tweens.add({ targets: warnTxt, y: warnTxt.y - 20, alpha: 0, delay: 650, duration: 320, onComplete: () => warnTxt.destroy() });
        }
        for (const px of xs) {
          const rune = this.add
            .image(px, WORLD_CONFIG.GROUND_Y - 2, 'vfx_blossom_rune')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.55)
            .setDepth(18);
          this.tweens.add({ targets: rune, scale: 1.18, alpha: { from: 0.45, to: 1 }, yoyo: true, repeat: 2, duration: 260, onComplete: () => rune.destroy() });
        }
        this.time.delayedCall(820, () => {
          if (this.currentMap !== 'map_thien_tien_dao') return;
          this.cameras.main.shake(180, 0.008);
          for (const px of xs) {
            const burst = this.add
              .image(px, WORLD_CONFIG.GROUND_Y + 6, 'vfx_blossom_burst')
              .setOrigin(0.5, 1)
              .setBlendMode(Phaser.BlendModes.SCREEN)
              .setScale(0.35, 0.2)
              .setDepth(50);
            this.tweens.add({
              targets: burst,
              scaleX: 1.2,
              scaleY: 1.15,
              duration: 180,
              ease: 'Cubic.easeOut',
              onComplete: () => {
                this.tweens.add({ targets: burst, alpha: 0, duration: 380, onComplete: () => burst.destroy() });
              },
            });
            this.spawnBurstParticles(px, WORLD_CONFIG.GROUND_Y - 56, 0xf783ac, 14);
          }
        });
      } else if (m.state === 'tail_sweep' && prevState !== 'tail_sweep' && m.mapId === this.currentMap && m.alive) {
        this.cameras.main.shake(180, 0.009);
        const ring = this.add
          .image(m.x, m.y - 105, 'vfx_van_cot_spin')
          .setTint(0xff8787)
          .setBlendMode(Phaser.BlendModes.SCREEN)
          .setScale(0.4)
          .setDepth(50);
        this.tweens.add({ targets: ring, scale: 1.75, angle: 360, alpha: 0, duration: 600, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
      } else if (m.state === 'heal' && prevState !== 'heal' && m.mapId === this.currentMap && m.alive) {
        this.spawnBurstParticles(m.x, m.y - 30, 0x69db7c, 16);
        if (this.textures.exists('vfx_heal_aura_hd')) {
          const healRing = this.add
            .image(m.x, m.y - 24, 'vfx_heal_aura_hd')
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.35)
            .setDepth(52);
          this.tweens.add({
            targets: healRing,
            y: healRing.y - 36,
            scale: 0.95,
            alpha: 0,
            duration: 620,
            ease: 'Cubic.easeOut',
            onComplete: () => healRing.destroy(),
          });
        }
      } else if (
        (m.state === 'windup' || m.state === 'dash_rush' || m.state === 'jump_slam' || m.state === 'teleport_strike' || m.state === 'guard') &&
        prevState !== m.state &&
        m.mapId === this.currentMap &&
        m.alive
      ) {
        const calloutMap: Record<string, { text: string; color: string; bg: string }> = {
          windup: { text: '⚠ BOSS ĐANG GỒNG LAO HÚC!', color: '#ffe066', bg: 'rgba(130, 30, 10, 0.92)' },
          dash_rush: { text: '💨 LAO HÚC TỐC ĐỘ CAO!', color: '#ff8787', bg: 'rgba(150, 20, 20, 0.92)' },
          jump_slam: { text: '💥 THIÊN ĐỊA CHẤN ĐỘNG!', color: '#ffd43b', bg: 'rgba(120, 40, 10, 0.92)' },
          teleport_strike: { text: '🥷 THUẤN BỘ ÁM SÁT!', color: '#e599f7', bg: 'rgba(75, 16, 110, 0.92)' },
          guard: { text: '🛡️ KIM CANG HỘ THỂ!', color: '#fff3bf', bg: 'rgba(110, 82, 12, 0.92)' },
        };
        const info = calloutMap[m.state];
        if (info) {
          const banner = this.add
            .text(m.x, m.y - 230, info.text, {
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: '13px',
              fontStyle: 'bold',
              color: info.color,
              backgroundColor: info.bg,
              padding: { x: 9, y: 3 },
              stroke: '#000',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(64);
          this.tweens.add({ targets: banner, y: banner.y - 24, alpha: 0, delay: 480, duration: 320, onComplete: () => banner.destroy() });
        }
        if (m.state === 'teleport_strike') {
          this.spawnBurstParticles(vis.sprite.x, vis.sprite.y - 90, 0xcc5de8, 18);
        } else if (m.state === 'jump_slam') {
          this.time.delayedCall(460, () => {
            if (this.currentMap !== m.mapId) return;
            this.cameras.main.shake(220, 0.01);
            this.spawnBurstParticles(m.skillTargetX || m.x, WORLD_CONFIG.GROUND_Y - 24, 0xff922b, 22);
          });
        } else if (m.state === 'dash_rush') {
          this.cameras.main.shake(140, 0.006);
        }
      } else if (
        (m.state === 'attack' || m.state === 'skill' || m.state === 'blast') &&
        prevState !== m.state &&
        m.mapId === this.currentMap &&
        m.alive
      ) {
        vis.animCtrl?.triggerAttack(m.facing);
      }

      const show = m.mapId === this.currentMap && m.alive;
      vis.sprite.setVisible(show);
      vis.shadow.setVisible(show);
      vis.nameText.setVisible(show);
      vis.hpBg.setVisible(show);
      vis.hpTrail.setVisible(show);
      vis.hpBar.setVisible(show);

      if (show) {
        const isBigBoss =
          m.type === 'dai_ma_vuong' ||
          m.type === 'hac_sat_ma_ton' ||
          m.type === 'hac_long_ma_de' ||
          m.type === 'ma_ton_van_cot' ||
          m.type === 'cuu_vi_ho_tien';
        vis.sprite.setFlipX(m.facing === -1);
        const hpRatio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
        const newW = (isBigBoss ? 120 : 56) * hpRatio;
        vis.hpTargetW = newW;
        vis.hpBar.width = newW;
        if (vis.hpTrail.width < newW) vis.hpTrail.width = newW;

        if (m.type === 'hac_long_ma_de') {
          activeBoss = {
            name: `🔥 HẮC LONG MA ĐẾ – WORLD BOSS GIÁNG LÂM (Phase ${m.bossPhase || 1}/3)`,
            hp: m.hp,
            maxHp: m.maxHp,
          };
        } else if (m.type === 'hac_sat_ma_ton') {
          activeBoss = {
            name: `⚔️ HẮC SÁT MA TÔN – Vô Ảnh Ma Cốc (Phase ${m.bossPhase || 1}/3)`,
            hp: m.hp,
            maxHp: m.maxHp,
          };
        } else if (m.type === 'dai_ma_vuong') {
          activeBoss = { name: 'ĐẠI MA VƯƠNG – Cấm Địa Ma Thú (WORLD BOSS)', hp: m.hp, maxHp: m.maxHp };
        } else if (m.type === 'ma_ton_van_cot') {
          activeBoss = {
            name: `MA TÔN VẠN CỐT – Cấm Địa Vạn Yêu (Giai đoạn ${m.bossPhase || 1}/3)`,
            hp: m.hp,
            maxHp: m.maxHp,
          };
        } else if (m.type === 'cuu_vi_ho_tien' && this.localX >= THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X - 240) {
          activeBoss = {
            name: `CỬU VĨ HỒ TIÊN – Điện Cửu Vĩ (Phase ${m.bossPhase || 1}/3)`,
            hp: m.hp,
            maxHp: m.maxHp,
          };
        } else if (
          m.type === 'dt_boss_thiet_khoi' ||
          m.type === 'dt_boss_thanh_phong' ||
          m.type === 'dt_boss_anh_sat' ||
          m.type === 'dt_boss_chien_than'
        ) {
          activeBoss = {
            name: m.type === 'dt_boss_chien_than' ? `${m.name} (Phase ${m.bossPhase || 1}/3)` : m.name,
            hp: m.hp,
            maxHp: m.maxHp,
          };
        } else if (m.type === 'ma_thu' && !activeBoss) {
          const d = Math.abs(m.x - this.localX);
          if (d < Math.min(520, bestBossDist)) {
            bestBossDist = d;
            activeBoss = { name: 'Ma Thú – Ma Vương Rừng Sâu', hp: m.hp, maxHp: m.maxHp };
          }
        }
      }
    }
    // Clean up removed Doanh Trại monsters after a run ends
    for (const [mid, vis] of this.monsterVisuals.entries()) {
      if (!activeMobIds.has(mid)) {
        vis.sprite.destroy();
        vis.shadow.destroy();
        vis.nameText.destroy();
        vis.hpBg.destroy();
        vis.hpTrail.destroy();
        vis.hpBar.destroy();
        this.monsterVisuals.delete(mid);
      }
    }
    this.hudBridge.onBossUpdate(activeBoss);

    // Sync training dummies (only visible in Làng Linh Thú)
    for (const d of snapshot.dummies || []) {
      let dVis = this.dummyVisuals.get(d.id);
      if (!dVis) {
        dVis = this.createDummyVisual(d);
        this.dummyVisuals.set(d.id, dVis);
      }
      const show = this.currentMap === 'lang_linh_thu';
      dVis.sprite.setVisible(show);
      dVis.shadow.setVisible(show);
      dVis.nameText.setVisible(show);
      dVis.hpBg.setVisible(show);
      dVis.hpBar.setVisible(show);
      dVis.hpText.setVisible(show);
      if (show) {
        const ratio = Math.max(0, Math.min(1, d.hp / Math.max(1, d.maxHp)));
        dVis.hpBar.width = 54 * ratio;
        dVis.hpText.setText(`${d.hp}/${d.maxHp}`);
      }
    }

    // Sync exact class skill projectiles (Lv.1..Lv.5 from user's VFX sheet!)
    const activeProjIds = new Set<string>();
    const blastScales = [0.78, 0.92, 1.08, 1.24, 1.56];
    for (const pr of snapshot.projectiles) {
      activeProjIds.add(pr.id);
      let entry = this.projectileSprites.get(pr.id);
      const lv = Math.max(1, Math.min(5, pr.skillLevel || 1));
      const isMax = lv >= 5;
      if (!entry) {
        if (pr.isBossProjectile) {
          const styleTex =
            pr.projStyle === 'wind_orb'
              ? this.textures.exists('vfx_wind_orb_hd') ? 'vfx_wind_orb_hd' : 'vfx_wind_orb'
              : pr.projStyle === 'moon_orb'
                ? this.textures.exists('vfx_moon_orb_hd') ? 'vfx_moon_orb_hd' : 'vfx_moon_orb'
                : pr.projStyle === 'petal_fan'
                  ? 'vfx_petal_fan'
                  : pr.projStyle === 'fox_fire'
                    ? this.textures.exists('vfx_fox_fire_hd') ? 'vfx_fox_fire_hd' : 'vfx_fox_fire'
                    : pr.projStyle === 'van_yeu_purple'
                      ? 'vfx_vanyeu_orb'
                      : pr.projStyle === 'lang_claw'
                        ? 'vfx_vanyeu_claw'
                        : pr.projStyle === 'nham_wave'
                          ? 'vfx_vanyeu_wave'
                          : pr.projStyle === 'huyet_slash'
                            ? 'vfx_huyet_slash'
                            : this.textures.exists('vfx_boss_demon_beam')
                              ? 'vfx_boss_demon_beam'
                              : 'vfx_boss_blast_orb';
          const targetBossScale =
            pr.projStyle === 'van_yeu_purple'
              ? 1.15
              : pr.projStyle === 'nham_wave'
                ? 1.05
                : pr.projStyle === 'lang_claw' || pr.projStyle === 'huyet_slash'
                  ? 0.92
                  : 1.08;
          const sprite = this.add
            .sprite(pr.x, pr.y, styleTex)
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.55)
            .setDepth(50);
          this.tweens.add({
            targets: sprite,
            scale: targetBossScale,
            duration: 130,
            ease: 'Back.easeOut',
          });
          entry = { sprite, classId: pr.classId, mapId: pr.mapId, skillLevel: pr.skillLevel || 5 };
          this.projectileSprites.set(pr.id, entry);
        } else {
        // Thiết Quyền Lv.5 flies as a massive rock-meteor (lv4) and erupts into boulder explosion (lv5) on impact!
        const flyLv = pr.classId === 'thiet_quyen' && isMax ? 4 : lv;
        const customKey = `skillfx_${pr.classId}_blast_lv${flyLv}`;
        const texKey = this.textures.exists(customKey) ? customKey : `proj_${pr.classId}`;
        const targetScale = blastScales[lv - 1] * (pr.classId === 'hoa_linh' ? 1.08 : 1.0);
        const sprite = this.add
          .sprite(pr.x, pr.y - 14, texKey)
          .setOrigin(0.55, 0.5)
          .setBlendMode(Phaser.BlendModes.SCREEN)
          .setAlpha(isMax ? 0.98 : 0.94)
          .setScale(targetScale * 0.45)
          .setDepth(50);
        this.tweens.add({
          targets: sprite,
          scale: targetScale,
          duration: 110,
          ease: 'Back.easeOut',
        });
        entry = { sprite, classId: pr.classId, mapId: pr.mapId, skillLevel: lv };
        this.projectileSprites.set(pr.id, entry);
        }
      }
      const show = pr.mapId === this.currentMap;
      entry.sprite.setVisible(show);
      entry.sprite.setPosition(pr.x, pr.y - 14);
      // Smoothly align projectile along its 2D trajectory
      if (Math.abs(pr.vy || 0) > 4) {
        entry.sprite.setFlipX(false);
        entry.sprite.setRotation(Math.atan2(pr.vy || 0, pr.vx));
      } else {
        entry.sprite.setRotation(0);
        entry.sprite.setFlipX(pr.facing === -1);
      }

      if (show) {
        const trailChance = isMax ? 1.0 : 0.45 + lv * 0.1;
        if (Math.random() < trailChance) {
          const count = isMax ? 2 : 1;
          const c0 = pr.classId === 'phong_anh' ? 0x66f0ff : pr.classId === 'hoa_linh' ? 0xda77f2 : 0xffe066;
          const c1 = pr.classId === 'phong_anh' ? 0x228be6 : pr.classId === 'hoa_linh' ? 0xff922b : 0xff6b2b;
          for (let k = 0; k < count; k++) {
            const spark = this.add
              .image(
                pr.x - pr.facing * Phaser.Math.Between(24, isMax ? 88 : 44),
                pr.y - 14 + Phaser.Math.Between(isMax ? -38 : -16, isMax ? 38 : 16),
                'spark_px'
              )
              .setTint(k === 0 ? c0 : c1)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(Phaser.Math.FloatBetween(isMax ? 0.55 : 0.3, isMax ? 1.1 : 0.65))
              .setDepth(16);
            this.tweens.add({
              targets: spark,
              y: spark.y - Phaser.Math.Between(8, 24),
              alpha: 0,
              scale: 0.06,
              duration: isMax ? 320 : 220,
              onComplete: () => spark.destroy(),
            });
          }
        }
      }
    }

    for (const [id, entry] of this.projectileSprites.entries()) {
      if (!activeProjIds.has(id)) {
        if (entry.mapId === this.currentMap) {
          const lv = Math.max(1, Math.min(5, entry.skillLevel || 1));
          const isMax = lv >= 5;
          if (isMax) {
            soundFX.playMegaExplosion();
            this.cameras.main.shake(210, 0.012);
            this.triggerCameraZoomPulse(1.05, 290);
            if (entry.classId !== 'phong_anh') {
              this.spawnGroundCrater(entry.sprite.x);
            }
          }

          // Exact class-matching impact burst from user's VFX sheet!
          const impactKey =
            entry.classId === 'thiet_quyen'
              ? isMax
                ? 'skillfx_thiet_quyen_blast_lv5'
                : `skillfx_thiet_quyen_punch_lv${lv}`
              : entry.classId === 'phong_anh'
                ? `skillfx_phong_anh_punch_lv${lv}`
                : `skillfx_hoa_linh_punch_lv${lv}`;

          if (this.textures.exists(impactKey)) {
            const boomY = entry.classId === 'thiet_quyen' ? WORLD_CONFIG.GROUND_Y + 4 : entry.sprite.y;
            const boom = this.add
              .image(entry.sprite.x, boomY, impactKey)
              .setOrigin(0.5, entry.classId === 'thiet_quyen' ? 0.92 : 0.5)
              .setBlendMode(Phaser.BlendModes.SCREEN)
              .setAlpha(isMax ? 0.84 : 0.76)
              .setScale(isMax ? 0.6 : 0.42)
              .setDepth(21);
            this.tweens.add({
              targets: boom,
              scale: isMax ? 1.55 : 0.72 + lv * 0.14,
              angle: entry.classId === 'phong_anh' ? 85 : 0,
              alpha: 0,
              duration: isMax ? 430 : 280,
              ease: 'Cubic.easeOut',
              onComplete: () => boom.destroy(),
            });
          }

          if (entry.classId === 'phong_anh') {
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0x38d9ff, isMax ? 24 : 10);
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0x63e6be, isMax ? 16 : 6);
          } else if (entry.classId === 'hoa_linh') {
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0xda77f2, isMax ? 24 : 10);
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0xffd43b, isMax ? 20 : 8);
          } else {
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0xffd43b, isMax ? 24 : 10);
            this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, 0xff6b2b, isMax ? 18 : 8);
          }
        }
        entry.sprite.destroy();
        this.projectileSprites.delete(id);
      }
    }

    this.hudBridge.onMinimapUpdate(snapshot, this.selfId, this.currentMap);
  }

  private createPlayerVisual(p: PlayerState): PlayerVisual {
    const shadow = this.add.image(p.x, p.y - 2, 'shadow_ellipse').setScale(0.78).setAlpha(0.48).setDepth(20);
    const rig = new CharacterRig(this, p.x, p.y, p.classId);
    const mountRig = new MountRig(this, p.x, p.y, p.equippedMount || 'mount_hac_tien');
    rig.setAppearance(
      p.classId,
      p.equippedWeapon,
      p.equippedArmor,
      p.equippedPants,
      p.equippedHead,
      p.equippedCostume,
      p.enhanceLevels
    );

    const isSelf = p.id === this.selfId;
    const nameText = this.add
      .text(p.x, p.y - 110, `${p.name} (Lv.${p.level})`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: isSelf ? '#fff3bf' : '#d0ebff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(60);

    const hpBg = this.add.rectangle(p.x, p.y - 94, 58, 7, 0x111111, 0.85).setDepth(60);
    const hpBar = this.add
      .rectangle(p.x - 28, p.y - 94, 56, 5, isSelf ? 0x40c057 : 0x339af0, 1)
      .setOrigin(0, 0.5)
      .setDepth(61);

    let hitZone: Phaser.GameObjects.Zone | undefined;
    const vis: PlayerVisual = {
      rig,
      mountRig,
      shadow,
      nameText,
      hpBg,
      hpBar,
      hitZone,
      latestState: p,
      curX: p.x,
      curY: p.y,
      targetX: p.x,
      targetY: p.y,
      mapId: p.mapId,
      classId: p.classId,
      equippedWeapon: p.equippedWeapon,
      equippedArmor: p.equippedArmor,
      isMounted: Boolean(p.isMounted && p.equippedMount),
      mountId: p.equippedMount || null,
      mountState: p.mountState || 'idle',
      facing: p.facing,
      anim: p.anim,
      attackUntil: 0,
      alive: p.alive,
    };

    if (!isSelf) {
      const openMenu = (pointer: Phaser.Input.Pointer) => {
        const rect = this.game.canvas.getBoundingClientRect();
        const scaleX = rect.width / Math.max(1, this.scale.width);
        const scaleY = rect.height / Math.max(1, this.scale.height);
        this.hudBridge.onPlayerClick?.(vis.latestState, rect.left + pointer.x * scaleX, rect.top + pointer.y * scaleY);
      };
      hitZone = this.add.zone(p.x, p.y - 52, 84, 124).setDepth(65).setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', openMenu);
      nameText.setDepth(66).setInteractive({ useHandCursor: true }).on('pointerdown', openMenu);
      vis.hitZone = hitZone;
    }

    return vis;
  }

  private createMonsterVisual(m: MonsterState): MonsterVisual {
    const isDaiMaVuong = m.type === 'dai_ma_vuong';
    const isHacSat = m.type === 'hac_sat_ma_ton';
    const isHacLong = m.type === 'hac_long_ma_de';
    const isMaTon = m.type === 'ma_ton_van_cot';
    const isCuuVi = m.type === 'cuu_vi_ho_tien';
    const isBigBoss = isDaiMaVuong || isHacSat || isHacLong || isMaTon || isCuuVi;
    // Exact 3.0x Player displayed height (~104px * 3 = 312px) for Raid Bosses!
    const isDtBoss =
      m.type === 'dt_boss_thiet_khoi' ||
      m.type === 'dt_boss_thanh_phong' ||
      m.type === 'dt_boss_anh_sat' ||
      m.type === 'dt_boss_chien_than';
    const targetHeight = isHacLong
      ? 318
      : isDaiMaVuong
        ? 312
        : isHacSat
          ? 290
        : isMaTon
        ? 305
        : isCuuVi
          ? 275
          : m.type === 'dt_boss_chien_than'
            ? 258
            : isDtBoss
              ? 205
              : m.type === 'dt_phan_than'
                ? 168
                : m.type === 'dt_ve_binh'
                  ? 156
                  : m.type.startsWith('dt_')
                    ? 122
                    : m.type === 'cu_ma_nham_giap'
                      ? 196
                      : m.type === 'tien_nu_hoa_dao'
                        ? 136
                        : m.type === 'gau_truc_dao_tac'
                          ? 116
                          : m.type === 'lang_ma_u_anh'
                            ? 122
                            : m.type === 'ho_ly_tieu' || m.type === 'tho_ngoc'
                              ? 86
                              : m.type === 'tinh_linh_may'
                                ? 84
                                : m.type === 'huyet_anh_yeu'
                                  ? 82
                                  : m.type === 'ma_thu'
                                    ? 128
                                    : m.type === 'soi_rung'
                                      ? 76
                                      : 54;
    const baseShadowScale = isBigBoss
      ? 2.25
      : m.type === 'cu_ma_nham_giap'
        ? 1.55
        : m.type === 'lang_ma_u_anh'
          ? 1.25
          : m.type === 'gau_truc_dao_tac' || m.type === 'ma_thu'
            ? 1.05
            : m.type === 'soi_rung'
              ? 0.9
              : 0.7;
    const shadow = this.add
      .image(m.x, WORLD_CONFIG.GROUND_Y - 4, 'shadow_ellipse')
      .setScale(baseShadowScale, isBigBoss ? 1.5 : baseShadowScale)
      .setAlpha(0.48)
      .setDepth(20);

    const wixelLivingMap: Partial<Record<MonsterState['type'], string>> = {
      ho_ly_tieu: 'wixel_sheet_ho_ly_tieu',
      gau_truc_dao_tac: 'wixel_sheet_gau_truc_dao_tac',
      tho_ngoc: 'wixel_sheet_tho_ngoc',
      cuu_vi_ho_tien: 'wixel_sheet_cuu_vi_ho_tien',
      dt_linh_giap: 'sheet_dt_linh_giap',
      dt_cung_thu: 'sheet_dt_cung_thu',
      dt_boss_thiet_khoi: 'sheet10_dt_boss_thiet_khoi',
      dt_kiem_si: 'sheet_dt_kiem_si',
      dt_phap_su: 'sheet_dt_phap_su',
      dt_boss_thanh_phong: 'sheet10_dt_boss_thanh_phong',
      dt_thich_khach: 'sheet_dt_thich_khach',
      dt_boss_anh_sat: 'sheet10_dt_boss_anh_sat',
      dt_phan_than: 'sheet_dt_boss_anh_sat',
      dt_ve_binh: 'sheet_dt_ve_binh',
      dt_boss_chien_than: 'sheet10_dt_boss_chien_than',
      hac_sat_ma_ton: 'sheet8_hac_sat_ma_ton',
      hac_long_ma_de: 'sheet24_hac_long_ma_de',
    };
    const wixelKey = wixelLivingMap[m.type];
    const useWixelLiving = Boolean(wixelKey && this.textures.exists(wixelKey));

    const rawKey = isDaiMaVuong
      ? 'boss_dai_ma_vuong_sheet'
      : isMaTon
        ? 'boss_ma_ton_van_cot'
        : isCuuVi
          ? 'boss_cuu_vi_ho_tien'
          : m.type === 'huyet_anh_yeu'
            ? 'mob_huyet_anh_yeu_0'
            : `mob_${m.type}`;
    const animKey = isDaiMaVuong
      ? rawKey
      : m.type === 'huyet_anh_yeu'
        ? 'anim_mob_huyet_anh_yeu'
        : `anim_${rawKey}`;
    const useAnim = !isDaiMaVuong && !useWixelLiving && this.textures.exists(animKey);
    const initKey = useWixelLiving ? wixelKey! : useAnim ? animKey : rawKey;

    const sprite = this.add
      .sprite(m.x, m.y, initKey, 0)
      .setOrigin(0.5, isDaiMaVuong ? 0.978 : m.type === 'huyet_anh_yeu' ? 0.55 : useWixelLiving ? 0.97 : useAnim ? 0.92 : 0.95)
      .setDepth(isBigBoss ? 30 : 28)
      .setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => {
      this.lockedTargetId = m.id;
      this.manualTargetLock = true;
    });
    const padComp = useWixelLiving ? 1.18 : useAnim && m.type !== 'huyet_anh_yeu' ? 1.24 : 1.0;
    const baseScale = (targetHeight * padComp) / Math.max(1, isDaiMaVuong ? 360 : sprite.height);
    sprite.setScale(baseScale);
    if (m.type === 'dt_phan_than') {
      sprite.setTint(0xcc5de8).setAlpha(0.76);
    }

    const labelY = isBigBoss ? (isCuuVi ? 295 : 324) : m.type === 'huyet_anh_yeu' ? 62 : targetHeight + 24;
    const barY = isBigBoss ? (isCuuVi ? 277 : 306) : m.type === 'huyet_anh_yeu' ? 46 : targetHeight + 8;
    const barW = isBigBoss ? 120 : 56;

    const nameText = this.add
      .text(
        m.x,
        m.y - labelY,
        isDaiMaVuong
          ? '👹 ĐẠI MA VƯƠNG (BOSS)'
          : isHacSat
            ? '⚔️ HẮC SÁT MA TÔN (BOSS ĐỆ TỬ)'
            : isMaTon
            ? '💀 MA TÔN VẠN CỐT (BOSS)'
            : isCuuVi
              ? '🦊 CỬU VĨ HỒ TIÊN (BOSS)'
              : m.name,
        {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: isBigBoss ? '15px' : '12.5px',
          fontStyle: 'bold',
          color: isDaiMaVuong
            ? '#ff8787'
            : isCuuVi
              ? '#ffdeeb'
              : isMaTon
                ? '#e599f7'
                : m.type === 'tien_nu_hoa_dao' || m.type === 'huyet_anh_yeu'
                  ? '#faa2c1'
                  : m.type === 'tinh_linh_may'
                    ? '#a5d8ff'
                    : m.type === 'cu_ma_nham_giap' || m.type === 'lang_ma_u_anh' || m.type === 'ma_thu'
                      ? '#d0bfff'
                      : m.type === 'soi_rung' || m.type === 'ho_ly_tieu'
                        ? '#ffd8a8'
                        : '#b2f2bb',
          stroke: '#000000',
          strokeThickness: isBigBoss ? 4 : 3,
        }
      )
      .setOrigin(0.5)
      .setDepth(60);

    const hpBg = this.add.rectangle(m.x, m.y - barY, barW + 2, isBigBoss ? 9 : 7, 0x111111, 0.85).setDepth(60);
    const hpTrail = this.add
      .rectangle(m.x - barW / 2, m.y - barY, barW, isBigBoss ? 7 : 5, 0xffe066, 0.92)
      .setOrigin(0, 0.5)
      .setDepth(60.5);
    const hpBar = this.add
      .rectangle(m.x - barW / 2, m.y - barY, barW, isBigBoss ? 7 : 5, isMaTon ? 0xae3ec9 : isDaiMaVuong ? 0xd6336c : 0xfa5252, 1)
      .setOrigin(0, 0.5)
      .setDepth(61);

    return {
      sprite,
      shadow,
      nameText,
      hpBg,
      hpTrail,
      hpBar,
      hpTargetW: barW,
      targetX: m.x,
      targetY: m.y,
      mapId: m.mapId,
      type: m.type,
      state: m.state,
      facing: m.facing,
      alive: m.alive,
      baseScale,
      baseShadowScale,
      phaseOffset: Math.random() * Math.PI * 2,
      bossRig: isDaiMaVuong ? new BossAnimationRig(baseScale) : undefined,
      animCtrl: !isDaiMaVuong
        ? new MonsterAnimController(m.type, m.x, m.y, baseScale, baseShadowScale, useWixelLiving && !isDtBoss && !isHacSat, isDtBoss, isHacSat)
        : undefined,
      bossActionKind: 'none',
      bossActionStartedAt: 0,
      bossStrikeShakeDone: false,
      lastAuraAt: 0,
      lastStepDustAt: 0,
    };
  }

  private createDummyVisual(d: DummyState): DummyVisual {
    const shadow = this.add.image(d.x, d.y - 2, 'shadow_ellipse').setScale(0.62).setDepth(6);
    const sprite = this.add
      .sprite(d.x, d.y, 'prop_dummy')
      .setOrigin(0.5, 0.95)
      .setDepth(8)
      .setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => {
      this.lockedTargetId = d.id;
      this.manualTargetLock = true;
    });
    sprite.setScale(94 / Math.max(1, sprite.height));

    const nameText = this.add
      .text(d.x, d.y - 118, d.name, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(11);

    const hpBg = this.add.rectangle(d.x, d.y - 102, 56, 7, 0x111111, 0.85).setDepth(11);
    const hpBar = this.add.rectangle(d.x - 27, d.y - 102, 54, 5, 0x51cf66, 1).setOrigin(0, 0.5).setDepth(12);
    const hpText = this.add
      .text(d.x, d.y - 90, `${d.hp}/${d.maxHp}`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#d8f5a2',
        stroke: '#000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(12);

    return { sprite, shadow, nameText, hpBg, hpBar, hpText, x: d.x, y: d.y };
  }

  private playSpecialSkillVfx(event: AttackBroadcast): void {
    const cx = event.x;
    const cy = event.y;
    const tx = typeof event.targetX === 'number' ? event.targetX : cx + event.facing * 160;
    const skillDef = CLASS_DEFINITIONS[event.classId].skills[event.skill];

    // Floating dramatic skill name callout above caster
    const titleBanner = this.add
      .text(cx, cy - 135, `✨ ${skillDef.name.toUpperCase()}!`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: event.skill === 'ultimate' ? '15px' : '13px',
        fontStyle: 'bold',
        color: skillDef.color,
        backgroundColor: 'rgba(10, 14, 24, 0.86)',
        padding: { x: 10, y: 3 },
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(65);
    this.tweens.add({ targets: titleBanner, y: titleBanner.y - 26, alpha: 0, delay: 560, duration: 360, onComplete: () => titleBanner.destroy() });

    if (event.classId === 'thiet_quyen' && event.skill === 'tactical') {
      // [U] KIM CANG HỘ THỂ — Rich golden Vajra Shield burst (+20% deeper gold on daylight maps)
      soundFX.playLevelUp();
      this.cameras.main.shake(90, 0.004);
      if (this.textures.exists('vfx_tq_shield')) {
        const burst = this.add
          .image(cx, cy - 52, 'vfx_tq_shield')
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setTint(0xffe082)
          .setScale(0.2)
          .setAlpha(0.92)
          .setDepth(54);
        this.tweens.add({ targets: burst, scale: 0.62, angle: 55, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => burst.destroy() });
      }
      this.spawnBurstParticles(cx, cy - 52, 0xffc107, 16);
    } else if (event.classId === 'thiet_quyen' && event.skill === 'ultimate') {
      // [I] ĐỊA LIỆT SƯ TỬ HỐNG — Crisp instant Golden Spectral Lion Roar (+20% deeper amber-gold!)
      soundFX.playMegaExplosion();
      this.cameras.main.shake(220, 0.01);
      this.spawnGroundCrater(tx);
      if (this.textures.exists('vfx_tq_lion')) {
        const lion = this.add
          .image(tx, WORLD_CONFIG.GROUND_Y + 10, 'vfx_tq_lion')
          .setOrigin(0.5, 0.92)
          .setFlipX(event.facing === -1)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setTint(0xffdc73)
          .setScale(0.32)
          .setAlpha(0.94)
          .setDepth(56);
        this.tweens.add({
          targets: lion,
          scale: 0.94,
          y: WORLD_CONFIG.GROUND_Y - 12,
          duration: 210,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: lion,
              scale: 1.08,
              y: lion.y - 20,
              alpha: 0,
              delay: 300,
              duration: 380,
              ease: 'Cubic.easeOut',
              onComplete: () => lion.destroy(),
            });
          },
        });
      }
      this.spawnBurstParticles(tx, WORLD_CONFIG.GROUND_Y - 60, 0xffb300, 18);
    } else if (event.classId === 'phong_anh' && event.skill === 'tactical') {
      // [U] THUẤN BỘ ẢO ẢNH — Instant blink + rich cyan afterimages + crescent slash + 3s Stun!
      soundFX.playDash();
      if (event.playerId === this.selfId) {
        this.localX = event.x;
        this.localFacing = event.facing;
      }
      const startX = typeof event.fromX === 'number' ? event.fromX : cx - event.facing * 200;
      const vis = this.playerVisuals.get(event.playerId);
      const texKey = vis ? vis.rig.getSpriteTextureKey() : 'char_phong_anh';
      for (let i = 0; i < 3; i++) {
        const gx = Phaser.Math.Linear(startX, cx, i / 3);
        const ghost = this.add
          .image(gx, cy, texKey)
          .setOrigin(0.5, 0.97)
          .setScale(0.26 * (cx >= startX ? 1 : -1), 0.26)
          .setTint(0x38d9ff)
          .setAlpha(0.64 - i * 0.1)
          .setDepth(48);
        this.tweens.add({ targets: ghost, alpha: 0, duration: 300 + i * 50, onComplete: () => ghost.destroy() });
      }
      if (this.textures.exists('vfx_pa_crescent')) {
        const slash = this.add
          .image(tx, cy - 54, 'vfx_pa_crescent')
          .setFlipX(event.facing === -1)
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setTint(0x66ecff)
          .setScale(0.3)
          .setAlpha(0.94)
          .setDepth(56);
        this.tweens.add({
          targets: slash,
          scale: 0.74,
          x: tx + event.facing * 34,
          angle: event.facing * 20,
          duration: 150,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            this.tweens.add({ targets: slash, scale: 0.86, alpha: 0, duration: 220, onComplete: () => slash.destroy() });
          },
        });
      }
      // Show 3s Stun callout + orbiting stars on struck monsters within slash radius
      for (const mVis of this.monsterVisuals.values()) {
        if (!mVis.alive || mVis.mapId !== event.mapId) continue;
        if (Math.abs(mVis.sprite.x - tx) <= 135) {
          const stunLbl = this.add
            .text(mVis.sprite.x, mVis.sprite.y - 115, '⚡ CHOÁNG 3s!', {
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: '13px',
              fontStyle: 'bold',
              color: '#66f0ff',
              stroke: '#001a2c',
              strokeThickness: 4,
            })
            .setOrigin(0.5)
            .setDepth(64);
          this.tweens.add({ targets: stunLbl, y: stunLbl.y - 26, alpha: 0, delay: 900, duration: 400, onComplete: () => stunLbl.destroy() });
          if (this.textures.exists('vfx_stun_stars_hd')) {
            const stars = this.add
              .image(mVis.sprite.x, mVis.sprite.y - 95, 'vfx_stun_stars_hd')
              .setScale(0.34)
              .setDepth(59);
            this.tweens.add({
              targets: stars,
              angle: 360,
              repeat: 3,
              duration: 750,
              onUpdate: () => {
                if (mVis.alive && mVis.sprite.active) {
                  stars.setPosition(mVis.sprite.x, mVis.sprite.y - 95);
                } else {
                  stars.setVisible(false);
                }
              },
              onComplete: () => stars.destroy(),
            });
          }
        }
      }
      this.cameras.main.shake(110, 0.006);
      this.spawnBurstParticles(tx, cy - 52, 0x38d9ff, 16);
    } else if (event.classId === 'phong_anh' && event.skill === 'ultimate') {
      // [I] VẠN KIẾM QUY TÔNG — Instant Sky Ring + 12 vivid cyan Spirit Swords (+20% deeper!)
      soundFX.playMegaExplosion();
      if (this.textures.exists('vfx_pa_ring')) {
        const ring = this.add
          .image(tx, 148, 'vfx_pa_ring')
          .setBlendMode(Phaser.BlendModes.NORMAL)
          .setTint(0x5ce1ff)
          .setScale(0.24, 0.09)
          .setAlpha(0.9)
          .setDepth(52);
        this.tweens.add({
          targets: ring,
          scaleX: 0.8,
          scaleY: 0.27,
          duration: 160,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: ring,
              angle: 160,
              duration: 1550,
              onComplete: () => {
                this.tweens.add({ targets: ring, alpha: 0, scaleX: 0.2, duration: 220, onComplete: () => ring.destroy() });
              },
            });
          },
        });
      }
      if (this.textures.exists('vfx_pa_sword')) {
        for (let k = 0; k < 12; k++) {
          this.time.delayedCall(k * 125, () => {
            if (this.currentMap !== event.mapId) return;
            const landX = tx + Phaser.Math.Between(-210, 210);
            const sword = this.add
              .image(landX - 70, 136 + Phaser.Math.Between(-20, 20), 'vfx_pa_sword')
              .setBlendMode(Phaser.BlendModes.NORMAL)
              .setTint(0x66ecff)
              .setScale(0.34)
              .setAngle(-18)
              .setAlpha(0.95)
              .setDepth(55);
            this.tweens.add({
              targets: sword,
              x: landX,
              y: WORLD_CONFIG.GROUND_Y - 34,
              duration: 175,
              ease: 'Quad.easeIn',
              onComplete: () => {
                this.spawnBurstParticles(landX, WORLD_CONFIG.GROUND_Y - 12, 0x38d9ff, 6);
                this.tweens.add({ targets: sword, alpha: 0, scaleY: 0.16, duration: 180, onComplete: () => sword.destroy() });
              },
            });
          });
        }
      }
    } else if (event.classId === 'hoa_linh' && event.skill === 'tactical') {
      // [U] HỎA LIÊN BỘC PHÁT — Rich blooming Fire Lotus
      soundFX.playMegaPunch();
      this.cameras.main.shake(140, 0.008);
      if (this.textures.exists('vfx_hl_lotus')) {
        const lotus = this.add
          .image(cx, cy - 42, 'vfx_hl_lotus')
          .setBlendMode(Phaser.BlendModes.SCREEN)
          .setScale(0.22)
          .setAlpha(0.88)
          .setDepth(55);
        this.tweens.add({
          targets: lotus,
          scale: 0.9,
          angle: 40,
          duration: 210,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            this.tweens.add({ targets: lotus, scale: 1.1, angle: 80, alpha: 0, duration: 360, onComplete: () => lotus.destroy() });
          },
        });
      }
      this.spawnBurstParticles(cx, cy - 40, 0xff6b2b, 16);
    } else if (event.classId === 'hoa_linh' && event.skill === 'ultimate') {
      // [I] PHẦN THIÊN HỎA VŨ — Instant Sky Vortex + 5 vivid Flaming Meteors (0ms start!)
      soundFX.playMegaExplosion();
      if (this.textures.exists('vfx_pa_ring')) {
        const skyVortex = this.add
          .image(tx - 90, 120, 'vfx_pa_ring')
          .setTint(0xff6b2b)
          .setBlendMode(Phaser.BlendModes.SCREEN)
          .setScale(0.24, 0.09)
          .setAlpha(0.82)
          .setDepth(52);
        this.tweens.add({
          targets: skyVortex,
          scaleX: 0.88,
          scaleY: 0.28,
          angle: 200,
          duration: 1550,
          onComplete: () => {
            this.tweens.add({ targets: skyVortex, alpha: 0, duration: 240, onComplete: () => skyVortex.destroy() });
          },
        });
      }
      const offsets = [-150, -75, 0, 75, 150];
      offsets.forEach((ox, idx) => {
        this.time.delayedCall(idx * 250, () => {
          if (this.currentMap !== event.mapId || !this.textures.exists('vfx_hl_meteor')) return;
          const landX = tx + ox;
          const meteor = this.add
            .image(landX - 175, 102, 'vfx_hl_meteor')
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.44)
            .setAlpha(0.94)
            .setDepth(56);
          this.tweens.add({
            targets: meteor,
            x: landX,
            y: WORLD_CONFIG.GROUND_Y - 24,
            scale: 0.64,
            duration: 210,
            ease: 'Quad.easeIn',
            onComplete: () => {
              soundFX.playMegaExplosion();
              this.cameras.main.shake(110, 0.007);
              this.spawnGroundCrater(landX);
              this.spawnBurstParticles(landX, WORLD_CONFIG.GROUND_Y - 24, 0xff6b2b, 12);
              if (this.textures.exists('vfx_hl_lotus')) {
                const boom = this.add
                  .image(landX, WORLD_CONFIG.GROUND_Y - 30, 'vfx_hl_lotus')
                  .setBlendMode(Phaser.BlendModes.SCREEN)
                  .setScale(0.24)
                  .setAlpha(0.86)
                  .setDepth(55);
                this.tweens.add({ targets: boom, scale: 0.7, alpha: 0, duration: 300, onComplete: () => boom.destroy() });
              }
              meteor.destroy();
            },
          });
        });
      });
    }
  }

  private playFinisherSkillVfx(event: AttackBroadcast): void {
    const cx = event.x;
    const cy = event.y;
    const tx = typeof event.targetX === 'number' ? event.targetX : cx + event.facing * 260;
    const skillDef = CLASS_DEFINITIONS[event.classId].skills.finisher;
    const chargeMs = skillDef.chargeMs || 1500;
    const cam = this.cameras.main;

    if (event.playerId === this.selfId && (event.classId === 'phong_anh' || event.classId === 'thiet_quyen')) {
      this.localFacing = event.facing;
    }

    // ==================== PHASE 1: CAST / MUZZLE (4-FRAME ANIM) ====================
    if (event.finisherPhase === 'cast') {
      soundFX.playFinisherCharge();

      // Dramatic NRO eclipse-dark vignette while charging
      const vignette = this.add
        .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0x030510, 0)
        .setScrollFactor(0)
        .setDepth(45);
      this.tweens.add({
        targets: vignette,
        alpha: event.classId === 'hoa_linh' ? 0.64 : 0.45,
        duration: 240,
        hold: Math.max(200, chargeMs - 260),
        yoyo: true,
        onComplete: () => vignette.destroy(),
      });

      const bonusSuffix =
        event.classId === 'thiet_quyen' && (event.allyBonusPct || 0) > 0
          ? ` (+${event.allyBonusPct}% ĐỒNG ĐỘI)`
          : '';
      const banner = this.add
        .text(cx, cy - 175, `⚡ TỤ LỰC TOÀN MAP: ${skillDef.name.toUpperCase()}${bonusSuffix}!`, {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
          color: skillDef.color,
          backgroundColor: 'rgba(12, 10, 22, 0.92)',
          padding: { x: 14, y: 5 },
          stroke: '#000',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(68);
      this.tweens.add({
        targets: banner,
        y: banner.y - 26,
        alpha: 0,
        delay: Math.max(300, chargeMs - 200),
        duration: 320,
        onComplete: () => banner.destroy(),
      });

      if (event.classId === 'thiet_quyen') {
        // 2.5x Gigantic 4-frame Spirit Bomb Cast animation overhead!
        const castOrb = this.add
          .sprite(cx, cy - 210, 'tq_fin_cast', 0)
          .setScale(0.45)
          .setDepth(56);
        castOrb.play('anim_tq_fin_cast');
        this.tweens.add({
          targets: castOrb,
          scale: 2.1,
          y: cy - 255,
          duration: chargeMs - 60,
          ease: 'Cubic.easeOut',
          onComplete: () => castOrb.destroy(),
        });

        // Converging golden Yuan Qi energy streams from allies & ground into overhead orb!
        for (const [pid, pVis] of this.playerVisuals.entries()) {
          if (pid === event.playerId || pVis.mapId !== event.mapId || !pVis.alive) continue;
          for (let s = 0; s < 4; s++) {
            this.time.delayedCall(s * 320, () => {
              if (this.currentMap !== event.mapId) return;
              const orb = this.add
                .image(pVis.curX, pVis.curY - 56, 'spark_px')
                .setTint(0xffe066)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(1.4)
                .setDepth(57);
              this.tweens.add({
                targets: orb,
                x: cx,
                y: cy - 195,
                scale: 0.3,
                alpha: 0.2,
                duration: 420,
                ease: 'Quad.easeIn',
                onComplete: () => orb.destroy(),
              });
            });
          }
        }
        // Ambient ground energy rising into the Spirit Bomb
        for (let k = 0; k < 10; k++) {
          this.time.delayedCall(k * 140, () => {
            if (this.currentMap !== event.mapId) return;
            const spark = this.add
              .image(cx + Phaser.Math.Between(-170, 170), WORLD_CONFIG.GROUND_Y - 6, 'spark_px')
              .setTint(k % 2 === 0 ? 0xffe066 : 0xffa94d)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(1.1)
              .setDepth(55);
            this.tweens.add({
              targets: spark,
              x: cx,
              y: cy - 195,
              scale: 0.2,
              alpha: 0,
              duration: 460,
              ease: 'Cubic.easeIn',
              onComplete: () => spark.destroy(),
            });
          });
        }
      } else if (event.classId === 'phong_anh') {
        // 2x Bigger 4-frame Cast animation compressed at hero's fingertips
        const muzzleX = cx + event.facing * 46;
        const muzzleY = cy - 56;
        const castFlare = this.add
          .sprite(muzzleX, muzzleY, 'pa_fin_cast', 0)
          .setScale(0.45)
          .setDepth(57);
        castFlare.play('anim_pa_fin_cast');
        this.tweens.add({
          targets: castFlare,
          scale: 1.65,
          duration: chargeMs - 50,
          ease: 'Cubic.easeOut',
          onComplete: () => castFlare.destroy(),
        });
      } else if (event.classId === 'hoa_linh') {
        // 2x Bigger 4-frame Cast phoenix flame vortex swirling inward around caster
        const castVortex = this.add
          .sprite(cx, cy - 64, 'hl_fin_cast', 0)
          .setScale(0.55)
          .setDepth(56);
        castVortex.play('anim_hl_fin_cast');
        this.tweens.add({
          targets: castVortex,
          scale: 2.05,
          angle: 200,
          duration: chargeMs - 50,
          ease: 'Cubic.easeIn',
          onComplete: () => castVortex.destroy(),
        });
        this.cameras.main.shake(chargeMs - 100, 0.006);
      }
      return;
    }

    // ==================== PHASE 2 & 3: TRAVEL (4f LOOP) -> IMPACT (6f) ====================
    soundFX.playFinisherRelease();
    this.cameras.main.shake(380, 0.016);
    if (event.playerId === this.selfId) {
      this.triggerCameraZoomPulse(1.06, 360);
    }

    if (event.executeBonus) {
      const execTxt = this.add
        .text(tx, WORLD_CONFIG.GROUND_Y - 210, '☠️ TRẢM BOSS! ĐÒN KẾT LIỄU! ☠️', {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#ffe066',
          backgroundColor: 'rgba(135, 12, 12, 0.92)',
          padding: { x: 14, y: 5 },
          stroke: '#000',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(72);
      this.tweens.add({
        targets: execTxt,
        y: execTxt.y - 46,
        alpha: 0,
        delay: 750,
        duration: 500,
        onComplete: () => execTxt.destroy(),
      });
    }

    if (event.classId === 'thiet_quyen') {
      // TRAVEL (4-frame loop): 2.5x Colossal Homing Spirit Bomb flying straight into the live enemy/Boss!
      const ty = typeof event.targetY === 'number' ? event.targetY : WORLD_CONFIG.GROUND_Y;
      const bomb = this.add
        .sprite(cx, cy - 255, 'tq_fin_travel', 0)
        .setScale(1.85)
        .setDepth(58);
      bomb.play('anim_tq_fin_travel');
      const travelMs = Math.max(280, Math.min(520, Math.round(Math.abs(tx - cx) * 0.55 + 240)));
      this.tweens.add({
        targets: bomb,
        x: tx,
        y: ty - 85,
        scale: 2.35,
        duration: travelMs,
        ease: 'Quad.easeIn',
        onComplete: () => {
          bomb.destroy();
          // IMPACT (6-frame FULL-MAP Golden Bagua Explosion + screen-wide flash!)
          this.cameras.main.shake(480, 0.022);
          const mapFlash = this.add
            .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0xffe066, 0.48)
            .setScrollFactor(0)
            .setDepth(70);
          this.tweens.add({ targets: mapFlash, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => mapFlash.destroy() });

          this.spawnGroundCrater(tx);
          this.spawnGroundCrater(tx - 110);
          this.spawnGroundCrater(tx + 110);
          const impact = this.add
            .sprite(tx, ty - 95, 'tq_fin_impact', 0)
            .setScale(2.8)
            .setDepth(60);
          impact.play('anim_tq_fin_impact');
          impact.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => impact.destroy());
          this.spawnBurstParticles(tx, ty - 90, 0xffe066, 38);
          this.spawnBurstParticles(tx, ty - 90, 0xff922b, 26);
        },
      });
    } else if (event.classId === 'phong_anh') {
      // TRAVEL (4-frame looping 2.5x Giant 3-Helix Piercing Cyan Laser Beam across 100% of the map!)
      const startX = cx + event.facing * 40;
      const beamY = cy - 58;
      const mapW = MAP_CONFIGS[event.mapId].width;
      const beamScaleX = Math.max(2.6, (mapW / 620) * 1.05);
      const beam = this.add
        .sprite(startX, beamY, 'pa_fin_travel', 0)
        .setOrigin(0, 0.5)
        .setScale(event.facing * beamScaleX, 0.35)
        .setDepth(59);
      beam.play('anim_pa_fin_travel');
      this.tweens.add({
        targets: beam,
        scaleY: 2.15,
        duration: 100,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: beam,
            scaleY: 0.1,
            alpha: 0,
            delay: 540,
            duration: 240,
            ease: 'Cubic.easeIn',
            onComplete: () => beam.destroy(),
          });
        },
      });

      // IMPACT (6-frame giant piercing exit shockwaves on every struck enemy along the full-map beam!)
      let hitAnyVisual = false;
      for (const mVis of this.monsterVisuals.values()) {
        if (!mVis.alive || mVis.mapId !== event.mapId) continue;
        const inBeam = event.facing === 1 ? mVis.sprite.x >= cx - 60 : mVis.sprite.x <= cx + 60;
        if (inBeam) {
          hitAnyVisual = true;
          const imp = this.add
            .sprite(mVis.sprite.x + event.facing * 45, beamY, 'pa_fin_impact', 0)
            .setFlipX(event.facing === -1)
            .setScale(1.95)
            .setDepth(61);
          imp.play('anim_pa_fin_impact');
          imp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => imp.destroy());
          this.spawnBurstParticles(mVis.sprite.x + event.facing * 36, beamY, 0x38d9ff, 22);
        }
      }
      if (!hitAnyVisual) {
        const impX = cx + event.facing * 520;
        const imp = this.add
          .sprite(impX, beamY, 'pa_fin_impact', 0)
          .setFlipX(event.facing === -1)
          .setScale(1.95)
          .setDepth(61);
        imp.play('anim_pa_fin_impact');
        imp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => imp.destroy());
      }
    } else if (event.classId === 'hoa_linh') {
      // TRAVEL (4-frame 2.5x FULL-MAP Cataclysmic Phoenix Flame Sphere) -> IMPACT (6-frame Screen-Filling Magma Nova)
      const flash = this.add
        .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0xfff3bf, 0.78)
        .setScrollFactor(0)
        .setDepth(70);
      this.tweens.add({ targets: flash, alpha: 0, duration: 540, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });

      const dome = this.add
        .sprite(cx, cy - 72, 'hl_fin_travel', 0)
        .setScale(0.5)
        .setDepth(58);
      dome.play('anim_hl_fin_travel');
      this.tweens.add({
        targets: dome,
        scale: 3.4,
        duration: 380,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          dome.destroy();
          this.cameras.main.shake(460, 0.024);
          this.spawnGroundCrater(cx);
          this.spawnGroundCrater(cx - 160);
          this.spawnGroundCrater(cx + 160);
          const impact = this.add
            .sprite(cx, cy - 76, 'hl_fin_impact', 0)
            .setScale(3.3)
            .setDepth(60);
          impact.play('anim_hl_fin_impact');
          impact.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => impact.destroy());
          this.spawnBurstParticles(cx, cy - 80, 0xff5722, 42);
          this.spawnBurstParticles(cx, cy - 80, 0xffe066, 32);
        },
      });
    }
  }

  private handleAttackBroadcast(event: AttackBroadcast): void {
    if (event.mapId !== this.currentMap) return;
    const vis = this.playerVisuals.get(event.playerId);
    const animKind: 'punch' | 'blast' = event.skill === 'punch' ? 'punch' : 'blast';
    if (vis) {
      vis.facing = event.facing;
      vis.anim = animKind;
      vis.attackUntil = this.time.now + (event.skill === 'punch' ? 250 : 380);
      vis.rig.triggerAttack(animKind, this.time.now, event.comboStep || 1);
    }

    if (event.skill === 'tactical' || event.skill === 'ultimate') {
      this.playSpecialSkillVfx(event);
      return;
    }
    if (event.skill === 'finisher') {
      this.playFinisherSkillVfx(event);
      return;
    }

    const skillDef = CLASS_DEFINITIONS[event.classId].skills[event.skill];
    const skillLv = Math.max(1, Math.min(5, event.skillLevel || 1));
    const isMax = skillLv >= 5;
    const colorNum = parseInt(skillDef.color.replace('#', ''), 16);

    if (event.skill === 'punch') {
      const isComboFinisher = event.comboStep === 3;
      const customKey = `skillfx_${event.classId}_punch_lv${skillLv}`;
      const texKey = this.textures.exists(customKey) ? customKey : `vfx_punch_${event.classId}`;
      const punchScales = [0.76, 0.9, 1.08, 1.26, 1.62];
      const targetScale = punchScales[skillLv - 1] * (isComboFinisher && !isMax ? 1.2 : 1.0);

      if (isMax) {
        soundFX.playMegaPunch();
        if (event.playerId === this.selfId) {
          this.triggerCameraZoomPulse(1.045, 240);
        }
        this.cameras.main.shake(175, 0.01);
        if (event.classId === 'thiet_quyen') {
          this.spawnGroundCrater(event.x + event.facing * 95);
        }
      } else if (isComboFinisher && event.playerId === this.selfId) {
        this.cameras.main.shake(100, 0.006);
      }

      const isGround = event.classId === 'thiet_quyen';
      const spawnX = event.x + event.facing * (isMax ? 92 : 52 + skillLv * 6);
      const spawnY = isGround ? event.y + 4 : event.y - 48;

      const fx = this.add
        .image(spawnX, spawnY, texKey)
        .setOrigin(0.5, isGround ? 0.92 : 0.5)
        .setFlipX(event.facing === -1)
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setScale(targetScale * 0.38)
        .setAlpha(isMax ? 0.96 : 0.92)
        .setDepth(50);

      this.tweens.add({
        targets: fx,
        x: spawnX + event.facing * (isMax ? 46 : 26),
        scale: targetScale,
        angle: event.classId === 'phong_anh' ? event.facing * (isMax ? 24 : 12) : 0,
        duration: isMax ? 160 : 115,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: fx,
            x: fx.x + event.facing * (isMax ? 22 : 12),
            scale: targetScale * 1.12,
            alpha: 0,
            duration: isMax ? 240 : 155,
            ease: 'Cubic.easeOut',
            onComplete: () => fx.destroy(),
          });
        },
      });

      // Class-colored sparks burst
      if (event.classId === 'phong_anh') {
        this.spawnBurstParticles(spawnX, event.y - 48, 0x38d9ff, isMax ? 20 : 8);
        if (isMax) this.spawnBurstParticles(spawnX + event.facing * 24, event.y - 48, 0x63e6be, 14);
      } else if (event.classId === 'hoa_linh') {
        this.spawnBurstParticles(spawnX, event.y - 48, 0xda77f2, isMax ? 20 : 8);
        this.spawnBurstParticles(spawnX + event.facing * 18, event.y - 48, 0xffd43b, isMax ? 16 : 6);
      } else {
        this.spawnBurstParticles(spawnX, event.y - 42, 0xffe066, isMax ? 20 : 8);
        if (isMax) this.spawnBurstParticles(spawnX + event.facing * 20, event.y - 42, 0xff6b2b, 14);
      }
    } else {
      if (isMax) {
        if (event.playerId === this.selfId) {
          this.localX = Math.max(40, Math.min(MAP_CONFIGS[this.currentMap].width - 40, this.localX - event.facing * 12));
        }
        this.cameras.main.shake(140, 0.008);
        const launchTint = event.classId === 'phong_anh' ? 0x38d9ff : event.classId === 'hoa_linh' ? 0xda77f2 : 0xffe066;
        const ring = this.add
          .image(event.x + event.facing * 38, event.y - 48, 'spark_px')
          .setTint(launchTint)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(1.8)
          .setDepth(18);
        this.tweens.add({
          targets: ring,
          scale: 4.6,
          alpha: 0,
          duration: 240,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
        this.spawnBurstParticles(event.x + event.facing * 42, event.y - 48, launchTint, 16);
      } else {
        const ring = this.add
          .image(event.x + event.facing * 32, event.y - 44, 'spark_px')
          .setTint(colorNum)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(1.6)
          .setDepth(16);
        this.tweens.add({
          targets: ring,
          scale: 3.2,
          alpha: 0,
          duration: 220,
          onComplete: () => ring.destroy(),
        });
        this.spawnBurstParticles(event.x + event.facing * 30, event.y - 44, colorNum, 10);
      }
    }
  }

  private handleDamageEvent(event: DamageEvent): void {
    if (event.mapId !== this.currentMap) return;

    if (event.targetType === 'monster') {
      const mVis = this.monsterVisuals.get(event.targetId);
      if (mVis && mVis.alive) {
        mVis.sprite.setTintFill(0xffffff);
        this.time.delayedCall(90, () => mVis.sprite.clearTint());
        // Smooth spring hit recoil + NRO hit-flinch frame + Wixel HD Hit/Crit & Stun Stars VFX!
        const hitDir: 1 | -1 = mVis.sprite.x >= this.localX ? 1 : -1;
        mVis.recoilX = hitDir * (mVis.type === 'dai_ma_vuong' ? 8 : 16);
        const isBigBoss =
          mVis.type === 'dai_ma_vuong' || mVis.type === 'ma_ton_van_cot' || mVis.type === 'cuu_vi_ho_tien';
        mVis.animCtrl?.triggerHit(hitDir, isBigBoss);

        const impactKey = event.isCrit || (event.skillLevel || 1) >= 5 ? 'vfx_crit_burst_hd' : 'vfx_hit_spark_hd';
        if (this.textures.exists(impactKey)) {
          const hitFx = this.add
            .image(event.x, event.y + 14, impactKey)
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.28)
            .setAngle(Phaser.Math.Between(-25, 25))
            .setDepth(56);
          this.tweens.add({
            targets: hitFx,
            scale: event.isCrit || (event.skillLevel || 1) >= 5 ? 0.92 : 0.62,
            alpha: 0,
            duration: 240,
            ease: 'Cubic.easeOut',
            onComplete: () => hitFx.destroy(),
          });
        }

        // Orbiting golden hit-stun stars above normal monsters when stunned!
        if (!isBigBoss && this.textures.exists('vfx_stun_stars_hd')) {
          const stun = this.add
            .image(mVis.sprite.x, event.y - 26, 'vfx_stun_stars_hd')
            .setScale(0.28)
            .setAlpha(0.95)
            .setDepth(58);
          this.tweens.add({
            targets: stun,
            y: stun.y - 12,
            angle: 28,
            alpha: 0,
            duration: 360,
            ease: 'Sine.easeOut',
            onComplete: () => stun.destroy(),
          });
        }
        this.spawnBurstParticles(event.x, event.y + 10, event.skill === 'blast' ? 0xff922b : 0xff4d4f, 10);
      }
      if (event.attackerId === this.selfId) {
        soundFX.playHit();
        if (this.selfPlayer?.classId === 'thiet_quyen') {
          this.cameras.main.shake(90, 0.004);
        }
      }
    } else if (event.targetType === 'dummy') {
      const dVis = this.dummyVisuals.get(event.targetId);
      if (dVis) {
        dVis.sprite.setTintFill(0xffffff);
        this.time.delayedCall(90, () => dVis.sprite.clearTint());
        this.tweens.add({
          targets: dVis.sprite,
          angle: { from: -12, to: 12 },
          duration: 60,
          yoyo: true,
          repeat: 2,
          onComplete: () => dVis.sprite.setAngle(0),
        });
        this.spawnBurstParticles(dVis.x, dVis.y - 46, event.skill === 'blast' ? 0xffa94d : 0xff6b6b, 10);
      }
      if (event.attackerId === this.selfId) soundFX.playHit();
    } else if (event.targetType === 'player') {
      const pVis = this.playerVisuals.get(event.targetId);
      if (pVis) {
        pVis.rig.flashHurt();
        // Wixel HD crimson diagonal hurt slash & shockwave right on the hit player!
        const hitY = event.y + 8;
        if (this.textures.exists('vfx_player_hurt_hd')) {
          const hurtFx = this.add
            .image(event.x, hitY, 'vfx_player_hurt_hd')
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setScale(0.32)
            .setAngle(Phaser.Math.Between(-18, 18))
            .setDepth(57);
          this.tweens.add({
            targets: hurtFx,
            scale: 0.78,
            alpha: 0,
            duration: 260,
            ease: 'Cubic.easeOut',
            onComplete: () => hurtFx.destroy(),
          });
        }
        this.spawnBurstParticles(event.x, hitY, 0xff6b6b, 10);
      }

      if (event.targetId === this.selfId) {
        soundFX.playHit();
        this.cameras.main.shake(115, 0.0065);
        // Subtle physical knockback nudge away from attacker
        const attacker = this.monsterVisuals.get(event.attackerId);
        const pushDir = attacker ? (this.localX >= attacker.sprite.x ? 1 : -1) : -this.localFacing;
        const mapW = MAP_CONFIGS[this.currentMap].width;
        this.localX = Math.max(40, Math.min(mapW - 40, this.localX + pushDir * 14));

        // Brief crimson screen-edge damage vignette flash
        const cam = this.cameras.main;
        const flash = this.add
          .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0xff2a55, 0.22)
          .setScrollFactor(0)
          .setDepth(90);
        this.tweens.add({
          targets: flash,
          alpha: 0,
          duration: 220,
          ease: 'Cubic.easeOut',
          onComplete: () => flash.destroy(),
        });
      }
    }

    if (event.attackerId === this.selfId && event.targetType !== 'player') {
      this.hudBridge.onComboHit();
      if (event.skill === 'punch' && (event.skillLevel || 1) >= 5) {
        // Crisp 34ms impact hitstop ONLY when Lv.5 punch connects on a real target!
        this.hitstopUntil = Math.max(this.hitstopUntil, this.time.now + 34);
      }
    }

    const isMaxHit = ((event.skillLevel || 1) >= 5 || event.isCrit) && event.targetType !== 'player';
    const labelStr = (event.skillLevel || 1) >= 5 ? `-${event.amount}!` : event.isCrit ? `BẠO -${event.amount}!` : `-${event.amount}`;
    const dmgText = this.add
      .text(event.x + Phaser.Math.Between(-14, 14), event.y - (isMaxHit ? 36 : 24), labelStr, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: isMaxHit ? '30px' : event.skill === 'blast' ? '22px' : '18px',
        fontStyle: 'bold',
        color:
          event.targetType === 'player'
            ? '#ff6b6b'
            : isMaxHit
              ? '#ffe066'
              : event.skill === 'blast'
                ? '#ffd43b'
                : '#ff4d4f',
        stroke: isMaxHit ? '#b31b00' : '#1a0a00',
        strokeThickness: isMaxHit ? 6 : 4,
      })
      .setOrigin(0.5)
      .setDepth(62);

    this.tweens.add({
      targets: dmgText,
      y: dmgText.y - 44,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => dmgText.destroy(),
    });
  }

  private handleMonsterDied(data: {
    monsterId: string;
    x: number;
    y: number;
    killerName: string;
    exp: number;
    gold: number;
  }): void {
    if (this.currentMap === 'lang_linh_thu') return;
    this.spawnBurstParticles(data.x, data.y - 34, this.currentMap === 'cam_dia_van_yeu' ? 0xcc5de8 : 0xffd43b, 20);
    const mVis = this.monsterVisuals.get(data.monsterId);
    if (mVis) {
      const flyDir = data.x >= this.localX ? 1 : -1;
      const ghostFrame = mVis.animCtrl
        ? mVis.animCtrl.boss10Sheet
          ? 9
          : mVis.animCtrl.exactSheet
            ? 3
            : mVis.type !== 'huyet_anh_yeu'
              ? 9
              : 0
        : 0;
      const ghost = this.add
        .sprite(data.x, data.y, mVis.sprite.texture.key, ghostFrame)
        .setOrigin(0.5, 0.85)
        .setFlipX(mVis.sprite.flipX)
        .setScale(mVis.baseScale)
        .setTint(0xffcccc)
        .setDepth(28);
      // NRO-style hurt freeze + parabolic knockback tumble (so Wixel Hurt face is clearly visible even on 1-shot!)
      this.tweens.add({
        targets: ghost,
        x: data.x + flyDir * 110,
        angle: flyDir * 115,
        alpha: 0,
        delay: 110,
        duration: 540,
        ease: 'Cubic.easeOut',
        onComplete: () => ghost.destroy(),
      });
      this.tweens.add({
        targets: ghost,
        y: data.y - 58,
        delay: 110,
        duration: 240,
        ease: 'Quad.easeOut',
        yoyo: true,
      });
    }

    // Spawn physical bouncing gold coins that magnetize into the player!
    const coinCount = Math.min(6, Math.max(2, Math.ceil(data.gold / 3)));
    for (let i = 0; i < coinCount; i++) {
      const coin = this.add.image(data.x, data.y - 26, 'loot_coin').setDepth(15).setScale(0.85);
      this.lootCoins.push({
        sprite: coin,
        vx: Phaser.Math.FloatBetween(-110, 110),
        vy: Phaser.Math.FloatBetween(-260, -160),
        bornAt: this.time.now,
      });
    }

    const rewardText = this.add
      .text(data.x, data.y - 60, `+${data.exp} EXP  +${data.gold} Vàng`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.tweens.add({
      targets: rewardText,
      y: rewardText.y - 46,
      alpha: 0,
      duration: 1250,
      onComplete: () => rewardText.destroy(),
    });
  }

  private handleMonsterRespawn(monster: MonsterState): void {
    if (monster.mapId !== this.currentMap) return;
    // NRO-style teleport light column + smooth scale-in respawn VFX!
    const beamColor = monster.mapId === 'cam_dia_van_yeu' ? 0xcc5de8 : 0x69db7c;
    const beam = this.add
      .rectangle(monster.x, WORLD_CONFIG.GROUND_Y, 44, 210, beamColor, 0.52)
      .setOrigin(0.5, 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(49);
    this.tweens.add({
      targets: beam,
      scaleX: 0.1,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => beam.destroy(),
    });
    this.spawnBurstParticles(monster.x, monster.y - 34, beamColor, 16);

    const vis = this.monsterVisuals.get(monster.id);
    if (vis) {
      vis.animCtrl?.snapTo(monster.x, monster.y);
      vis.sprite.setAlpha(0);
      this.tweens.add({
        targets: vis.sprite,
        alpha: 1,
        duration: 360,
        ease: 'Cubic.easeOut',
      });
    }
  }

  private handleLevelUp(data: { playerId: string; mapId: MapId; name: string; level: number; x: number; y: number }): void {
    if (data.playerId === this.selfId) {
      soundFX.playLevelUp();
    }
    if (data.mapId !== this.currentMap) return;

    this.spawnBurstParticles(data.x, data.y - 48, 0xffd43b, 28);
    const pillar = this.add
      .rectangle(data.x, data.y - 90, 56, 180, 0xffe066, 0.45)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(19);
    this.tweens.add({
      targets: pillar,
      scaleX: 2.2,
      alpha: 0,
      duration: 650,
      onComplete: () => pillar.destroy(),
    });

    const banner = this.add
      .text(data.x, data.y - 125, `★ ĐỘT PHÁ CẤP ${data.level}! ★`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#7a2e00',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(62);

    this.tweens.add({
      targets: banner,
      y: banner.y - 54,
      alpha: 0,
      duration: 1700,
      onComplete: () => banner.destroy(),
    });
  }

  private handleSkillUpgraded(data: {
    playerId: string;
    mapId: MapId;
    skillName: string;
    skillLevel: number;
    x: number;
    y: number;
  }): void {
    if (data.playerId === this.selfId) {
      soundFX.playLevelUp();
    }
    if (data.mapId !== this.currentMap) return;

    this.spawnBurstParticles(data.x, data.y - 48, 0xffd43b, 32);
    const pillar = this.add
      .rectangle(data.x, data.y - 100, 72, 220, data.skillLevel >= 5 ? 0xff6b2b : 0xffe066, 0.55)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(19);
    this.tweens.add({
      targets: pillar,
      scaleX: 2.5,
      alpha: 0,
      duration: 750,
      onComplete: () => pillar.destroy(),
    });

    const label =
      data.skillLevel >= 5
        ? `🔥 ${data.skillName} ĐỘT PHÁ MAX LV.5! 🔥`
        : `★ ${data.skillName} → LV.${data.skillLevel}! ★`;
    const banner = this.add
      .text(data.x, data.y - 132, label, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#7a1600',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(62);

    this.tweens.add({
      targets: banner,
      y: banner.y - 56,
      alpha: 0,
      duration: 1850,
      onComplete: () => banner.destroy(),
    });
  }

  private spawnBurstParticles(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.add
        .image(x, y, 'spark_px')
        .setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.35, 0.85))
        .setDepth(18);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.FloatBetween(22, 64);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.05,
        duration: Phaser.Math.Between(240, 460),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  public update(time: number, deltaMs: number): void {
    // 70ms Hitstop freeze frame for heavy Lv.5 MAX impact feel!
    if (time < this.hitstopUntil) return;
    const dt = Math.min(0.05, deltaMs / 1000);
    this.animClock += deltaMs;

    this.updateLocalPlayer(dt);
    this.updateAllVisuals(dt);
    this.updateAmbientEffects(dt);
    this.updateLootCoins(dt);
  }

  private triggerCameraZoomPulse(peakZoom: number, durationMs: number): void {
    this.tweens.killTweensOf(this.cameras.main);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: peakZoom,
      duration: Math.round(durationMs * 0.35),
      ease: 'Cubic.easeOut',
      yoyo: true,
      hold: 40,
      onComplete: () => this.cameras.main.setZoom(1),
    });
  }

  private spawnGroundCrater(x: number): void {
    const crater = this.add
      .image(x, WORLD_CONFIG.GROUND_Y + 4, 'ground_crater')
      .setDepth(5)
      .setAlpha(0.92);
    this.tweens.add({
      targets: crater,
      alpha: 0,
      delay: 2600,
      duration: 1800,
      onComplete: () => crater.destroy(),
    });
  }

  private updateLootCoins(dt: number): void {
    const now = this.time.now;
    for (let i = this.lootCoins.length - 1; i >= 0; i--) {
      const c = this.lootCoins[i];
      if (!c.sprite.active || now - c.bornAt > 9000 || this.currentMap !== 'rung_linh_thu') {
        c.sprite.destroy();
        this.lootCoins.splice(i, 1);
        continue;
      }

      const dx = this.localX - c.sprite.x;
      const dy = this.localY - 38 - c.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (now - c.bornAt > 360 && dist < 150) {
        // Magnetic pull into player!
        c.sprite.x += (dx / Math.max(1, dist)) * 460 * dt;
        c.sprite.y += (dy / Math.max(1, dist)) * 460 * dt;
        if (dist < 24) {
          soundFX.playCoin();
          this.spawnBurstParticles(this.localX, this.localY - 38, 0xffd43b, 4);
          c.sprite.destroy();
          this.lootCoins.splice(i, 1);
          continue;
        }
      } else {
        c.vy += 820 * dt;
        c.sprite.x += c.vx * dt;
        c.sprite.y += c.vy * dt;
        if (c.sprite.y >= WORLD_CONFIG.GROUND_Y - 10) {
          c.sprite.y = WORLD_CONFIG.GROUND_Y - 10;
          c.vy = -Math.abs(c.vy) * 0.42;
          c.vx *= 0.72;
          if (Math.abs(c.vy) < 35) c.vy = 0;
        }
      }
      c.sprite.scaleX = 0.85 * Math.cos((now - c.bornAt) * 0.01);
    }
  }

  private updateAmbientEffects(dt: number): void {
    const t = this.animClock * 0.001;
    const mapW = MAP_CONFIGS[this.currentMap].width;
    for (const lf of this.fallingLeaves) {
      lf.obj.x += (lf.vx + Math.sin(t + lf.obj.y * 0.02) * 14) * dt;
      lf.obj.y += lf.vy * dt;
      lf.obj.rotation += lf.spin * dt;
      if (lf.obj.y > WORLD_CONFIG.GROUND_Y + 20 || lf.obj.x < -20) {
        lf.obj.x = Phaser.Math.Between(0, mapW);
        lf.obj.y = -15;
      }
    }
    if (this.currentMap === 'rung_linh_thu') {
      for (const f of this.fireflies) {
        f.obj.x = f.baseX + Math.sin(t * f.speed + f.phase) * 18;
        f.obj.y = f.baseY + Math.cos(t * f.speed * 0.8 + f.phase) * 12;
        f.obj.setAlpha(0.3 + 0.4 * Math.abs(Math.sin(t * f.speed + f.phase)));
      }
    } else if (this.questMarkerText && this.questMarkerText.visible) {
      this.questMarkerText.y = WORLD_CONFIG.GROUND_Y - 166 + Math.sin(t * 4) * 5;
    }

    for (const portal of this.portalSprites) {
      portal.setScale(0.92 + Math.sin(t * 3) * 0.04);
    }
  }

  private getNearestVillageTarget(): { target: VillageInteractTarget; x: number; label: string } | null {
    if (this.currentMap !== 'lang_linh_thu') return null;
    const candidates: Array<{ target: VillageInteractTarget; x: number; label: string }> = [
      { target: 'quest', x: VILLAGE_NPCS.QUEST_X, label: '[E] Nói chuyện với Trưởng Làng' },
      { target: 'tower', x: VILLAGE_NPCS.TOWER_X, label: '[E] Gặp Tháp Chủ (Doanh Trại Thí Luyện)' },
      { target: 'shop', x: VILLAGE_NPCS.SHOP_X, label: '[E] Mở Cửa Hàng Thợ Rèn' },
      { target: 'chest', x: VILLAGE_NPCS.CHEST_X, label: '[E] Mở Rương Chứa Đồ' },
      { target: 'master', x: VILLAGE_NPCS.MASTER_X, label: '[E] Học Võ Công' },
    ];
    let best: { target: VillageInteractTarget; x: number; label: string } | null = null;
    let bestDist = 115;
    for (const c of candidates) {
      const dist = Math.abs(this.localX - c.x);
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    return best;
  }

  private getAvailableTargets(): Array<{ id: string; x: number; y: number; topY: number }> {
    const list: Array<{ id: string; x: number; y: number; topY: number }> = [];

    // 1. Solo 1v1 PvP Opponent (Võ Đài Tỷ Thí or active duel on any map)
    const duelOppId = this.selfPlayer?.duelOpponentId;
    if (duelOppId) {
      const oppVis = this.playerVisuals.get(duelOppId);
      if (oppVis && oppVis.mapId === this.currentMap && oppVis.alive) {
        const ox = oppVis.curX;
        const oy = oppVis.curY;
        const topY = oppVis.nameText ? oppVis.nameText.y - 24 : oy - 148;
        list.push({ id: duelOppId, x: ox, y: oy, topY });
      }
    }

    // 2. Village Training Dummies (ONLY in Làng Linh Thú!)
    if (this.currentMap === 'lang_linh_thu') {
      for (const [id, dVis] of this.dummyVisuals.entries()) {
        list.push({ id, x: dVis.x, y: dVis.y, topY: dVis.y - 134 });
      }
      return list;
    }

    // 3. All alive Monsters & Bosses on the CURRENT combat map (works on EVERY map!)
    for (const [id, vis] of this.monsterVisuals.entries()) {
      if (!vis.alive || vis.mapId !== this.currentMap) continue;
      const mx = vis.sprite.x;
      const my = vis.sprite.y;
      const topY = vis.nameText && vis.nameText.visible ? vis.nameText.y - 24 : my - 110;
      list.push({ id, x: mx, y: my, topY });
    }
    return list;
  }

  private getLockedTarget(): { id: string; x: number; y: number; topY: number } | null {
    const targets = this.getAvailableTargets();
    if (targets.length === 0) {
      this.lockedTargetId = null;
      this.manualTargetLock = false;
      return null;
    }

    const maxKeepDist = this.manualTargetLock ? 820 : 540;
    if (this.lockedTargetId) {
      const found = targets.find((t) => t.id === this.lockedTargetId);
      if (found) {
        const dist = Phaser.Math.Distance.Between(this.localX, this.localY, found.x, found.y);
        if (dist <= maxKeepDist) return found;
      }
      this.lockedTargetId = null;
      this.manualTargetLock = false;
    }

    // Auto-lock nearest target in 2D distance within 520px
    let best: { id: string; x: number; y: number; topY: number } | null = null;
    let bestDist = 520;
    for (const t of targets) {
      const d = Phaser.Math.Distance.Between(this.localX, this.localY, t.x, t.y);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    if (best) {
      this.lockedTargetId = best.id;
      this.manualTargetLock = false;
    }
    return best;
  }

  private cycleLockedTarget(): void {
    const targets = this.getAvailableTargets()
      .filter((t) => Phaser.Math.Distance.Between(this.localX, this.localY, t.x, t.y) < 760)
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(this.localX, this.localY, a.x, a.y) -
          Phaser.Math.Distance.Between(this.localX, this.localY, b.x, b.y)
      );
    if (targets.length === 0) {
      this.lockedTargetId = null;
      this.manualTargetLock = false;
      return;
    }
    const idx = targets.findIndex((t) => t.id === this.lockedTargetId);
    const next = targets[(idx + 1) % targets.length];
    this.lockedTargetId = next.id;
    this.manualTargetLock = true;
    this.targetArrow.setScale(1.45);
    this.tweens.add({ targets: this.targetArrow, scale: 1.0, duration: 160, ease: 'Back.easeOut' });
  }

  public toggleAutoGrind(forceState?: boolean): boolean {
    this.autoGrindEnabled = typeof forceState === 'boolean' ? forceState : !this.autoGrindEnabled;
    if (!this.autoGrindEnabled && this.isLocalCharging) {
      this.isLocalCharging = false;
      gameSocket.setCharging(false);
    }
    this.hudBridge.onAutoGrindChange?.(this.autoGrindEnabled);
    const note = this.add
      .text(
        this.localX,
        this.localY - 126,
        this.autoGrindEnabled ? '🤖 TỰ ĐỘNG TÀN SÁT [T]: BẬT' : '⏹ TỰ ĐỘNG TÀN SÁT [T]: TẮT',
        {
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: this.autoGrindEnabled ? '#69db7c' : '#ffa94d',
          backgroundColor: 'rgba(10, 16, 26, 0.85)',
          padding: { x: 8, y: 3 },
          stroke: '#000',
          strokeThickness: 3,
        }
      )
      .setOrigin(0.5)
      .setDepth(70);
    this.tweens.add({ targets: note, y: note.y - 34, alpha: 0, duration: 1100, onComplete: () => note.destroy() });
    return this.autoGrindEnabled;
  }

  public showPlayerSpeechBubble(playerId: string, text: string): void {
    const vis = this.playerVisuals.get(playerId);
    if (!vis || vis.mapId !== this.currentMap) return;
    const prev = this.speechBubbles.get(playerId);
    if (prev) {
      prev.container.destroy(true);
      this.speechBubbles.delete(playerId);
    }
    const clean = text.trim().slice(0, 90);
    if (!clean) return;

    const bx = playerId === this.selfId ? this.localX : vis.curX;
    const by = (playerId === this.selfId ? this.localY : vis.curY) - 144;

    const txt = this.add
      .text(0, 0, clean, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#161b22',
        wordWrap: { width: 210, useAdvancedWrap: true },
        align: 'center',
      })
      .setOrigin(0.5);

    const padX = 12;
    const padY = 7;
    const bw = Math.max(46, txt.width + padX * 2);
    const bh = Math.max(26, txt.height + padY * 2);

    const bg = this.add.graphics();
    bg.fillStyle(0xfffbe6, 0.96);
    bg.lineStyle(2, 0xd4a34b, 1);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
    // Speech bubble pointer triangle at bottom center
    bg.fillStyle(0xfffbe6, 0.96);
    bg.fillTriangle(-6, bh / 2 - 1, 6, bh / 2 - 1, 0, bh / 2 + 8);
    bg.lineStyle(2, 0xd4a34b, 1);
    bg.lineBetween(-6, bh / 2, 0, bh / 2 + 8);
    bg.lineBetween(6, bh / 2, 0, bh / 2 + 8);

    const container = this.add.container(bx, by, [bg, txt]).setDepth(72).setScale(0.6);
    this.tweens.add({ targets: container, scale: 1, duration: 150, ease: 'Back.easeOut' });

    this.speechBubbles.set(playerId, {
      container,
      expiresAt: this.time.now + 5000,
    });
  }

  private updateLocalPlayer(dt: number): void {
    if (!this.selfPlayer) return;

    const blocked = this.hudBridge.isInputBlocked();
    const classDef = CLASS_DEFINITIONS[this.selfPlayer.classId];
    const gearSpeedBonus = [
      this.selfPlayer.equippedWeapon,
      this.selfPlayer.equippedArmor,
      this.selfPlayer.equippedPants,
      this.selfPlayer.equippedHead,
    ].reduce((sum, id) => sum + (id && EQUIPMENT_DEFINITIONS[id]?.bonusSpeed ? EQUIPMENT_DEFINITIONS[id].bonusSpeed! : 0), 0);
    const costumeSpeedBonus =
      this.selfPlayer.equippedCostume && COSTUME_DEFINITIONS[this.selfPlayer.equippedCostume]
        ? COSTUME_DEFINITIONS[this.selfPlayer.equippedCostume].bonusSpeed
        : 0;
    const effectiveSpeed =
      classDef.speed +
      (this.selfPlayer.upgrades?.speed || 0) * STAT_UPGRADE_CONFIGS.speed.bonusPerLevel +
      gearSpeedBonus +
      costumeSpeedBonus;

    if (this.selfPlayer.alive && !blocked) {
      // T key toggles Auto-Grind (Tự Động Tàn Sát Quái kiểu Ngọc Rồng Online!)
      if (Phaser.Input.Keyboard.JustDown(this.keys.T)) {
        this.toggleAutoGrind();
      }

      // M key or mobile Mount button toggles Flying Mount (summon / dismiss)
      if (Phaser.Input.Keyboard.JustDown(this.keys.M) || this.virtualInput.mountJustPressed) {
        const hasMount = Boolean(this.selfPlayer.equippedMount || (this.selfPlayer.unlockedMounts?.length || 0) > 0);
        if (hasMount) {
          this.isMounted = !this.isMounted;
          this.isFlying = false;
          this.isLocalCharging = false;
          if (this.isMounted) {
            this.mountState = this.onGround ? 'idle' : 'fly';
            this.playerVisuals.get(this.selfId)?.mountRig.spawnCloudBurst(this.localX, this.localY, 5);
          } else {
            this.mountState = 'idle';
          }
          gameSocket.toggleMount();
        }
      }

      if (this.isMounted) {
        // === UNIFIED FLYING MOUNT PHYSICS & CONTROLS ===
        const mDef = MOUNT_DEFINITIONS[this.selfPlayer.equippedMount || 'mount_hac_tien'] || MOUNT_DEFINITIONS.mount_hac_tien;
        const left = this.keys.A.isDown || this.keys.LEFT.isDown || this.virtualInput.left;
        const right = this.keys.D.isDown || this.keys.RIGHT.isDown || this.virtualInput.right;
        const upHeld = this.keys.SPACE.isDown || this.keys.W.isDown || this.keys.UP.isDown || this.virtualInput.up;
        const downHeld = this.keys.S.isDown || this.keys.DOWN.isDown || this.virtualInput.down;

        if (Phaser.Input.Keyboard.JustDown(this.keys.TAB)) {
          this.cycleLockedTarget();
        }

        const maxVx = effectiveSpeed + mDef.speedBonus;
        const accel = 2100;
        const friction = 1500;
        if (left && !right) {
          const turnBoost = this.localVx > 0 ? 2.2 : 1.0;
          this.localVx = Math.max(-maxVx, this.localVx - accel * turnBoost * dt);
          this.localFacing = -1;
        } else if (right && !left) {
          const turnBoost = this.localVx < 0 ? 2.2 : 1.0;
          this.localVx = Math.min(maxVx, this.localVx + accel * turnBoost * dt);
          this.localFacing = 1;
        } else {
          if (Math.abs(this.localVx) <= friction * dt) this.localVx = 0;
          else this.localVx -= Math.sign(this.localVx) * friction * dt;
        }

        const vSmooth = 1 - Math.exp(-10 * dt);
        if (upHeld) {
          if (this.onGround) {
            this.mountTakeoffUntil = this.time.now + 240;
            this.onGround = false;
            this.localVy = -mDef.flySpeed * 0.92;
            soundFX.playJump();
          } else {
            this.localVy = Phaser.Math.Linear(this.localVy, -mDef.flySpeed, vSmooth);
          }
        } else if (downHeld && !this.onGround) {
          this.localVy = Phaser.Math.Linear(this.localVy, mDef.flySpeed * 1.08, vSmooth);
        } else if (!this.onGround) {
          this.localVy = Phaser.Math.Linear(this.localVy, 0, vSmooth);
        } else {
          this.localVy = 0;
        }

        // Map altitude ceiling enforcement
        const minAirY = Math.max(70, WORLD_CONFIG.GROUND_Y - mDef.maxAltitude);
        if (this.localY <= minAirY && this.localVy < 0) {
          this.localY = minAirY;
          this.localVy = 0;
        }

        // Resolve Mount Animation State Machine
        const nowMs = this.time.now;
        if (nowMs < this.mountTakeoffUntil) {
          this.mountState = 'takeoff';
        } else if (nowMs < this.mountLandingUntil) {
          this.mountState = 'landing';
        } else if (this.onGround) {
          this.mountState = Math.abs(this.localVx) > 25 ? 'fly' : 'idle';
        } else if (this.localVy < -35) {
          this.mountState = 'fly_up';
        } else if (this.localVy > 35) {
          this.mountState = 'fly_down';
        } else {
          this.mountState = 'fly';
        }
      } else {
      const wantCharge = (this.keys.C.isDown || this.virtualInput.charge) && this.onGround && !this.isDashing;
      if (wantCharge !== this.isLocalCharging) {
        this.isLocalCharging = wantCharge;
        gameSocket.setCharging(wantCharge);
      }

      if (this.isLocalCharging) {
        this.localVx = 0;
        if (this.time.now - this.lastChargeSfxAt > 280) {
          this.lastChargeSfxAt = this.time.now;
          soundFX.playChargePulse();
          // Rising Ki sparks & swirling ground dust
          const spark = this.add
            .image(this.localX + Phaser.Math.Between(-28, 28), this.localY - 6, 'spark_px')
            .setTint(Math.random() < 0.5 ? 0x66f0ff : 0xffe066)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.55)
            .setDepth(15);
          this.tweens.add({
            targets: spark,
            y: spark.y - 88,
            alpha: 0,
            scale: 0.1,
            duration: 420,
            onComplete: () => spark.destroy(),
          });
        }
      } else {
        const manualLeft = this.keys.A.isDown || this.keys.LEFT.isDown || this.virtualInput.left;
        const manualRight = this.keys.D.isDown || this.keys.RIGHT.isDown || this.virtualInput.right;
        const manualUp = this.keys.SPACE.isDown || this.keys.W.isDown || this.keys.UP.isDown || this.virtualInput.up;
        const manualDown = this.keys.S.isDown || this.keys.DOWN.isDown || this.virtualInput.down;

        let left = manualLeft;
        let right = manualRight;
        let upHeld = manualUp;
        let downHeld = manualDown;

        // === AUTO-GRIND [T] (TỰ ĐỘNG TÀN SÁT QUÁI KIỂU NGỌC RỒNG ONLINE) ===
        if (this.autoGrindEnabled && this.currentMap !== 'lang_linh_thu' && !manualLeft && !manualRight && !manualUp) {
          const curMp = this.selfPlayer.mp ?? 100;
          const maxMp = this.selfPlayer.maxMp ?? 100;
          if (curMp < 24 && this.onGround) {
            this.autoGrindChargeUntil = this.time.now + 1500;
          }
          if (this.time.now < this.autoGrindChargeUntil && curMp < maxMp * 0.78 && this.onGround) {
            if (!this.isLocalCharging) {
              this.isLocalCharging = true;
              gameSocket.setCharging(true);
            }
          } else {
            if (this.isLocalCharging && !this.keys.C.isDown && !this.virtualInput.charge) {
              this.isLocalCharging = false;
              gameSocket.setCharging(false);
            }
            let autoTarget = this.getLockedTarget();
            if (!autoTarget) {
              const allMobs = this.getAvailableTargets();
              if (allMobs.length > 0) {
                allMobs.sort(
                  (a, b) =>
                    Phaser.Math.Distance.Between(this.localX, this.localY, a.x, a.y) -
                    Phaser.Math.Distance.Between(this.localX, this.localY, b.x, b.y)
                );
                autoTarget = allMobs[0];
                this.lockedTargetId = autoTarget.id;
              }
            }
            if (autoTarget) {
              const adx = autoTarget.x - this.localX;
              const ady = autoTarget.y - this.localY;
              this.localFacing = adx >= 0 ? 1 : -1;
              if (Math.abs(adx) > 135) {
                left = adx < 0;
                right = adx > 0;
              }
              if (ady < -55) {
                upHeld = true;
              } else if (ady > 55 && !this.onGround) {
                downHeld = true;
              }
              if (Math.abs(adx) <= 270 && Math.abs(ady) <= 130) {
                if (!this.tryTriggerSkill('ultimate')) {
                  if (!this.tryTriggerSkill('tactical')) {
                    if (Math.abs(adx) > 110 && curMp >= COMBAT_CONFIG.BLAST_MP_COST) {
                      this.tryTriggerSkill('blast');
                    } else if (!this.tryTriggerSkill('punch') && curMp >= COMBAT_CONFIG.BLAST_MP_COST) {
                      this.tryTriggerSkill('blast');
                    }
                  }
                }
              }
            }
          }
        }

        const jumpPressed =
          Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
          Phaser.Input.Keyboard.JustDown(this.keys.W) ||
          Phaser.Input.Keyboard.JustDown(this.keys.UP) ||
          this.virtualInput.jumpJustPressed;

        if (Phaser.Input.Keyboard.JustDown(this.keys.TAB)) {
          this.cycleLockedTarget();
        }

        const speedMult = this.isFlying ? 1.28 : 1.0;
        const maxVx = effectiveSpeed * speedMult;
        const accel = this.isFlying ? 1850 : 2800;
        const friction = this.isFlying ? 1200 : 2250;

        if (left && !right) {
          if (this.localVx > 80 && this.onGround) this.spawnDustCloud(this.localX, this.localY, 1);
          const turnBoost = this.localVx > 0 ? 2.4 : 1.0;
          this.localVx = Math.max(-maxVx, this.localVx - accel * turnBoost * dt);
          this.localFacing = -1;
        } else if (right && !left) {
          if (this.localVx < -80 && this.onGround) this.spawnDustCloud(this.localX, this.localY, -1);
          const turnBoost = this.localVx < 0 ? 2.4 : 1.0;
          this.localVx = Math.min(maxVx, this.localVx + accel * turnBoost * dt);
          this.localFacing = 1;
        } else {
          if (Math.abs(this.localVx) <= friction * dt) this.localVx = 0;
          else this.localVx -= Math.sign(this.localVx) * friction * dt;
        }

        if (jumpPressed) {
          this.jumpBufferUntil = this.time.now + 125;
        }

        if (this.time.now <= this.jumpBufferUntil && (this.onGround || this.time.now <= this.coyoteUntil)) {
          this.localVy = WORLD_CONFIG.JUMP_VELOCITY;
          this.onGround = false;
          this.coyoteUntil = 0;
          this.jumpBufferUntil = 0;
          this.airHoldMs = 0;
          this.spawnDustCloud(this.localX, this.localY, -this.localFacing);
          soundFX.playJump();
        }

        if (!upHeld && !this.isFlying && this.localVy < -170) {
          this.localVy *= 0.72;
        }

        // Hold W/Space/Up while airborne to activate Free Aerial Flight (Bay Khinh Công)!
        const hasKi = (this.selfPlayer.mp ?? 100) > 2;
        if (!this.onGround && upHeld && hasKi) {
          this.airHoldMs += dt * 1000;
          if (this.airHoldMs >= 165) {
            this.isFlying = true;
          }
        }
        if (!hasKi) {
          this.isFlying = false;
        }

        if (this.isFlying) {
          if (upHeld) this.localVy = -225;
          else if (downHeld) this.localVy = 240;
          else this.localVy = Phaser.Math.Linear(this.localVy, 0, 0.25);

          // Jetstream trail behind character while flying!
          if (this.time.now - this.lastJetstreamAt > 55) {
            this.lastJetstreamAt = this.time.now;
            const jet = this.add
              .image(this.localX - this.localFacing * 24, this.localY - 38, 'spark_px')
              .setTint(Math.random() < 0.5 ? 0xe3fafc : 0x66f0ff)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(0.75)
              .setDepth(9);
            this.tweens.add({
              targets: jet,
              x: jet.x - this.localFacing * 36,
              alpha: 0,
              scale: 0.1,
              duration: 240,
              onComplete: () => jet.destroy(),
            });
          }
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.SHIFT) || this.virtualInput.dashJustPressed) {
          this.dashBufferUntil = this.time.now + 140;
        }
        if (this.time.now <= this.dashBufferUntil) {
          if (this.tryTriggerDash()) this.dashBufferUntil = 0;
        }
      }
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.J) || this.virtualInput.punchJustPressed) {
        if (this.isLocalCharging) {
          this.isLocalCharging = false;
          gameSocket.setCharging(false);
        }
        this.punchBufferUntil = this.time.now + 145;
      }
      if (this.time.now <= this.punchBufferUntil) {
        if (this.tryTriggerSkill('punch')) this.punchBufferUntil = 0;
      }
      if (this.keys.K && (Phaser.Input.Keyboard.JustDown(this.keys.K) || this.virtualInput.blastJustPressed)) {
        if (this.isLocalCharging) {
          this.isLocalCharging = false;
          gameSocket.setCharging(false);
        }
        this.tryTriggerSkill('blast');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.U) || this.virtualInput.tacticalJustPressed) {
        if (this.isLocalCharging) {
          this.isLocalCharging = false;
          gameSocket.setCharging(false);
        }
        this.tryTriggerSkill('tactical');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.I) || this.virtualInput.ultimateJustPressed) {
        if (this.isLocalCharging) {
          this.isLocalCharging = false;
          gameSocket.setCharging(false);
        }
        this.tryTriggerSkill('ultimate');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.O) || this.virtualInput.finisherJustPressed) {
        if (this.isLocalCharging) {
          this.isLocalCharging = false;
          gameSocket.setCharging(false);
        }
        this.tryTriggerSkill('finisher');
      }

      // E interaction with NPCs/Chest in Làng Linh Thú
      const nearby = this.getNearestVillageTarget();
      if (nearby) {
        this.interactHintText.setText(nearby.label).setPosition(nearby.x, WORLD_CONFIG.GROUND_Y - 190).setVisible(true);
        if (Phaser.Input.Keyboard.JustDown(this.keys.E) || this.virtualInput.interactJustPressed) {
          this.hudBridge.onInteractNpc(nearby.target);
        }
      } else {
        this.interactHintText.setVisible(false);
      }
    } else {
      this.localVx = 0;
      this.interactHintText.setVisible(false);
    }

    // Consume one-shot virtual button presses at end of input step
    this.virtualInput.jumpJustPressed = false;
    this.virtualInput.punchJustPressed = false;
    this.virtualInput.blastJustPressed = false;
    this.virtualInput.tacticalJustPressed = false;
    this.virtualInput.ultimateJustPressed = false;
    this.virtualInput.finisherJustPressed = false;
    this.virtualInput.dashJustPressed = false;
    this.virtualInput.interactJustPressed = false;
    this.virtualInput.mountJustPressed = false;

    const mapW = MAP_CONFIGS[this.currentMap].width;
    const prevY = this.localY;
    if (!this.isFlying && !this.isMounted) {
      this.localVy += WORLD_CONFIG.GRAVITY * dt;
    }
    const minYBound = this.isMounted ? 70 : 100;
    this.localX = Math.max(36, Math.min(mapW - 36, this.localX + this.localVx * dt));
    this.localY = Math.max(minYBound, this.localY + this.localVy * dt);

    const wasOnGround = this.onGround;
    this.onGround = false;
    const activePlats = this.currentMap === 'rung_linh_thu' ? this.platforms : this.currentMap === 'map_thien_tien_dao' ? this.ttdPlatforms : [];
    if (activePlats.length > 0 && this.localVy >= 0 && !this.isFlying && !this.isMounted) {
      for (const plat of activePlats) {
        const withinX = Math.abs(this.localX - plat.x) <= plat.width * 0.5;
        if (withinX && prevY <= plat.y + 4 && this.localY >= plat.y) {
          this.localY = plat.y;
          this.localVy = 0;
          this.onGround = true;
          break;
        }
      }
    }

    if (this.localY >= WORLD_CONFIG.GROUND_Y) {
      this.localY = WORLD_CONFIG.GROUND_Y;
      this.localVy = 0;
      this.onGround = true;
      this.isFlying = false;
      this.airHoldMs = 0;
      if (this.isMounted && !wasOnGround) {
        this.mountLandingUntil = this.time.now + 260;
        this.mountState = 'landing';
      }
    }

    if (this.onGround) {
      this.coyoteUntil = this.time.now + 100;
      if (!wasOnGround) {
        this.playerVisuals.get(this.selfId)?.rig.triggerLandSquash(this.time.now);
        this.spawnDustCloud(this.localX - 10, this.localY, -1);
        this.spawnDustCloud(this.localX + 10, this.localY, 1);
      }
    }

    // Update red Target Lock arrow above locked monster/dummy
    const locked = this.getLockedTarget();
    if (locked) {
      this.targetArrow
        .setPosition(locked.x, locked.topY + Math.sin(this.animClock * 0.01) * 5)
        .setVisible(true);
    } else {
      this.targetArrow.setVisible(false);
    }

    // Map portal transition check (incl. Sky Flight UP from Làng Linh Thú -> Thần Tiên Đảo!)
    const now = this.time.now;
    if (this.selfPlayer.alive && now - this.lastPortalAt > 800) {
      if (this.currentMap === 'lang_linh_thu' && this.localY <= THAN_TIEN_DAO_CONFIG.VILLAGE_SKY_PORTAL_Y) {
        this.lastPortalAt = now;
        gameSocket.changeMap('map_thien_tien_dao');
      } else if (this.currentMap === 'map_thien_tien_dao' && this.localX <= THAN_TIEN_DAO_CONFIG.PORTAL_TO_VILLAGE_X + 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('lang_linh_thu');
      } else if (this.currentMap === 'rung_linh_thu' && this.localX <= VILLAGE_NPCS.FOREST_PORTAL_TO_VILLAGE_X + 12) {
        this.lastPortalAt = now;
        gameSocket.changeMap('lang_linh_thu');
      } else if (this.currentMap === 'rung_linh_thu' && this.localX >= VILLAGE_NPCS.FOREST_PORTAL_TO_BOSS_X - 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('cam_dia_van_yeu');
      } else if (this.currentMap === 'lang_linh_thu' && this.localX <= VILLAGE_NPCS.PORTAL_TO_VO_ANH_X + 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('vo_anh_ma_coc');
      } else if (this.currentMap === 'vo_anh_ma_coc' && this.localX >= VILLAGE_NPCS.VO_ANH_PORTAL_TO_VILLAGE_X - 24) {
        this.lastPortalAt = now;
        gameSocket.changeMap('lang_linh_thu');
      } else if (this.currentMap === 'lang_linh_thu' && this.localX >= VILLAGE_NPCS.PORTAL_TO_FOREST_X - 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('rung_linh_thu');
      } else if (this.currentMap === 'cam_dia_van_yeu' && this.localX <= VILLAGE_NPCS.VANYEU_PORTAL_TO_FOREST_X + 14) {
        this.lastPortalAt = now;
        gameSocket.changeMap('rung_linh_thu');
      } else if (this.currentMap === 'cam_dia_van_yeu' && this.localX >= VILLAGE_NPCS.VANYEU_PORTAL_TO_BOSS_X - 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('cam_dia_ma_thu');
      } else if (this.currentMap === 'cam_dia_ma_thu' && this.localX <= VILLAGE_NPCS.BOSS_PORTAL_TO_FOREST_X + 14) {
        this.lastPortalAt = now;
        gameSocket.changeMap('cam_dia_van_yeu');
      } else if (
        (this.currentMap === 'dt_map1' || this.currentMap === 'dt_map2' || this.currentMap === 'dt_map3' || this.currentMap === 'dt_map4') &&
        this.localX <= VILLAGE_NPCS.DT_PORTAL_EXIT_X + 20
      ) {
        this.lastPortalAt = now;
        gameSocket.sendDoanhTraiAction('exit_run');
      } else if (this.currentMap === 'dt_map1' && this.localX >= VILLAGE_NPCS.DT_PORTAL_NEXT_X - 24) {
        this.lastPortalAt = now;
        gameSocket.changeMap('dt_map2');
      } else if (this.currentMap === 'dt_map2' && this.localX >= VILLAGE_NPCS.DT_PORTAL_NEXT_X - 24) {
        this.lastPortalAt = now;
        gameSocket.changeMap('dt_map3');
      } else if (this.currentMap === 'dt_map3' && this.localX >= VILLAGE_NPCS.DT_PORTAL_NEXT_X - 24) {
        this.lastPortalAt = now;
        gameSocket.changeMap('dt_map4');
      }
    }

    // Animate Thần Tiên Đảo waterfalls, drifting clouds & swaying lanterns at 60 FPS
    if (this.currentMap === 'map_thien_tien_dao') {
      for (const wf of this.ttdWaterfalls) {
        wf.tilePositionY -= 84 * dt;
      }
      for (const cl of this.ttdClouds) {
        cl.obj.x -= cl.speed * dt;
        if (cl.obj.x < -160) cl.obj.x = THAN_TIEN_DAO_CONFIG.WIDTH + 160;
      }
      for (let i = 0; i < this.ttdLanterns.length; i++) {
        this.ttdLanterns[i].setAngle(Math.sin(this.animClock * 0.0025 + i) * 7);
      }
    }

    // RULE 6: Class-specific running trails (Thiết Quyền = Earth Dust + Rocks, Phong Ảnh = Cyan Wind Lines, Hỏa Linh = Flame Trail!)
    if (this.onGround && Math.abs(this.localVx) > 35 && now - this.lastDustAt > 105) {
      this.lastDustAt = now;
      if (this.selfPlayer.classId === 'hoa_linh') {
        const flame = this.add
          .image(this.localX - this.localFacing * 14, this.localY - 6, 'spark_px')
          .setTint(Math.random() < 0.5 ? 0xff922b : 0xff4d1f)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(Phaser.Math.FloatBetween(0.7, 1.15), 0.55)
          .setDepth(6);
        this.tweens.add({
          targets: flame,
          x: flame.x - this.localFacing * 28,
          y: flame.y - Phaser.Math.Between(12, 24),
          alpha: 0,
          scale: 0.1,
          duration: 300,
          onComplete: () => flame.destroy(),
        });
      } else if (this.selfPlayer.classId === 'phong_anh') {
        const streak = this.add
          .rectangle(this.localX - this.localFacing * 18, this.localY - Phaser.Math.Between(14, 54), 34, 3, 0x66f0ff, 0.72)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(6);
        this.tweens.add({
          targets: streak,
          x: streak.x - this.localFacing * 36,
          alpha: 0,
          scaleX: 0.25,
          duration: 240,
          onComplete: () => streak.destroy(),
        });
      } else {
        this.spawnDustCloud(this.localX - this.localFacing * 14, this.localY, -this.localFacing);
      }
    }

    // Frame-rate independent, buttery-smooth Camera Follow (no turnaround jerk!)
    const cam = this.cameras.main;
    const desiredLookAhead = Math.abs(this.localVx) > 25 ? this.localFacing * 52 : 0;
    const lookAlpha = 1 - Math.exp(-3.2 * dt);
    this.cameraLookAheadX = Phaser.Math.Linear(this.cameraLookAheadX, desiredLookAhead, lookAlpha);
    const targetScrollX = Phaser.Math.Clamp(
      this.localX + this.cameraLookAheadX - cam.width * 0.5,
      0,
      Math.max(0, mapW - cam.width)
    );
    const camAlpha = 1 - Math.exp(-10.5 * dt);
    cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetScrollX, camAlpha);
    const targetScrollY = Phaser.Math.Clamp(
      this.localY - cam.height * 0.62,
      0,
      Math.max(0, WORLD_CONFIG.HEIGHT - cam.height)
    );
    cam.scrollY = Phaser.Math.Linear(cam.scrollY, targetScrollY, camAlpha);

    if (now - this.lastMoveSentAt >= 50) {
      this.lastMoveSentAt = now;
      const moveAnim: 'idle' | 'run' | 'jump' | 'fly' =
        this.isFlying || (this.isMounted && !this.onGround)
          ? 'fly'
          : !this.onGround
            ? 'jump'
            : Math.abs(this.localVx) > 5
              ? 'run'
              : 'idle';
      gameSocket.sendMove({
        x: Math.round(this.localX),
        y: Math.round(this.localY),
        vx: Math.round(this.localVx),
        vy: Math.round(this.localVy),
        facing: this.localFacing,
        anim: moveAnim,
        isMounted: this.isMounted,
        mountState: this.mountState,
      });
    }
  }

  private spawnDustCloud(x: number, y: number, driftDir: number): void {
    const dust = this.add
      .image(x, y - 8, 'dust_cloud')
      .setScale(Phaser.Math.FloatBetween(0.42, 0.72))
      .setAlpha(0.8)
      .setDepth(6);
    this.tweens.add({
      targets: dust,
      x: x + driftDir * Phaser.Math.Between(16, 34),
      y: y - Phaser.Math.Between(14, 28),
      scale: 1.15,
      alpha: 0,
      duration: Phaser.Math.Between(260, 380),
      ease: 'Cubic.easeOut',
      onComplete: () => dust.destroy(),
    });
  }

  public tryTriggerDash(): boolean {
    if (!this.selfPlayer || !this.selfPlayer.alive || this.isDashing) return false;
    const now = performance.now();
    if (now - this.lastDashClientAt < COMBAT_CONFIG.DASH_COOLDOWN_MS) return false;
    this.lastDashClientAt = now;
    this.isDashing = true;
    soundFX.playDash();
    this.hudBridge.onCooldownTrigger('dash', COMBAT_CONFIG.DASH_COOLDOWN_MS);
    gameSocket.sendDash();
    this.spawnDustCloud(this.localX, this.localY, -this.localFacing);

    const mapW = MAP_CONFIGS[this.currentMap].width;
    const startX = this.localX;
    const targetX = Math.max(40, Math.min(mapW - 40, startX + this.localFacing * 165));

    for (let i = 0; i < 4; i++) {
      const gx = Phaser.Math.Linear(startX, targetX, i / 4);
      this.time.delayedCall(i * 30, () => {
        const trail = this.add
          .image(gx, this.localY - 48, 'spark_px')
          .setTint(0x66f0ff)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(2.1, 3.0)
          .setAlpha(0.5)
          .setDepth(9);
        this.tweens.add({
          targets: trail,
          alpha: 0,
          scaleX: 0.4,
          duration: 220,
          onComplete: () => trail.destroy(),
        });
      });
    }

    const proxy = { x: startX };
    this.tweens.add({
      targets: proxy,
      x: targetX,
      duration: 145,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.localX = proxy.x;
      },
      onComplete: () => {
        this.isDashing = false;
      },
    });
    return true;
  }

  public tryTriggerSkill(skill: SkillType): boolean {
    if (!this.selfPlayer || !this.selfPlayer.alive) return false;
    const now = performance.now();
    const skillDef = CLASS_DEFINITIONS[this.selfPlayer.classId].skills[skill];
    const locked = this.getLockedTarget();

    if (skill === 'finisher') {
      const mpCost = skillDef.mpCost || 75;
      const elapsed = now - this.lastFinisherClientAt;
      if (elapsed < skillDef.cooldownMs) {
        const rem = ((skillDef.cooldownMs - elapsed) / 1000).toFixed(1);
        const cdTip = this.add
          .text(this.localX, this.localY - 122, `Tuyệt Kỹ Trảm Boss đang hồi (${rem}s)`, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd43b',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(65);
        this.tweens.add({ targets: cdTip, y: cdTip.y - 26, alpha: 0, duration: 650, onComplete: () => cdTip.destroy() });
        return false;
      }
      if ((this.selfPlayer.mp ?? 100) < mpCost) {
        const warn = this.add
          .text(this.localX, this.localY - 122, `Cần ${mpCost} KI để tụ Tuyệt Kỹ Trảm Boss! Giữ [C] gồng khí`, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#74c0fc',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(65);
        this.tweens.add({ targets: warn, y: warn.y - 30, alpha: 0, duration: 950, onComplete: () => warn.destroy() });
        return false;
      }
      this.lastFinisherClientAt = now;
      this.hudBridge.onCooldownTrigger('finisher', skillDef.cooldownMs);
      this.localAttackAnim = 'blast';
      this.localAttackUntil = this.time.now + (skillDef.chargeMs || 1500) + 550;
      // Auto-turn toward Boss / nearest enemy immediately on Phong Ảnh & Thiết Quyền!
      let bestTarget = locked;
      if (!bestTarget) {
        const allTargets = this.getAvailableTargets();
        if (allTargets.length > 0) {
          allTargets.sort((a, b) => Math.abs(a.x - this.localX) - Math.abs(b.x - this.localX));
          bestTarget = allTargets[0];
        }
      }
      if (bestTarget && (this.selfPlayer.classId === 'phong_anh' || this.selfPlayer.classId === 'thiet_quyen')) {
        this.localFacing = bestTarget.x >= this.localX ? 1 : -1;
      }
      const aimX = bestTarget ? Math.round(bestTarget.x) : Math.round(this.localX + this.localFacing * 320);
      const aimY = bestTarget ? Math.round(bestTarget.y) : WORLD_CONFIG.GROUND_Y;
      gameSocket.sendAttack({ skill: 'finisher', facing: this.localFacing, targetX: aimX, targetY: aimY });
      return true;
    }

    if (skill === 'tactical' || skill === 'ultimate') {
      const mpCost = skillDef.mpCost || 24;
      const lastAt = skill === 'tactical' ? this.lastTacticalClientAt : this.lastUltimateClientAt;
      const elapsed = now - lastAt;
      if (elapsed < skillDef.cooldownMs) {
        const rem = ((skillDef.cooldownMs - elapsed) / 1000).toFixed(1);
        const cdTip = this.add
          .text(this.localX, this.localY - 118, `Đang hồi chiêu (${rem}s)`, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '11.5px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(64);
        this.tweens.add({ targets: cdTip, y: cdTip.y - 24, alpha: 0, duration: 550, onComplete: () => cdTip.destroy() });
        return false;
      }
      if ((this.selfPlayer.mp ?? 100) < mpCost) {
        const warn = this.add
          .text(this.localX, this.localY - 120, `Không đủ KI (${mpCost})! Giữ [C] gồng khí`, {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#74c0fc',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(64);
        this.tweens.add({ targets: warn, y: warn.y - 30, alpha: 0, duration: 900, onComplete: () => warn.destroy() });
        return false;
      }
      if (skill === 'tactical') this.lastTacticalClientAt = now;
      else this.lastUltimateClientAt = now;
      this.hudBridge.onCooldownTrigger(skill, skillDef.cooldownMs);
      this.localAttackAnim = 'blast';
      this.localAttackUntil = this.time.now + (skill === 'ultimate' ? 320 : 240);
      // Instant 0ms local cast pulse so pressing [U] or [I] feels crisp with zero input lag!
      const colorNum = parseInt(skillDef.color.replace('#', ''), 16);
      const pulse = this.add
        .image(this.localX, this.localY - 50, 'spark_px')
        .setTint(colorNum)
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setScale(1.8)
        .setAlpha(0.88)
        .setDepth(54);
      this.tweens.add({ targets: pulse, scale: 4.5, alpha: 0, duration: 180, onComplete: () => pulse.destroy() });
      if (locked) {
        this.localFacing = locked.x >= this.localX ? 1 : -1;
      }
      const aimX = locked ? Math.round(locked.x) : Math.round(this.localX + this.localFacing * 170);
      const aimY = locked ? Math.round(locked.y) : WORLD_CONFIG.GROUND_Y;
      gameSocket.sendAttack({ skill, facing: this.localFacing, targetX: aimX, targetY: aimY });
      return true;
    }

    const skillLv = this.selfPlayer.skillLevels?.[skill] || 1;
    const effectiveCooldown = Math.round(skillDef.cooldownMs * getSkillCooldownMultiplier(skillLv));

    if (skill === 'punch') {
      if (now - this.lastPunchClientAt < effectiveCooldown) return false;
      this.lastPunchClientAt = now;

      if (locked) {
        const dx = locked.x - this.localX;
        const absDx = Math.abs(dx);
        const targetIsAir = locked.y < WORLD_CONFIG.GROUND_Y - 40;
        if (absDx > 64 && absDx <= 290) {
          const dir: 1 | -1 = dx >= 0 ? 1 : -1;
          this.localFacing = dir;
          const oldX = this.localX;
          this.localX = Math.max(40, Math.min(MAP_CONFIGS[this.currentMap].width - 40, locked.x - dir * 50));
          if (targetIsAir) {
            this.localY = locked.y;
            this.isFlying = true;
          } else {
            this.localY = WORLD_CONFIG.GROUND_Y;
            this.isFlying = false;
          }
          this.spawnDustCloud(oldX, this.localY, -dir);
          const blur = this.add
            .image(oldX, this.localY - 46, 'spark_px')
            .setTint(0xffe066)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(2.2, 2.8)
            .setAlpha(0.6)
            .setDepth(9);
          this.tweens.add({ targets: blur, alpha: 0, scaleX: 0.3, duration: 180, onComplete: () => blur.destroy() });
          gameSocket.sendMove({
            x: Math.round(this.localX),
            y: Math.round(this.localY),
            vx: 0,
            vy: 0,
            facing: this.localFacing,
            anim: targetIsAir ? 'fly' : 'run',
          });
        } else if (absDx <= 64) {
          this.localFacing = dx >= 0 ? 1 : -1;
        }
      }

      if (skillLv < 5) soundFX.playPunch();
      this.localAttackAnim = 'punch';
      this.localAttackUntil = this.time.now + 250;
      this.hudBridge.onCooldownTrigger('punch', effectiveCooldown);
      gameSocket.sendAttack({ skill: 'punch', facing: this.localFacing });
      return true;
    } else {
      if (now - this.lastBlastClientAt < effectiveCooldown) return false;
      if ((this.selfPlayer.mp ?? 100) < COMBAT_CONFIG.BLAST_MP_COST) {
        const warn = this.add
          .text(this.localX, this.localY - 120, 'Không đủ KI! Giữ [C] Gồng Khí', {
            fontFamily: '"Segoe UI", sans-serif',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#66f0ff',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(24);
        this.tweens.add({ targets: warn, y: warn.y - 30, alpha: 0, duration: 900, onComplete: () => warn.destroy() });
        return false;
      }
      this.lastBlastClientAt = now;
      if (locked) {
        this.localFacing = locked.x >= this.localX ? 1 : -1;
      }

      const colorNum = parseInt(skillDef.color.replace('#', ''), 16);
      const lv5OrbTint =
        this.selfPlayer.classId === 'phong_anh'
          ? 0x38d9ff
          : this.selfPlayer.classId === 'hoa_linh'
            ? 0xff6b2b
            : 0xffe066;
      const orb = this.add
        .image(this.localX + this.localFacing * 26, this.localY - 46, 'spark_px')
        .setTint(skillLv >= 5 ? lv5OrbTint : colorNum)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.3)
        .setDepth(18);
      this.tweens.add({
        targets: orb,
        scale: skillLv >= 5 ? 2.8 : 1.5,
        duration: 175,
        ease: 'Cubic.easeOut',
        onComplete: () => orb.destroy(),
      });

      this.localAttackAnim = 'blast';
      this.localAttackUntil = this.time.now + 380;
      this.hudBridge.onCooldownTrigger('blast', effectiveCooldown);

      const aimX = locked ? Math.round(locked.x) : undefined;
      const aimY = locked ? Math.round(locked.y - 36) : undefined;
      const castFacing = this.localFacing;
      this.time.delayedCall(175, () => {
        soundFX.playBlast();
        gameSocket.sendAttack({ skill: 'blast', facing: castFacing, targetX: aimX, targetY: aimY });
      });
      return true;
    }
  }

  private updateAllVisuals(dt: number): void {
    const t = this.animClock * 0.006;

    for (const [id, vis] of this.playerVisuals.entries()) {
      if (vis.mapId !== this.currentMap) continue;

      let x: number;
      let y: number;
      let facing: 1 | -1;
      let state: 'idle' | 'run' | 'jump' | 'fly' | 'punch' | 'blast' | 'charge' | 'dash' | 'dead' | 'mount_ride';
      const mountedNow = id === this.selfId ? this.isMounted && vis.alive : vis.isMounted && vis.alive;
      const mStateNow: MountAnimState = id === this.selfId ? this.mountState : vis.mountState;

      if (id === this.selfId) {
        x = this.localX;
        y = this.localY;
        facing = this.localFacing;
        if (!vis.alive) {
          state = 'dead';
        } else if (this.time.now < this.localAttackUntil && this.localAttackAnim) {
          state = this.localAttackAnim;
        } else if (mountedNow) {
          state = 'mount_ride';
        } else if (this.isDashing) {
          state = 'dash';
        } else if (this.isLocalCharging) {
          state = 'charge';
        } else if (this.isFlying) {
          state = 'fly';
        } else if (!this.onGround) {
          state = 'jump';
        } else if (Math.abs(this.localVx) > 5) {
          state = 'run';
        } else {
          state = 'idle';
        }
      } else {
        vis.curX = Phaser.Math.Linear(vis.curX, vis.targetX, Math.min(1, dt * 15));
        vis.curY = Phaser.Math.Linear(vis.curY, vis.targetY, Math.min(1, dt * 15));
        x = vis.curX;
        y = vis.curY;
        facing = vis.facing;
        if (!vis.alive) {
          state = 'dead';
        } else if (this.time.now < vis.attackUntil && (vis.anim === 'punch' || vis.anim === 'blast')) {
          state = vis.anim;
        } else if (mountedNow) {
          state = 'mount_ride';
        } else {
          state = vis.anim;
        }
      }

      let riderX = x;
      let riderY = y;
      if (mountedNow) {
        if (vis.mountId) vis.mountRig.setMount(vis.mountId);
        vis.mountRig.setVisible(true);
        vis.mountRig.update(x, y, facing, mStateNow, this.time.now, dt);
        const seat = vis.mountRig.getRiderSeat(x, y, facing);
        riderX = seat.x;
        riderY = seat.y;
      } else {
        vis.mountRig.setVisible(false);
      }

      vis.rig.update(riderX, riderY, facing, state, this.time.now, dt);

      const shadowY = WORLD_CONFIG.GROUND_Y;
      const heightAboveGround = Math.max(0, shadowY - y);
      const stridePulse = state === 'run' ? Math.abs(Math.sin(t * 2.4)) * 0.08 : 0;
      vis.shadow.setPosition(x, shadowY - 2);
      vis.shadow.setScale(Math.max(0.32, (mountedNow ? 0.94 : 0.78) - heightAboveGround * 0.0022 - stridePulse));
      vis.shadow.setAlpha(Math.max(0.18, 0.48 - heightAboveGround * 0.001));

      // Keep NRO 5-second Map Chat speech bubble pinned above speaker's head
      const bubble = this.speechBubbles.get(id);
      if (bubble) {
        if (this.time.now >= bubble.expiresAt || vis.mapId !== this.currentMap) {
          bubble.container.destroy(true);
          this.speechBubbles.delete(id);
        } else {
          bubble.container.setPosition(x, y - (mountedNow ? 182 : 146));
          const rem = bubble.expiresAt - this.time.now;
          if (rem < 500) bubble.container.setAlpha(Math.max(0, rem / 500));
        }
      }

      vis.nameText.setPosition(riderX, riderY - 110);
      vis.hpBg.setPosition(riderX, riderY - 94);
      vis.hpBar.setPosition(riderX - 28, riderY - 94);
      vis.hitZone?.setPosition(riderX, riderY - 52).setVisible(vis.mapId === this.currentMap && vis.alive);

      // Sync Kim Cang Hộ Thể glowing golden Vajra dome shield around shielded player!
      const shieldActive = Boolean(vis.latestState.shieldUntil && Date.now() < vis.latestState.shieldUntil && vis.alive && vis.mapId === this.currentMap);
      if (shieldActive && this.textures.exists('vfx_tq_shield')) {
        if (!vis.shieldSprite || !vis.shieldSprite.active) {
          vis.shieldSprite = this.add
            .image(riderX, riderY - 52, 'vfx_tq_shield')
            .setBlendMode(Phaser.BlendModes.NORMAL)
            .setTint(0xffe082)
            .setScale(0.36)
            .setAlpha(0.84)
            .setDepth(52);
        }
        vis.shieldSprite
          .setVisible(true)
          .setPosition(riderX, riderY - 52)
          .setAngle(Math.sin(t * 0.8) * 14)
          .setScale(0.35 + Math.sin(t * 2.2) * 0.02);
      } else if (vis.shieldSprite) {
        vis.shieldSprite.setVisible(false);
      }

      // Render Tiểu Sư Đệ (8-frame smooth companion following & fighting alongside Master!)
      const disc = vis.latestState.disciple;
      const showDisc = Boolean(disc && disc.mode !== 'rest' && vis.alive && vis.mapId === this.currentMap);
      if (showDisc && disc) {
        const dKey = `sheet8_disciple_${disc.classId}`;
        if (!vis.discipleSprite || !vis.discipleSprite.active || vis.discipleClassId !== disc.classId) {
          vis.discipleSprite?.destroy();
          vis.discipleShadow?.destroy();
          vis.discipleName?.destroy();
          vis.discipleClassId = disc.classId;
          vis.discipleCurX = disc.x;
          vis.discipleCurY = disc.y;
          vis.discipleShadow = this.add
            .image(disc.x, WORLD_CONFIG.GROUND_Y - 2, 'shadow_ellipse')
            .setScale(0.54)
            .setAlpha(0.45)
            .setDepth(22);
          vis.discipleSprite = this.add
            .sprite(disc.x, disc.y, this.textures.exists(dKey) ? dKey : 'sheet8_disciple_thiet_quyen', 0)
            .setOrigin(0.5, 0.96)
            .setScale(0.38)
            .setDepth(38);
          vis.discipleName = this.add
            .text(disc.x, disc.y - 88, `${disc.name} Lv.${disc.level}`, {
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: '10.5px',
              fontStyle: 'bold',
              color: disc.classId === 'phong_anh' ? '#66f0ff' : disc.classId === 'hoa_linh' ? '#ffa94d' : '#ffe066',
              stroke: '#000',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(59);
        }
        const alphaSmooth = 1 - Math.exp(-14 * dt);
        vis.discipleCurX = Phaser.Math.Linear(vis.discipleCurX ?? disc.x, disc.x, alphaSmooth);
        vis.discipleCurY = Phaser.Math.Linear(vis.discipleCurY ?? disc.y, disc.y, alphaSmooth);

        let dFrame = 0;
        let bobY = 0;
        if (disc.anim === 'protect') {
          dFrame = 7;
        } else if (disc.anim === 'blast') {
          dFrame = 6;
        } else if (disc.anim === 'punch') {
          dFrame = 5;
        } else if (disc.anim === 'jump') {
          dFrame = 4;
        } else if (disc.anim === 'run') {
          dFrame = Math.floor(t * 2.2) % 2 === 0 ? 2 : 3;
          bobY = -Math.abs(Math.sin(t * 3.5)) * 5;
        } else {
          dFrame = Math.floor(t * 0.9) % 2;
          bobY = Math.sin(t * 1.4) * 2;
        }
        vis.discipleSprite
          .setVisible(true)
          .setPosition(vis.discipleCurX, vis.discipleCurY + bobY)
          .setFlipX(disc.facing === -1)
          .setFrame(dFrame);
        vis.discipleShadow?.setVisible(true).setPosition(vis.discipleCurX, WORLD_CONFIG.GROUND_Y - 2);
        vis.discipleName
          ?.setVisible(true)
          .setPosition(vis.discipleCurX, vis.discipleCurY - 88 + bobY)
          .setText(`🥋 ${disc.name} Lv.${disc.level}`);
      } else {
        vis.discipleSprite?.setVisible(false);
        vis.discipleShadow?.setVisible(false);
        vis.discipleName?.setVisible(false);
      }
    }

    if (this.currentMap !== 'lang_linh_thu') {
      for (const vis of this.monsterVisuals.values()) {
        if (!vis.alive || vis.mapId !== this.currentMap) continue;
        const isRaidBoss = vis.type === 'dai_ma_vuong';
        const isHacSat = vis.type === 'hac_sat_ma_ton';
        const isHacLong = vis.type === 'hac_long_ma_de';
        const isMaTon = vis.type === 'ma_ton_van_cot';
        const isCuuVi = vis.type === 'cuu_vi_ho_tien';
        const targetHeight = isHacLong
          ? 318
          : isRaidBoss
            ? 285
            : isHacSat
              ? 290
            : isMaTon
            ? 305
            : isCuuVi
              ? 275
              : vis.type === 'dt_boss_chien_than'
                ? 258
                : vis.type === 'dt_boss_thiet_khoi' || vis.type === 'dt_boss_thanh_phong' || vis.type === 'dt_boss_anh_sat'
                  ? 205
                  : vis.type === 'dt_phan_than'
                    ? 168
                    : vis.type === 'dt_ve_binh'
                      ? 156
                      : vis.type.startsWith('dt_')
                        ? 122
                        : vis.type === 'cu_ma_nham_giap'
                ? 196
                : vis.type === 'tien_nu_hoa_dao'
                  ? 136
                  : vis.type === 'gau_truc_dao_tac'
                    ? 116
                    : vis.type === 'lang_ma_u_anh'
                      ? 122
                      : vis.type === 'ho_ly_tieu' || vis.type === 'tho_ngoc'
                        ? 86
                        : vis.type === 'tinh_linh_may'
                          ? 84
                          : vis.type === 'huyet_anh_yeu'
                            ? 82
                            : vis.type === 'ma_thu'
                              ? 128
                              : vis.type === 'soi_rung'
                                ? 76
                                : 54;
        const nx = Phaser.Math.Linear(vis.sprite.x, vis.targetX, Math.min(1, dt * 12));
        const ny = vis.type === 'huyet_anh_yeu' ? Phaser.Math.Linear(vis.sprite.y, vis.targetY, Math.min(1, dt * 10)) : vis.targetY;
        const nowMs = this.time.now;

        // Smoothly drain the yellow/white NRO delayed HP damage trail bar
        if (vis.hpTrail.width > vis.hpTargetW) {
          vis.hpTrail.width = Phaser.Math.Linear(vis.hpTrail.width, vis.hpTargetW, Math.min(1, dt * 6.5));
        }

        if (isRaidBoss && vis.bossRig) {
          // === BOSS CONTROLLER (3-Phase Punch, 3-Phase Blast, Breathing Idle, Heavy Walk + Dust & Demon Aura!) ===
          vis.bossRig.facing = vis.facing;
          const elapsed = nowMs - (vis.bossActionStartedAt || 0);

          if (vis.bossActionKind === 'punch') {
            if (elapsed < 320) {
              vis.bossRig.setState('punch_windup');
            } else if (elapsed < 540) {
              vis.bossRig.setState('punch_strike');
              if (!vis.bossStrikeShakeDone) {
                vis.bossStrikeShakeDone = true;
                this.cameras.main.shake(140, 0.009);
                this.spawnDustCloud(nx + vis.facing * 95, ny, vis.facing);
              }
            } else if (elapsed < 960) {
              vis.bossRig.setState('punch_recovery');
            } else {
              vis.bossActionKind = 'none';
            }
          } else if (vis.bossActionKind === 'blast') {
            if (elapsed < 500) {
              vis.bossRig.setState('blast_charge');
              // Live spinning crimson-black magic ring at Boss's outstretched palm (Kame-style charge!)
              const ringX = nx + vis.facing * 92;
              const ringY = ny - 175;
              const chargePct = Math.min(1, elapsed / 500);
              if (!vis.bossChargeRing || !vis.bossChargeRing.active) {
                vis.bossChargeRing = this.add
                  .image(ringX, ringY, 'vfx_boss_magic_ring')
                  .setBlendMode(Phaser.BlendModes.SCREEN)
                  .setDepth(50);
              }
              vis.bossChargeRing
                .setVisible(true)
                .setPosition(ringX, ringY)
                .setScale(0.32 + chargePct * 0.72)
                .setAngle(elapsed * 0.45)
                .setAlpha(0.55 + chargePct * 0.42);

              if (nowMs - (vis.lastAuraAt || 0) > 70) {
                vis.lastAuraAt = nowMs;
                const ang = Math.random() * Math.PI * 2;
                const orb = this.add
                  .image(ringX + Math.cos(ang) * 58, ringY + Math.sin(ang) * 58, 'spark_px')
                  .setTint(Math.random() < 0.5 ? 0xcc5de8 : 0xff4d6d)
                  .setBlendMode(Phaser.BlendModes.ADD)
                  .setScale(Phaser.Math.FloatBetween(0.45, 0.9))
                  .setDepth(50);
                this.tweens.add({
                  targets: orb,
                  x: ringX,
                  y: ringY,
                  alpha: 0,
                  scale: 0.15,
                  duration: 210,
                  onComplete: () => orb.destroy(),
                });
              }
            } else if (elapsed < 780) {
              vis.bossRig.setState('blast_fire');
              if (vis.bossChargeRing && vis.bossChargeRing.visible) {
                // Flare & fade the magic ring as the real demon blast launches out!
                const ring = vis.bossChargeRing;
                vis.bossChargeRing = undefined;
                this.tweens.add({
                  targets: ring,
                  scale: 1.55,
                  alpha: 0,
                  duration: 240,
                  ease: 'Cubic.easeOut',
                  onComplete: () => ring.destroy(),
                });
              }
            } else if (elapsed < 1330) {
              vis.bossRig.setState('blast_recovery');
            } else {
              vis.bossActionKind = 'none';
            }
          }

          if (vis.bossActionKind === 'none') {
            if (vis.bossChargeRing) {
              vis.bossChargeRing.destroy();
              vis.bossChargeRing = undefined;
            }
            vis.bossRig.setState(vis.state === 'walk' || vis.state === 'chase' ? 'walk' : 'idle');
          }

          vis.recoilX = Phaser.Math.Linear(vis.recoilX || 0, 0, 1 - Math.exp(-14 * dt));
          const tf = vis.bossRig.update(dt);
          vis.sprite.setFrame(tf.frameIndex);
          vis.sprite.setFlipX(vis.facing === -1);
          vis.sprite.setScale(tf.scaleX, tf.scaleY);
          vis.sprite.setPosition(nx + tf.offsetX + (vis.recoilX || 0), ny + tf.offsetY);
          vis.sprite.setRotation(tf.rotationRad);
          if (tf.tintHex !== 0xffffff) vis.sprite.setTint(tf.tintHex);
          else vis.sprite.clearTint();

          // Dynamic Ground Shadow right on groundY (depth 20)
          vis.shadow.setPosition(nx + tf.offsetX * 0.4, WORLD_CONFIG.GROUND_Y - 4);
          vis.shadow.setScale(vis.baseShadowScale * tf.shadowScaleX, 1.55);
          vis.shadow.setAlpha(tf.shadowAlpha);

          // Idle dark-purple demon aura particles / Walk footstep dust puffs
          if (vis.bossRig.state === 'idle' && nowMs - (vis.lastAuraAt || 0) > 220) {
            vis.lastAuraAt = nowMs;
            const aura = this.add
              .image(nx + Phaser.Math.Between(-75, 75), ny - Phaser.Math.Between(18, 120), 'spark_px')
              .setTint(Math.random() < 0.5 ? 0x5f3dc4 : 0xae3ec9)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(Phaser.Math.FloatBetween(0.35, 0.7))
              .setAlpha(0.6)
              .setDepth(29);
            this.tweens.add({
              targets: aura,
              y: aura.y - Phaser.Math.Between(36, 70),
              alpha: 0,
              scale: 0.1,
              duration: 560,
              onComplete: () => aura.destroy(),
            });
          } else if (vis.bossRig.state === 'walk' && nowMs - (vis.lastStepDustAt || 0) > 360) {
            vis.lastStepDustAt = nowMs;
            this.spawnDustCloud(nx - vis.facing * 26, ny, -vis.facing);
          }

          // Tightly anchored name & HP bar directly above Boss's horns (depth 60)
          vis.nameText.setPosition(nx + tf.offsetX * 0.5, ny - 324);
          vis.hpBg.setPosition(nx + tf.offsetX * 0.5, ny - 306);
          vis.hpTrail.setPosition(nx + tf.offsetX * 0.5 - 60, ny - 306);
          vis.hpBar.setPosition(nx + tf.offsetX * 0.5 - 60, ny - 306);
          continue;
        } else if (isHacLong && this.textures.exists('sheet24_hac_long_ma_de')) {
          // === 24-FRAME ULTRA-SMOOTH WORLD BOSS HẮC LONG MA ĐẾ ANIMATOR ===
          if (vis.sprite.texture.key !== 'sheet24_hac_long_ma_de') {
            vis.sprite.setTexture('sheet24_hac_long_ma_de', 0);
          }
          const baseSc = targetHeight / 320;
          const st = vis.state;
          let seq: number[] = [0, 8, 9, 8];
          let fps = 6.5;
          let offY = Math.sin(nowMs * 0.0045) * 6;
          let tilt = 0;

          if (st === 'dead') {
            seq = [7];
            fps = 1;
            offY = 6;
          } else if (st === 'hit') {
            seq = [6];
            fps = 1;
            tilt = -vis.facing * 6;
          } else if (st === 'dash_rush') {
            seq = [10, 11, 15, 13];
            fps = 13;
            offY = -4;
            tilt = vis.facing * 8;
          } else if (st === 'windup') {
            seq = [16, 17, 12, 16];
            fps = 10;
            offY = -12 + Math.sin(nowMs * 0.02) * 5;
          } else if (st === 'jump_slam') {
            seq = [18, 4, 20, 21, 5];
            fps = 10;
            const cycle = (nowMs * 0.005) % 1;
            offY = cycle < 0.45 ? -Math.sin((cycle / 0.45) * Math.PI) * 95 : 0;
          } else if (st === 'blast') {
            seq = [18, 19, 3, 22, 23];
            fps = 11;
            offY = -8;
          } else if (st === 'attack') {
            seq = [12, 13, 2, 14, 15];
            fps = 13;
            offY = -3;
          } else if (st === 'walk' || st === 'chase') {
            seq = [1, 10, 11, 10];
            fps = 8.5;
            offY = -Math.abs(Math.sin(nowMs * 0.008)) * 9;
            tilt = vis.facing * 4;
          }

          const frameIdx = seq[Math.floor((nowMs / 1000) * fps) % seq.length];
          const breathX = 1 + Math.sin(nowMs * 0.005) * 0.025;
          const breathY = 1 - Math.sin(nowMs * 0.005) * 0.025;

          vis.sprite
            .setFrame(frameIdx)
            .setFlipX(vis.facing === -1)
            .setPosition(nx, ny + offY)
            .setScale(baseSc * breathX, baseSc * breathY)
            .setAngle(tilt);

          vis.shadow
            .setPosition(nx, WORLD_CONFIG.GROUND_Y - 3)
            .setScale(1.65 - Math.min(0.6, Math.abs(offY) * 0.005), 1.45)
            .setAlpha(Math.max(0.22, 0.52 - Math.abs(offY) * 0.003));

          // Live Boss VFX: crimson-purple dragon aura, dash afterimages & Full-Map Meteor/Shockwave FX!
          if ((st === 'dash_rush' || st === 'attack') && nowMs - (vis.lastAuraAt || 0) > 65) {
            vis.lastAuraAt = nowMs;
            const ghost = this.add
              .sprite(nx, ny + offY, 'sheet24_hac_long_ma_de', frameIdx)
              .setOrigin(vis.sprite.originX, vis.sprite.originY)
              .setFlipX(vis.facing === -1)
              .setScale(baseSc, baseSc)
              .setTint(0xff2a5f)
              .setAlpha(0.45)
              .setDepth(27);
            this.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
          } else if ((st === 'blast' || st === 'windup' || st === 'jump_slam') && nowMs - (vis.lastAuraAt || 0) > 130) {
            vis.lastAuraAt = nowMs;
            // Falling crimson-purple dragon meteor / shockwave pillar near player & boss!
            const fxX = st === 'jump_slam' ? nx + Phaser.Math.Between(-420, 420) : this.localX + Phaser.Math.Between(-160, 160);
            const fxStartY = st === 'jump_slam' ? WORLD_CONFIG.GROUND_Y : WORLD_CONFIG.GROUND_Y - 340;
            const orb = this.add
              .image(fxX, fxStartY, 'spark_px')
              .setTint(Math.random() < 0.5 ? 0xff2a5f : 0xcc5de8)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(st === 'jump_slam' ? 1.8 : 2.2, st === 'jump_slam' ? 5.5 : 2.2)
              .setAlpha(0.88)
              .setDepth(52);
            this.tweens.add({
              targets: orb,
              y: st === 'jump_slam' ? WORLD_CONFIG.GROUND_Y - 120 : WORLD_CONFIG.GROUND_Y - 12,
              alpha: 0,
              scaleX: 3.4,
              duration: st === 'jump_slam' ? 380 : 420,
              onComplete: () => orb.destroy(),
            });
            if (st === 'jump_slam') this.cameras.main.shake(90, 0.006);
          }

          vis.nameText.setPosition(nx, ny - 332);
          vis.hpBg.setPosition(nx, ny - 314);
          vis.hpTrail.setPosition(nx - 60, ny - 314);
          vis.hpBar.setPosition(nx - 60, ny - 314);
          continue;
        } else if (vis.animCtrl) {
          // === UNIFIED 60 FPS NGỌC RỒNG ONLINE MONSTER RIG (7-Frame Articulated / 4-Frame Wingbeat + 3-Phase Attack!) ===
          const tf = vis.animCtrl.update(dt, vis.targetX, vis.targetY, vis.facing, vis.state, WORLD_CONFIG.GROUND_Y);
          vis.sprite.setFrame(tf.frameIndex);
          vis.sprite.setFlipX(vis.facing === -1);
          vis.sprite.setPosition(tf.x, tf.y);
          vis.sprite.setScale(tf.scaleX, tf.scaleY);
          vis.sprite.setAngle(tf.angleDeg);

          vis.shadow.setPosition(tf.shadowX, WORLD_CONFIG.GROUND_Y - 3);
          vis.shadow.setScale(tf.shadowScaleX, isMaTon ? 1.5 : tf.shadowScaleX);
          vis.shadow.setAlpha(tf.shadowAlpha);

          if (tf.triggerStepDust && nowMs - (vis.lastStepDustAt || 0) > 220) {
            vis.lastStepDustAt = nowMs;
            this.spawnDustCloud(tf.x - vis.facing * 16, WORLD_CONFIG.GROUND_Y, -vis.facing);
          }

          // Live high-speed ghost afterimages during Boss Dash Rush!
          if (vis.state === 'dash_rush' && nowMs - (vis.lastAuraAt || 0) > 65) {
            vis.lastAuraAt = nowMs;
            const ghostTint =
              vis.type === 'dt_boss_thanh_phong'
                ? 0x38d9ff
                : vis.type === 'dt_boss_anh_sat'
                  ? 0xcc5de8
                  : vis.type === 'dt_boss_chien_than'
                    ? 0xff3b5c
                    : 0xffa94d;
            const after = this.add
              .sprite(tf.x, tf.y, vis.sprite.texture.key, tf.frameIndex)
              .setOrigin(vis.sprite.originX, vis.sprite.originY)
              .setFlipX(vis.sprite.flipX)
              .setScale(tf.scaleX, tf.scaleY)
              .setTint(ghostTint)
              .setAlpha(0.48)
              .setDepth(27);
            this.tweens.add({ targets: after, alpha: 0, duration: 220, onComplete: () => after.destroy() });
          }

          if (tf.triggerWindupGlint) {
            const glintY = isMaTon ? tf.y - 255 : vis.type === 'huyet_anh_yeu' ? tf.y - 44 : tf.y - targetHeight - 10;
            const glint = this.add
              .text(tf.x, glintY, '!', {
                fontFamily: '"Segoe UI", sans-serif',
                fontSize: isMaTon ? '26px' : '18px',
                fontStyle: 'bold',
                color: '#ff4d6d',
                stroke: '#ffe066',
                strokeThickness: 4,
              })
              .setOrigin(0.5)
              .setDepth(62);
            this.tweens.add({
              targets: glint,
              y: glint.y - 18,
              scale: 1.35,
              alpha: 0,
              duration: 240,
              ease: 'Cubic.easeOut',
              onComplete: () => glint.destroy(),
            });
          }

          if (tf.triggerStrikeVfx) {
            const slashX = tf.x + vis.facing * (isMaTon ? 96 : 44);
            const slashY = isMaTon
              ? tf.y - 115
              : vis.type === 'cu_ma_nham_giap'
                ? tf.y - 72
                : vis.type === 'lang_ma_u_anh'
                  ? tf.y - 50
                  : vis.type === 'huyet_anh_yeu'
                    ? tf.y - 10
                    : tf.y - (vis.type === 'ma_thu' ? 54 : 32);
            const slashKey =
              vis.type === 'huyet_anh_yeu'
                ? 'vfx_huyet_slash'
                : isMaTon || vis.type === 'lang_ma_u_anh' || vis.type === 'cu_ma_nham_giap'
                  ? 'vfx_vanyeu_claw'
                  : 'vfx_claw_slash';
            const slash = this.add
              .image(slashX, slashY, slashKey)
              .setFlipX(vis.facing === -1)
              .setTint(vis.type === 'ma_thu' ? 0xe599f7 : 0xffffff)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(isMaTon ? 1.55 : vis.type === 'cu_ma_nham_giap' ? 1.25 : vis.type === 'ma_thu' ? 1.1 : 0.8)
              .setDepth(50);
            this.tweens.add({
              targets: slash,
              x: slash.x + vis.facing * (isMaTon ? 44 : 26),
              scale: isMaTon ? 2.0 : 1.15,
              alpha: 0,
              duration: 230,
              ease: 'Cubic.easeOut',
              onComplete: () => slash.destroy(),
            });
          }

          // Continuous rising aura particles for Ma Tôn Vạn Cốt & Cửu Vĩ Hồ Tiên
          if ((isMaTon || isCuuVi) && nowMs - (vis.lastAuraAt || 0) > 160) {
            vis.lastAuraAt = nowMs;
            const aura = this.add
              .image(tf.x + Phaser.Math.Between(-72, 72), tf.y - Phaser.Math.Between(26, 220), 'spark_px')
              .setTint(isCuuVi ? (Math.random() < 0.5 ? 0xffdeeb : 0xffa94d) : Math.random() < 0.5 ? 0x9775fa : 0xcc5de8)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(Phaser.Math.FloatBetween(0.35, 0.78))
              .setAlpha(0.68)
              .setDepth(29);
            this.tweens.add({
              targets: aura,
              y: aura.y - Phaser.Math.Between(42, 85),
              alpha: 0,
              scale: 0.1,
              duration: 540,
              onComplete: () => aura.destroy(),
            });
          }

          const barHalf = isMaTon || isCuuVi ? 60 : 28;
          const labelOff = isMaTon ? 324 : isCuuVi ? 295 : vis.type === 'huyet_anh_yeu' ? 62 : targetHeight + 24;
          const barOff = isMaTon ? 306 : isCuuVi ? 277 : vis.type === 'huyet_anh_yeu' ? 46 : targetHeight + 8;
          vis.nameText.setPosition(tf.x, tf.y - labelOff);
          vis.hpBg.setPosition(tf.x, tf.y - barOff);
          vis.hpTrail.setPosition(tf.x - barHalf, tf.y - barOff);
          vis.hpBar.setPosition(tf.x - barHalf, tf.y - barOff);
          continue;
        }

        const barHalf = isRaidBoss ? 60 : 28;
        vis.shadow.setPosition(nx, ny - 2);
        vis.nameText.setPosition(nx, ny - targetHeight - 24);
        vis.hpBg.setPosition(nx, ny - targetHeight - 8);
        vis.hpTrail.setPosition(nx - barHalf, ny - targetHeight - 8);
        vis.hpBar.setPosition(nx - barHalf, ny - targetHeight - 8);
      }
    }
  }
}
