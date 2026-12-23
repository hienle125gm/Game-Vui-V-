import Phaser from 'phaser';
import {
  AttackBroadcast,
  CLASS_DEFINITIONS,
  DamageEvent,
  DummyState,
  EQUIPMENT_DEFINITIONS,
  MAP_CONFIGS,
  MapId,
  MartialClassId,
  MONSTER_DEFINITIONS,
  MonsterState,
  PlayerState,
  SkillType,
  STAT_UPGRADE_CONFIGS,
  VILLAGE_NPCS,
  WORLD_CONFIG,
  WorldSnapshot,
} from '@shared/types';
import { generateAllGameTextures, preloadGameAssets } from '../graphics/PixelArtGenerator';
import { gameSocket, JoinedData } from '../network/socket';
import { soundFX } from '../audio/SoundFX';

interface PlayerVisual {
  sprite: Phaser.GameObjects.Sprite;
  weaponSprite: Phaser.GameObjects.Image;
  armorAura: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  targetX: number;
  targetY: number;
  mapId: MapId;
  classId: MartialClassId;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  facing: 1 | -1;
  anim: PlayerState['anim'];
  attackUntil: number;
  alive: boolean;
  baseScale: number;
}

interface MonsterVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  targetX: number;
  targetY: number;
  type: MonsterState['type'];
  alive: boolean;
  baseScale: number;
  phaseOffset: number;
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

export type VillageInteractTarget = 'quest' | 'shop' | 'chest';

export interface HudBridge {
  onSelfStateUpdate: (player: PlayerState) => void;
  onCooldownTrigger: (skill: SkillType, cooldownMs: number) => void;
  onMinimapUpdate: (snapshot: WorldSnapshot, selfId: string, currentMap: MapId) => void;
  onMapChanged: (mapId: MapId) => void;
  onInteractNpc: (target: VillageInteractTarget) => void;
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
  private lastMoveSentAt = 0;
  private lastDustAt = 0;
  private lastPortalAt = 0;
  private animClock = 0;

  private forestContainer!: Phaser.GameObjects.Container;
  private villageContainer!: Phaser.GameObjects.Container;
  private questMarkerText!: Phaser.GameObjects.Text;
  private interactHintText!: Phaser.GameObjects.Text;
  private portalSprites: Phaser.GameObjects.Image[] = [];

  private playerVisuals = new Map<string, PlayerVisual>();
  private monsterVisuals = new Map<string, MonsterVisual>();
  private dummyVisuals = new Map<string, DummyVisual>();
  private projectileSprites = new Map<string, { sprite: Phaser.GameObjects.Sprite; classId: MartialClassId; mapId: MapId }>();
  private platforms: Array<{ x: number; y: number; width: number }> = [];
  private fireflies: Array<{ obj: Phaser.GameObjects.Image; baseX: number; baseY: number; speed: number; phase: number }> = [];

  private keys!: {
    A: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    W: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    J: Phaser.Input.Keyboard.Key;
    K: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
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
  }

  public create(): void {
    generateAllGameTextures(this);
    this.buildForestMap();
    this.buildVillageMap();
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
    this.villageContainer.add([portal, portalLabel]);
  }

  private switchActiveMap(mapId: MapId): void {
    this.currentMap = mapId;
    this.forestContainer.setVisible(mapId === 'rung_linh_thu');
    this.villageContainer.setVisible(mapId === 'lang_linh_thu');

    const mapW = MAP_CONFIGS[mapId].width;
    this.cameras.main.setBounds(0, 0, mapW, WORLD_CONFIG.HEIGHT);

    for (const vis of this.monsterVisuals.values()) {
      const show = mapId === 'rung_linh_thu' && vis.alive;
      vis.sprite.setVisible(show);
      vis.shadow.setVisible(show);
      vis.nameText.setVisible(show);
      vis.hpBg.setVisible(show);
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
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT, false),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, false),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP, false),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false),
      J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J, false),
      K: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K, false),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
    };
  }

  private setupNetworkListeners(): void {
    gameSocket.onSnapshot((snapshot) => this.applySnapshot(snapshot));
    gameSocket.onAttacked((event) => this.handleAttackBroadcast(event));
    gameSocket.onDamage((event) => this.handleDamageEvent(event));
    gameSocket.onMonsterDied((data) => this.handleMonsterDied(data));
    gameSocket.onMonsterRespawn((monster) => this.handleMonsterRespawn(monster));
    gameSocket.onLevelUp((data) => this.handleLevelUp(data));
    gameSocket.onClassSwitched((player) => {
      if (player.id === this.selfId) {
        this.selfPlayer = player;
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
        this.selfPlayer = p;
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

      if (vis.classId !== p.classId) {
        vis.classId = p.classId;
        vis.sprite.setTexture(`char_${p.classId}`);
      }

      // Sync visual equipment (weapon + armor outfit)
      vis.equippedWeapon = p.equippedWeapon;
      vis.equippedArmor = p.equippedArmor;
      if (p.equippedWeapon && this.textures.exists(`weapon_${p.equippedWeapon}`)) {
        vis.weaponSprite.setTexture(`weapon_${p.equippedWeapon}`);
      }
      if (p.equippedArmor && EQUIPMENT_DEFINITIONS[p.equippedArmor]) {
        const eq = EQUIPMENT_DEFINITIONS[p.equippedArmor];
        vis.sprite.setTint(eq.tintHex);
        vis.armorAura.setTint(parseInt(eq.color.replace('#', ''), 16));
      } else {
        vis.sprite.clearTint();
      }

      vis.mapId = p.mapId;
      vis.alive = p.alive;
      if (p.id !== this.selfId) {
        vis.targetX = p.x;
        vis.targetY = p.y;
        vis.facing = p.facing;
        vis.anim = p.anim;
      }

      const sameMap = p.mapId === this.currentMap;
      vis.sprite.setVisible(sameMap);
      vis.shadow.setVisible(sameMap);
      vis.nameText.setVisible(sameMap);
      vis.hpBg.setVisible(sameMap);
      vis.hpBar.setVisible(sameMap);
      vis.weaponSprite.setVisible(sameMap && Boolean(p.equippedWeapon) && p.alive);
      vis.armorAura.setVisible(sameMap && Boolean(p.equippedArmor) && p.alive);

      vis.nameText.setText(`${p.name} (Lv.${p.level})`);
      const hpRatio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
      vis.hpBar.width = 56 * hpRatio;
      vis.sprite.setAlpha(p.alive ? 1 : 0.35);
    }

    for (const [id, vis] of this.playerVisuals.entries()) {
      if (!activePlayerIds.has(id)) {
        vis.sprite.destroy();
        vis.weaponSprite.destroy();
        vis.armorAura.destroy();
        vis.shadow.destroy();
        vis.nameText.destroy();
        vis.hpBg.destroy();
        vis.hpBar.destroy();
        this.playerVisuals.delete(id);
      }
    }

    // Sync monsters (only visible in Rừng Linh Thú)
    for (const m of snapshot.monsters) {
      let vis = this.monsterVisuals.get(m.id);
      if (!vis) {
        vis = this.createMonsterVisual(m);
        this.monsterVisuals.set(m.id, vis);
      }

      vis.alive = m.alive;
      vis.targetX = m.x;
      vis.targetY = m.y;

      const show = this.currentMap === 'rung_linh_thu' && m.alive;
      vis.sprite.setVisible(show);
      vis.shadow.setVisible(show);
      vis.nameText.setVisible(show);
      vis.hpBg.setVisible(show);
      vis.hpBar.setVisible(show);

      if (show) {
        vis.sprite.setFlipX(m.facing === -1);
        const hpRatio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
        vis.hpBar.width = 56 * hpRatio;
      }
    }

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

    // Sync glowing projectiles
    const activeProjIds = new Set<string>();
    for (const pr of snapshot.projectiles) {
      activeProjIds.add(pr.id);
      let entry = this.projectileSprites.get(pr.id);
      if (!entry) {
        const sprite = this.add
          .sprite(pr.x, pr.y - 12, `proj_${pr.classId}`)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(16);
        sprite.setScale(pr.classId === 'hoa_linh' ? 0.85 : 0.72);
        entry = { sprite, classId: pr.classId, mapId: pr.mapId };
        this.projectileSprites.set(pr.id, entry);
      }
      const show = pr.mapId === this.currentMap;
      entry.sprite.setVisible(show);
      entry.sprite.setPosition(pr.x, pr.y - 12);
      entry.sprite.setFlipX(pr.facing === -1);

      if (show && Math.random() < 0.65) {
        const trailTint =
          pr.classId === 'phong_anh' ? 0x38d9ff : pr.classId === 'hoa_linh' ? 0xff922b : 0xff4d4f;
        const spark = this.add
          .image(pr.x - pr.facing * 20, pr.y - 12 + Phaser.Math.Between(-12, 12), 'spark_px')
          .setTint(trailTint)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(Phaser.Math.FloatBetween(0.35, 0.7))
          .setDepth(15);
        this.tweens.add({
          targets: spark,
          alpha: 0,
          scale: 0.05,
          duration: 240,
          onComplete: () => spark.destroy(),
        });
      }
    }

    for (const [id, entry] of this.projectileSprites.entries()) {
      if (!activeProjIds.has(id)) {
        if (entry.mapId === this.currentMap) {
          const burstTint =
            entry.classId === 'phong_anh' ? 0x38d9ff : entry.classId === 'hoa_linh' ? 0xffa94d : 0xff595e;
          this.spawnBurstParticles(entry.sprite.x, entry.sprite.y, burstTint, 12);
        }
        entry.sprite.destroy();
        this.projectileSprites.delete(id);
      }
    }

    this.hudBridge.onMinimapUpdate(snapshot, this.selfId, this.currentMap);
  }

  private createPlayerVisual(p: PlayerState): PlayerVisual {
    const shadow = this.add.image(p.x, p.y - 2, 'shadow_ellipse').setScale(0.75).setDepth(7);
    const armorAura = this.add
      .image(p.x, p.y - 44, 'spark_px')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.6)
      .setAlpha(0.32)
      .setDepth(9)
      .setVisible(false);

    const sprite = this.add.sprite(p.x, p.y, `char_${p.classId}`).setOrigin(0.5, 0.96).setDepth(10);
    const baseScale = 98 / Math.max(1, sprite.height);
    sprite.setScale(baseScale);

    const weaponSprite = this.add
      .image(p.x, p.y - 46, 'weapon_sword_thanh_phong')
      .setOrigin(0.25, 0.75)
      .setScale(0.85)
      .setDepth(11)
      .setVisible(false);

    const isSelf = p.id === this.selfId;
    const nameText = this.add
      .text(p.x, p.y - 114, `${p.name} (Lv.${p.level})`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: isSelf ? '#fff3bf' : '#d0ebff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(12);

    const hpBg = this.add.rectangle(p.x, p.y - 98, 58, 7, 0x111111, 0.85).setDepth(12);
    const hpBar = this.add
      .rectangle(p.x - 28, p.y - 98, 56, 5, isSelf ? 0x40c057 : 0x339af0, 1)
      .setOrigin(0, 0.5)
      .setDepth(13);

    return {
      sprite,
      weaponSprite,
      armorAura,
      shadow,
      nameText,
      hpBg,
      hpBar,
      targetX: p.x,
      targetY: p.y,
      mapId: p.mapId,
      classId: p.classId,
      equippedWeapon: p.equippedWeapon,
      equippedArmor: p.equippedArmor,
      facing: p.facing,
      anim: p.anim,
      attackUntil: 0,
      alive: p.alive,
      baseScale,
    };
  }

  private createMonsterVisual(m: MonsterState): MonsterVisual {
    const targetHeight = m.type === 'ma_thu' ? 128 : m.type === 'soi_rung' ? 76 : 54;
    const shadowScale = m.type === 'ma_thu' ? 1.05 : m.type === 'soi_rung' ? 0.9 : 0.65;
    const shadow = this.add.image(m.x, m.y - 2, 'shadow_ellipse').setScale(shadowScale).setDepth(6);
    const sprite = this.add.sprite(m.x, m.y, `mob_${m.type}`).setOrigin(0.5, 0.95).setDepth(8);
    const baseScale = targetHeight / Math.max(1, sprite.height);
    sprite.setScale(baseScale);

    const labelY = targetHeight + 24;
    const barY = targetHeight + 8;

    const nameText = this.add
      .text(m.x, m.y - labelY, m.name, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: m.type === 'ma_thu' ? '#e599f7' : m.type === 'soi_rung' ? '#ffd8a8' : '#b2f2bb',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(11);

    const hpBg = this.add.rectangle(m.x, m.y - barY, 58, 7, 0x111111, 0.85).setDepth(11);
    const hpBar = this.add
      .rectangle(m.x - 28, m.y - barY, 56, 5, 0xfa5252, 1)
      .setOrigin(0, 0.5)
      .setDepth(12);

    return {
      sprite,
      shadow,
      nameText,
      hpBg,
      hpBar,
      targetX: m.x,
      targetY: m.y,
      type: m.type,
      alive: m.alive,
      baseScale,
      phaseOffset: Math.random() * Math.PI * 2,
    };
  }

  private createDummyVisual(d: DummyState): DummyVisual {
    const shadow = this.add.image(d.x, d.y - 2, 'shadow_ellipse').setScale(0.62).setDepth(6);
    const sprite = this.add.sprite(d.x, d.y, 'prop_dummy').setOrigin(0.5, 0.95).setDepth(8);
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

  private handleAttackBroadcast(event: AttackBroadcast): void {
    if (event.mapId !== this.currentMap) return;
    const vis = this.playerVisuals.get(event.playerId);
    if (vis) {
      vis.facing = event.facing;
      vis.anim = event.skill;
      vis.attackUntil = this.time.now + (event.skill === 'punch' ? 240 : 320);

      if (event.classId === 'phong_anh') {
        const ghost = this.add
          .sprite(vis.sprite.x, vis.sprite.y, vis.sprite.texture.key)
          .setOrigin(0.5, 0.96)
          .setScale(vis.baseScale)
          .setFlipX(event.facing === -1)
          .setTint(0x38d9ff)
          .setAlpha(0.55)
          .setDepth(9);
        this.tweens.add({
          targets: ghost,
          x: ghost.x - event.facing * 24,
          alpha: 0,
          duration: 240,
          onComplete: () => ghost.destroy(),
        });
      }
    }

    const skillDef = CLASS_DEFINITIONS[event.classId].skills[event.skill];
    const colorNum = parseInt(skillDef.color.replace('#', ''), 16);

    if (event.skill === 'punch') {
      const vfx = this.add
        .image(event.x + event.facing * 42, event.y - 46, `vfx_punch_${event.classId}`)
        .setFlipX(event.facing === -1)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.45)
        .setDepth(16);

      this.tweens.add({
        targets: vfx,
        x: vfx.x + event.facing * 18,
        scale: 1.05,
        alpha: 0,
        duration: 210,
        ease: 'Cubic.easeOut',
        onComplete: () => vfx.destroy(),
      });
      this.spawnBurstParticles(event.x + event.facing * 44, event.y - 46, colorNum, 8);
    } else {
      const ring = this.add
        .image(event.x + event.facing * 32, event.y - 44, 'spark_px')
        .setTint(colorNum)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.8)
        .setDepth(16);
      this.tweens.add({
        targets: ring,
        scale: 3.4,
        alpha: 0,
        duration: 240,
        onComplete: () => ring.destroy(),
      });
      this.spawnBurstParticles(event.x + event.facing * 30, event.y - 44, colorNum, 12);
    }
  }

  private handleDamageEvent(event: DamageEvent): void {
    if (event.mapId !== this.currentMap) return;

    if (event.targetType === 'monster') {
      const mVis = this.monsterVisuals.get(event.targetId);
      if (mVis && mVis.alive) {
        mVis.sprite.setTintFill(0xffffff);
        this.time.delayedCall(90, () => mVis.sprite.clearTint());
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
        pVis.sprite.setTint(0xff6b6b);
        this.time.delayedCall(120, () => {
          if (pVis.equippedArmor && EQUIPMENT_DEFINITIONS[pVis.equippedArmor]) {
            pVis.sprite.setTint(EQUIPMENT_DEFINITIONS[pVis.equippedArmor].tintHex);
          } else {
            pVis.sprite.clearTint();
          }
        });
      }
    }

    const dmgText = this.add
      .text(event.x + Phaser.Math.Between(-12, 12), event.y - 24, `-${event.amount}`, {
        fontFamily: '"Segoe UI", sans-serif',
        fontSize: event.skill === 'blast' ? '22px' : '18px',
        fontStyle: 'bold',
        color: event.targetType === 'player' ? '#ff6b6b' : event.skill === 'blast' ? '#ffd43b' : '#ff4d4f',
        stroke: '#1a0a00',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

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
    if (this.currentMap !== 'rung_linh_thu') return;
    this.spawnBurstParticles(data.x, data.y - 34, 0xffd43b, 18);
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
    if (this.currentMap !== 'rung_linh_thu') return;
    this.spawnBurstParticles(monster.x, monster.y - 34, 0x69db7c, 14);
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
      .setDepth(22);

    this.tweens.add({
      targets: banner,
      y: banner.y - 54,
      alpha: 0,
      duration: 1700,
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

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.animClock += deltaMs;

    this.updateLocalPlayer(dt);
    this.updateAllVisuals(dt);
    this.updateAmbientEffects();
  }

  private updateAmbientEffects(): void {
    const t = this.animClock * 0.001;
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
      { target: 'shop', x: VILLAGE_NPCS.SHOP_X, label: '[E] Mở Cửa Hàng Thợ Rèn' },
      { target: 'chest', x: VILLAGE_NPCS.CHEST_X, label: '[E] Mở Rương Chứa Đồ' },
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

  private updateLocalPlayer(dt: number): void {
    if (!this.selfPlayer) return;

    const blocked = this.hudBridge.isInputBlocked();
    const classDef = CLASS_DEFINITIONS[this.selfPlayer.classId];
    const effectiveSpeed =
      classDef.speed + (this.selfPlayer.upgrades?.speed || 0) * STAT_UPGRADE_CONFIGS.speed.bonusPerLevel;

    if (this.selfPlayer.alive && !blocked) {
      const left = this.keys.A.isDown || this.keys.LEFT.isDown;
      const right = this.keys.D.isDown || this.keys.RIGHT.isDown;
      const jumpPressed =
        Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
        Phaser.Input.Keyboard.JustDown(this.keys.W) ||
        Phaser.Input.Keyboard.JustDown(this.keys.UP);

      if (left && !right) {
        this.localVx = -effectiveSpeed;
        this.localFacing = -1;
      } else if (right && !left) {
        this.localVx = effectiveSpeed;
        this.localFacing = 1;
      } else {
        this.localVx = 0;
      }

      if (jumpPressed && this.onGround) {
        this.localVy = WORLD_CONFIG.JUMP_VELOCITY;
        this.onGround = false;
        soundFX.playJump();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.J)) {
        this.tryTriggerSkill('punch');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.K)) {
        this.tryTriggerSkill('blast');
      }

      // E interaction with NPCs/Chest in Làng Linh Thú
      const nearby = this.getNearestVillageTarget();
      if (nearby) {
        this.interactHintText.setText(nearby.label).setPosition(nearby.x, WORLD_CONFIG.GROUND_Y - 190).setVisible(true);
        if (Phaser.Input.Keyboard.JustDown(this.keys.E)) {
          this.hudBridge.onInteractNpc(nearby.target);
        }
      } else {
        this.interactHintText.setVisible(false);
      }
    } else {
      this.localVx = 0;
      this.interactHintText.setVisible(false);
    }

    const mapW = MAP_CONFIGS[this.currentMap].width;
    const prevY = this.localY;
    this.localVy += WORLD_CONFIG.GRAVITY * dt;
    this.localX = Math.max(36, Math.min(mapW - 36, this.localX + this.localVx * dt));
    this.localY += this.localVy * dt;

    this.onGround = false;
    if (this.currentMap === 'rung_linh_thu' && this.localVy >= 0) {
      for (const plat of this.platforms) {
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
    }

    // Map portal transition check
    const now = this.time.now;
    if (this.selfPlayer.alive && now - this.lastPortalAt > 800) {
      if (this.currentMap === 'rung_linh_thu' && this.localX <= VILLAGE_NPCS.FOREST_PORTAL_TO_VILLAGE_X + 12) {
        this.lastPortalAt = now;
        gameSocket.changeMap('lang_linh_thu');
      } else if (this.currentMap === 'lang_linh_thu' && this.localX >= VILLAGE_NPCS.PORTAL_TO_FOREST_X - 18) {
        this.lastPortalAt = now;
        gameSocket.changeMap('rung_linh_thu');
      }
    }

    // Running foot dust puff (faster cadence for +35% speed)
    if (this.onGround && Math.abs(this.localVx) > 20 && now - this.lastDustAt > 160) {
      this.lastDustAt = now;
      const dust = this.add
        .image(this.localX - this.localFacing * 14, this.localY - 6, 'spark_px')
        .setTint(0xd8e2dc)
        .setAlpha(0.55)
        .setScale(0.45)
        .setDepth(6);
      this.tweens.add({
        targets: dust,
        y: dust.y - 12,
        x: dust.x - this.localFacing * 10,
        alpha: 0,
        scale: 0.9,
        duration: 240,
        onComplete: () => dust.destroy(),
      });
    }

    const cam = this.cameras.main;
    const targetScrollX = Phaser.Math.Clamp(this.localX - cam.width * 0.5, 0, Math.max(0, mapW - cam.width));
    cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetScrollX, 0.16);

    if (now - this.lastMoveSentAt >= 50) {
      this.lastMoveSentAt = now;
      const moveAnim: 'idle' | 'run' | 'jump' = !this.onGround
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
      });
    }
  }

  public tryTriggerSkill(skill: SkillType): void {
    if (!this.selfPlayer || !this.selfPlayer.alive) return;
    const now = performance.now();
    const skillDef = CLASS_DEFINITIONS[this.selfPlayer.classId].skills[skill];

    if (skill === 'punch') {
      if (now - this.lastPunchClientAt < skillDef.cooldownMs) return;
      this.lastPunchClientAt = now;
      soundFX.playPunch();
    } else {
      if (now - this.lastBlastClientAt < skillDef.cooldownMs) return;
      this.lastBlastClientAt = now;
      soundFX.playBlast();
    }

    this.localAttackAnim = skill;
    this.localAttackUntil = this.time.now + (skill === 'punch' ? 240 : 320);
    this.hudBridge.onCooldownTrigger(skill, skillDef.cooldownMs);
    gameSocket.sendAttack({ skill, facing: this.localFacing });
  }

  private updateAllVisuals(dt: number): void {
    const t = this.animClock * 0.006;

    for (const [id, vis] of this.playerVisuals.entries()) {
      if (vis.mapId !== this.currentMap) continue;

      let x: number;
      let y: number;
      let facing: 1 | -1;
      let state: 'idle' | 'run' | 'jump' | 'punch' | 'blast' | 'dead';

      if (id === this.selfId) {
        x = this.localX;
        y = this.localY;
        facing = this.localFacing;
        if (!vis.alive) {
          state = 'dead';
        } else if (this.time.now < this.localAttackUntil && this.localAttackAnim) {
          state = this.localAttackAnim;
        } else if (!this.onGround) {
          state = 'jump';
        } else if (Math.abs(this.localVx) > 5) {
          state = 'run';
        } else {
          state = 'idle';
        }
      } else {
        const nx = Phaser.Math.Linear(vis.sprite.x, vis.targetX, Math.min(1, dt * 15));
        const ny = Phaser.Math.Linear(vis.shadow.y + 2, vis.targetY, Math.min(1, dt * 15));
        x = nx;
        y = ny;
        facing = vis.facing;
        if (!vis.alive) {
          state = 'dead';
        } else if (this.time.now < vis.attackUntil && (vis.anim === 'punch' || vis.anim === 'blast')) {
          state = vis.anim;
        } else {
          state = vis.anim;
        }
      }

      let offsetX = 0;
      let offsetY = 0;
      let scaleX = vis.baseScale;
      let scaleY = vis.baseScale;
      let angle = 0;
      let weaponSwing = 0;

      if (state === 'dead') {
        angle = -90 * facing;
        offsetY = -12;
      } else if (state === 'punch') {
        offsetX = facing * 14;
        scaleX = vis.baseScale * 1.1;
        scaleY = vis.baseScale * 0.94;
        angle = facing * 7;
        weaponSwing = facing * 52;
      } else if (state === 'blast') {
        offsetX = -facing * 6;
        scaleX = vis.baseScale * 1.08;
        scaleY = vis.baseScale * 0.96;
        angle = -facing * 4;
        weaponSwing = facing * 28;
      } else if (state === 'jump') {
        scaleX = vis.baseScale * 0.94;
        scaleY = vis.baseScale * 1.07;
      } else if (state === 'run') {
        // Faster synchronized run cadence matching +35% speed!
        const stride = Math.sin(t * 3.25);
        offsetY = -Math.abs(stride) * 8;
        angle = facing * (6 + stride * 3.5);
        scaleY = vis.baseScale * (1 + Math.abs(stride) * 0.045);
        weaponSwing = stride * 10;
      } else {
        const breath = Math.sin(t * 0.7);
        scaleY = vis.baseScale * (1 + breath * 0.025);
        scaleX = vis.baseScale * (1 - breath * 0.015);
      }

      vis.sprite.setPosition(x + offsetX, y + offsetY);
      vis.sprite.setFlipX(facing === -1);
      vis.sprite.setScale(scaleX, scaleY);
      vis.sprite.setAngle(angle);

      // Update equipped weapon & armor aura positions
      if (vis.weaponSprite.visible) {
        vis.weaponSprite.setPosition(x + offsetX + facing * 18, y + offsetY - 40);
        vis.weaponSprite.setFlipX(facing === -1);
        vis.weaponSprite.setOrigin(facing === 1 ? 0.2 : 0.8, 0.78);
        vis.weaponSprite.setAngle(weaponSwing);
      }
      if (vis.armorAura.visible) {
        vis.armorAura.setPosition(x + offsetX, y + offsetY - 46);
        vis.armorAura.setScale(2.5 + Math.sin(t * 1.5) * 0.25);
      }

      const shadowY = Math.min(WORLD_CONFIG.GROUND_Y, y);
      const heightAboveGround = Math.max(0, shadowY - y);
      vis.shadow.setPosition(x, shadowY - 2);
      vis.shadow.setScale(Math.max(0.35, 0.75 - heightAboveGround * 0.003));

      vis.nameText.setPosition(x, y - 114);
      vis.hpBg.setPosition(x, y - 98);
      vis.hpBar.setPosition(x - 28, y - 98);
    }

    if (this.currentMap === 'rung_linh_thu') {
      for (const vis of this.monsterVisuals.values()) {
        if (!vis.alive) continue;
        const targetHeight = vis.type === 'ma_thu' ? 128 : vis.type === 'soi_rung' ? 76 : 54;
        const nx = Phaser.Math.Linear(vis.sprite.x, vis.targetX, Math.min(1, dt * 12));
        const ny = vis.targetY;
        const wave = Math.sin(t * (vis.type === 'soi_rung' ? 2.1 : 1.3) + vis.phaseOffset);

        if (vis.type === 'slime') {
          vis.sprite.setScale(vis.baseScale * (1 + wave * 0.07), vis.baseScale * (1 - wave * 0.07));
          vis.sprite.setPosition(nx, ny - Math.max(0, -wave * 8));
        } else if (vis.type === 'soi_rung') {
          vis.sprite.setScale(vis.baseScale, vis.baseScale * (1 + wave * 0.03));
          vis.sprite.setPosition(nx, ny - Math.abs(wave) * 4);
        } else {
          vis.sprite.setScale(vis.baseScale * (1 - wave * 0.02), vis.baseScale * (1 + wave * 0.03));
          vis.sprite.setPosition(nx, ny);
        }

        vis.shadow.setPosition(nx, ny - 2);
        vis.nameText.setPosition(nx, ny - targetHeight - 24);
        vis.hpBg.setPosition(nx, ny - targetHeight - 8);
        vis.hpBar.setPosition(nx - 28, ny - targetHeight - 8);
      }
    }
  }
}
