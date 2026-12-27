import {
  AdminActionType,
  AttackBroadcast,
  AttackPayload,
  ChatMessage,
  CLASS_DEFINITIONS,
  COMBAT_CONFIG,
  COSTUME_DEFINITIONS,
  DamageEvent,
  DiscipleMode,
  DiscipleState,
  DoanhTraiLobbyInfo,
  DummyState,
  ENHANCE_LEVEL_CONFIGS,
  ENHANCE_MATERIALS,
  EnhanceMaterialId,
  EQUIPMENT_DEFINITIONS,
  EquipSlot,
  EVENT_ITEM_DEFINITIONS,
  getDiscipleExpRequired,
  getDiscipleRankTitle,
  getEnhanceBonusMultiplier,
  getLevelBreakthroughCost,
  getSkillCooldownMultiplier,
  getSkillDamageMultiplier,
  getUpgradeCost,
  JoinPayload,
  LeaderboardPayload,
  MAP_CONFIGS,
  MAP_UNLOCK_REQUIREMENTS,
  MapId,
  MartialClassId,
  MONSTER_DEFINITIONS,
  MonsterState,
  MonsterTypeId,
  MOUNT_DEFINITIONS,
  MovePayload,
  PlayerQuestProgress,
  PlayerState,
  ProjectileState,
  QUEST_DEFINITIONS,
  SKILL_BOOK_COSTS,
  SKILL_MAX_LEVEL,
  SkillType,
  SocialInvitePayload,
  STAT_UPGRADE_CONFIGS,
  StatUpgradeType,
  TradeSessionView,
  VILLAGE_NPCS,
  WORLD_CONFIG,
  WorldSnapshot,
} from '../../shared/types';
import { THAN_TIEN_DAO_CONFIG } from '../../shared/thanTienDaoConfig';

import { accountStore, ENABLE_ADMIN_TEST } from './accountStore';

interface ServerPlayer extends PlayerState {
  accountUsername?: string;
  lastPunchAt: number;
  lastBlastAt: number;
  lastTacticalAt: number;
  lastUltimateAt: number;
  lastFinisherAt: number;
  lastCombatAt: number;
  lastMoveAt: number;
  respawnAt?: number;
  attackAnimUntil: number;
  comboStep: 1 | 2 | 3;
  comboExpiresAt: number;
  invulnUntil: number;
  discipleLastAttackAt?: number;
  discipleLastHealAt?: number;
  discipleAnimUntil?: number;
}

interface ServerMonster extends MonsterState {
  patrolDir: 1 | -1;
  patrolTimer: number;
  lastAttackAt: number;
  lastBlastAt: number;
  actionAnimUntil: number;
  hitStunUntil: number;
  aggroTargetId?: string;
  aggroExpiresAt: number;
  lastDamagedAt: number;
  contributors: Map<string, number>;
  damageByPlayer?: Map<string, number>;
}

interface ServerDummy extends DummyState {
  lastHitAt: number;
}

interface ServerProjectile extends ProjectileState {
  damage: number;
  maxDistance: number;
  traveled: number;
  splashRadius: number;
  hitIds: Set<string>;
}

export interface GameWorldCallbacks {
  onWorldSnapshot: (snapshot: WorldSnapshot) => void;
  onAttack: (event: AttackBroadcast) => void;
  onDamage: (event: DamageEvent) => void;
  onMonsterDied: (data: {
    monsterId: string;
    x: number;
    y: number;
    killerName: string;
    exp: number;
    gold: number;
  }) => void;
  onMonsterRespawn: (monster: MonsterState) => void;
  onPlayerLevelUp: (data: { playerId: string; mapId: MapId; name: string; level: number; x: number; y: number }) => void;
  onSkillUpgraded: (data: { playerId: string; mapId: MapId; skillName: string; skillLevel: number; x: number; y: number }) => void;
  onChat: (msg: ChatMessage) => void;
  onSocialInvite?: (targetSocketId: string, invite: SocialInvitePayload) => void;
  onTradeUpdate?: (targetSocketId: string, view: TradeSessionView) => void;
  onTradeClosed?: (targetSocketId: string, reason: string) => void;
}

interface ActiveTrade {
  id: string;
  aId: string;
  bId: string;
  aGold: number;
  bGold: number;
  aItemIndices: number[];
  bItemIndices: number[];
  aConfirmed: boolean;
  bConfirmed: boolean;
}

const MONSTER_SPAWNS: Array<{ type: MonsterTypeId; mapId: MapId; x: number; y?: number }> = [
  // 6 Slime (Rừng Linh Thú)
  { type: 'slime', mapId: 'rung_linh_thu', x: 460 },
  { type: 'slime', mapId: 'rung_linh_thu', x: 600 },
  { type: 'slime', mapId: 'rung_linh_thu', x: 740 },
  { type: 'slime', mapId: 'rung_linh_thu', x: 880 },
  { type: 'slime', mapId: 'rung_linh_thu', x: 1020 },
  { type: 'slime', mapId: 'rung_linh_thu', x: 1150 },
  // 5 Sói Rừng
  { type: 'soi_rung', mapId: 'rung_linh_thu', x: 1290 },
  { type: 'soi_rung', mapId: 'rung_linh_thu', x: 1420 },
  { type: 'soi_rung', mapId: 'rung_linh_thu', x: 1550 },
  { type: 'soi_rung', mapId: 'rung_linh_thu', x: 1680 },
  { type: 'soi_rung', mapId: 'rung_linh_thu', x: 1810 },
  // 4 Ma Thú
  { type: 'ma_thu', mapId: 'rung_linh_thu', x: 1940 },
  { type: 'ma_thu', mapId: 'rung_linh_thu', x: 2040 },
  { type: 'ma_thu', mapId: 'rung_linh_thu', x: 2130 },
  { type: 'ma_thu', mapId: 'rung_linh_thu', x: 2210 },
  // CẤM ĐỊA VẠN YÊU (Map giữa Rừng Linh Thú và Cấm Địa Ma Thú!)
  { type: 'lang_ma_u_anh', mapId: 'cam_dia_van_yeu', x: 460 },
  { type: 'lang_ma_u_anh', mapId: 'cam_dia_van_yeu', x: 670 },
  { type: 'cu_ma_nham_giap', mapId: 'cam_dia_van_yeu', x: 930 },
  { type: 'cu_ma_nham_giap', mapId: 'cam_dia_van_yeu', x: 1180 },
  { type: 'huyet_anh_yeu', mapId: 'cam_dia_van_yeu', x: 1360 },
  { type: 'huyet_anh_yeu', mapId: 'cam_dia_van_yeu', x: 1540 },
  { type: 'ma_ton_van_cot', mapId: 'cam_dia_van_yeu', x: 1840 },
  // WORLD RAID BOSS: ĐẠI MA VƯƠNG (Cấm Địa Ma Thú, xRatio = 0.68 -> 1224)
  { type: 'dai_ma_vuong', mapId: 'cam_dia_ma_thu', x: 1224 },
  // SIÊU BOSS NHẬN TIỂU SƯ ĐỆ: HẮC SÁT MA TÔN (Vô Ảnh Ma Cốc — bên trái Làng Linh Thú!)
  { type: 'hac_sat_ma_ton', mapId: 'vo_anh_ma_coc', x: 680 },
  // THẦN TIÊN ĐẢO (Data-driven spawns across Zones B, C, D, E)
  ...THAN_TIEN_DAO_CONFIG.SPAWNS.map((s) => ({
    type: s.type,
    mapId: THAN_TIEN_DAO_CONFIG.MAP_ID as MapId,
    x: s.x,
    y: s.y,
  })),
];

export class GameWorld {
  private players = new Map<string, ServerPlayer>();
  private monsters = new Map<string, ServerMonster>();
  private dummies = new Map<string, ServerDummy>();
  private projectiles = new Map<string, ServerProjectile>();
  private chatHistory: ChatMessage[] = [];
  private nextProjectileId = 1;
  private nextChatId = 1;
  private lastTickAt = Date.now();
  private tickTimer: NodeJS.Timeout | null = null;

  // Doanh Trại Thí Luyện (4-Map Co-op Daily Dungeon) state
  private dtLobbyMembers: string[] = [];
  private dtActiveRun = false;
  private dtRunMembers = new Set<string>();
  private dtRunStartedAt = 0;
  private dtRunEndsAt = 0;
  private dtBoss3ClonesSpawned = new Set<number>();
  private dtStageCleared = new Set<string>();
  private dtNextMobSeq = 1;
  private activeTrades = new Map<string, ActiveTrade>();
  private playerTradeId = new Map<string, string>();
  private nextTradeSeq = 1;
  private duelReturnPoint = new Map<string, { mapId: MapId; x: number; y: number }>();
  private nextWorldBossAt = Date.now() + (20 + Math.random() * 10) * 60 * 1000;
  private worldBossSeq = 1;

  constructor(private callbacks: GameWorldCallbacks) {
    this.initMonsters();
    this.initDummies();
    this.pushSystemMessage('Chào mừng đến với Võ Hiệp Online! Đi sang trái cổng Rừng Linh Thú để vào Làng Linh Thú (Khu an toàn).');
  }

  private initMonsters(): void {
    MONSTER_SPAWNS.forEach((spawn, index) => {
      const def = MONSTER_DEFINITIONS[spawn.type];
      const id = `${spawn.type}_${index + 1}`;
      this.monsters.set(id, {
        id,
        mapId: spawn.mapId,
        type: spawn.type,
        name: def.name,
        x: spawn.x,
        y:
          typeof spawn.y === 'number'
            ? spawn.y
            : spawn.type === 'huyet_anh_yeu'
              ? WORLD_CONFIG.GROUND_Y - 125
              : spawn.type === 'tinh_linh_may'
                ? WORLD_CONFIG.GROUND_Y - 150
                : spawn.type === 'tien_nu_hoa_dao'
                  ? WORLD_CONFIG.GROUND_Y - 160
                  : WORLD_CONFIG.GROUND_Y,
        spawnX: spawn.x,
        facing: -1,
        hp: def.maxHp,
        maxHp: def.maxHp,
        alive: true,
        state: 'walk',
        bossPhase:
          spawn.type === 'ma_ton_van_cot' || spawn.type === 'cuu_vi_ho_tien' || spawn.type === 'hac_sat_ma_ton'
            ? 1
            : undefined,
        patrolDir: index % 2 === 0 ? 1 : -1,
        patrolTimer: 900 + Math.random() * 1400,
        lastAttackAt: 0,
        lastBlastAt: 0,
        actionAnimUntil: 0,
        hitStunUntil: 0,
        aggroExpiresAt: 0,
        lastDamagedAt: 0,
        contributors: new Map(),
      });
    });
  }

  private initDummies(): void {
    VILLAGE_NPCS.DUMMY_POSITIONS.forEach((x, idx) => {
      const id = `dummy_${idx + 1}`;
      this.dummies.set(id, {
        id,
        name: `Bù Nhìn ${idx + 1}`,
        x,
        y: WORLD_CONFIG.GROUND_Y,
        hp: 500,
        maxHp: 500,
        lastHitAt: 0,
      });
    });
  }

  public start(): void {
    if (this.tickTimer) return;
    this.lastTickAt = Date.now();
    this.tickTimer = setInterval(() => this.tick(), WORLD_CONFIG.SERVER_TICK_MS);
  }

  public stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  public getChatHistory(): ChatMessage[] {
    return this.chatHistory.slice(-30);
  }

  private serializePlayer(p: ServerPlayer): PlayerState {
    return {
      id: p.id,
      name: p.name,
      classId: p.classId,
      mapId: p.mapId,
      x: Math.round(p.x),
      y: Math.round(p.y),
      vx: Math.round(p.vx),
      vy: Math.round(p.vy),
      facing: p.facing,
      hp: p.hp,
      maxHp: p.maxHp,
      mp: Math.round(p.mp),
      maxMp: p.maxMp,
      charging: p.charging,
      level: p.level,
      exp: p.exp,
      expToNext: p.expToNext,
      availableExp: p.availableExp,
      upgrades: { ...p.upgrades },
      skillLevels: { ...p.skillLevels },
      gold: p.gold,
      gems: p.gems,
      isAdmin: p.isAdmin,
      godMode: p.godMode,
      equippedWeapon: p.equippedWeapon,
      equippedArmor: p.equippedArmor,
      equippedPants: p.equippedPants,
      equippedHead: p.equippedHead,
      equippedCostume: p.equippedCostume,
      unlockedCostumes: [...p.unlockedCostumes],
      equippedMount: p.equippedMount,
      unlockedMounts: [...p.unlockedMounts],
      isMounted: p.isMounted,
      mountState: p.mountState,
      inventory: [...p.inventory],
      chest: [...p.chest],
      eventItems: { ...(p.eventItems || {}) },
      bonusEventHp: p.bonusEventHp || 0,
      bonusEventAtk: p.bonusEventAtk || 0,
      buffAtkUntil: p.buffAtkUntil,
      shieldUntil: p.shieldUntil,
      lastDoanhTraiDate: p.lastDoanhTraiDate,
      bestDoanhTraiSec: p.bestDoanhTraiSec,
      doanhTraiClears: p.doanhTraiClears || 0,
      combatPower: this.computeCombatPower(p),
      friends: [...(p.friends || [])],
      duelOpponentId: p.duelOpponentId || null,
      disciple: p.disciple ? { ...p.disciple } : null,
      enhanceLevels: { ...(p.enhanceLevels || {}) },
      enhanceMaterials: { ...(p.enhanceMaterials || {}) },
      quests: JSON.parse(JSON.stringify(p.quests)),
      alive: p.alive,
      anim: p.anim,
    };
  }

  private getTodayDateStr(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private isDoanhTraiMap(mapId: MapId): mapId is 'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4' {
    return mapId === 'dt_map1' || mapId === 'dt_map2' || mapId === 'dt_map3' || mapId === 'dt_map4';
  }

  private getDoanhTraiInfo(): DoanhTraiLobbyInfo {
    this.dtLobbyMembers = this.dtLobbyMembers.filter((id) => this.players.has(id));
    const members = this.dtLobbyMembers
      .map((id) => this.players.get(id))
      .filter((p): p is ServerPlayer => Boolean(p))
      .map((p) => ({ id: p.id, name: p.name, classId: p.classId, level: p.level }));

    const remainingMobs: Record<'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4', number> = {
      dt_map1: 0,
      dt_map2: 0,
      dt_map3: 0,
      dt_map4: 0,
    };
    for (const m of this.monsters.values()) {
      if (m.alive && this.isDoanhTraiMap(m.mapId)) {
        remainingMobs[m.mapId] += 1;
      }
    }
    const stageUnlocked: Record<'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4', boolean> = {
      dt_map1: this.dtActiveRun && remainingMobs.dt_map1 === 0,
      dt_map2: this.dtActiveRun && remainingMobs.dt_map2 === 0,
      dt_map3: this.dtActiveRun && remainingMobs.dt_map3 === 0,
      dt_map4: this.dtActiveRun && remainingMobs.dt_map4 === 0,
    };
    const currentStage: 1 | 2 | 3 | 4 = !stageUnlocked.dt_map1
      ? 1
      : !stageUnlocked.dt_map2
        ? 2
        : !stageUnlocked.dt_map3
          ? 3
          : 4;
    return {
      leaderId: members[0]?.id ?? null,
      leaderName: members[0]?.name ?? null,
      members,
      activeRun: this.dtActiveRun,
      currentStage,
      stageUnlocked,
      remainingMobs,
      endsAt: this.dtRunEndsAt,
      todayDate: this.getTodayDateStr(),
    };
  }

  public getLeaderboard(): LeaderboardPayload {
    const mapByName = new Map<string, LeaderboardPayload['topPower'][number]>();
    for (const e of accountStore.getLeaderboardEntries()) {
      mapByName.set(e.name, { ...e });
    }
    for (const p of this.players.values()) {
      mapByName.set(p.name, {
        name: p.name,
        classId: p.classId,
        level: p.level,
        bestDoanhTraiSec: p.bestDoanhTraiSec,
        doanhTraiClears: p.doanhTraiClears || 0,
        combatPower: this.computeCombatPower(p),
      });
    }
    const all = Array.from(mapByName.values());
    const topSpeedrun = all
      .filter((e) => typeof e.bestDoanhTraiSec === 'number' && e.bestDoanhTraiSec > 0)
      .sort((a, b) => (a.bestDoanhTraiSec || 99999) - (b.bestDoanhTraiSec || 99999))
      .slice(0, 10);
    const topPower = [...all].sort((a, b) => b.combatPower - a.combatPower).slice(0, 10);
    return { topSpeedrun, topPower, todayDate: this.getTodayDateStr() };
  }

  private computeCombatPower(p: ServerPlayer): number {
    const atk = this.computeGearAtk(p) + p.upgrades.punch * 4 + p.upgrades.blast * 6;
    const skillPts = ((p.skillLevels?.punch || 1) + (p.skillLevels?.blast || 1)) * 85;
    return Math.round(p.level * 120 + p.maxHp * 0.5 + atk * 16 + skillPts);
  }

  public getSnapshot(): WorldSnapshot {
    return {
      players: Array.from(this.players.values()).map((p) => this.serializePlayer(p)),
      monsters: Array.from(this.monsters.values()).map((m) => ({
        id: m.id,
        mapId: m.mapId,
        type: m.type,
        name: m.name,
        x: Math.round(m.x),
        y: Math.round(m.y),
        spawnX: m.spawnX,
        facing: m.facing,
        hp: m.hp,
        maxHp: m.maxHp,
        alive: m.alive,
        state: m.state,
        bossPhase: m.bossPhase,
        skillTargetX: m.skillTargetX,
        respawnAt: m.respawnAt,
      })),
      dummies: Array.from(this.dummies.values()).map((d) => ({
        id: d.id,
        name: d.name,
        x: d.x,
        y: d.y,
        hp: d.hp,
        maxHp: d.maxHp,
      })),
      projectiles: Array.from(this.projectiles.values()).map((pr) => ({
        id: pr.id,
        ownerId: pr.ownerId,
        isBossProjectile: pr.isBossProjectile,
        projStyle: pr.projStyle,
        mapId: pr.mapId,
        classId: pr.classId,
        skillLevel: pr.skillLevel,
        x: Math.round(pr.x),
        y: Math.round(pr.y),
        vx: Math.round(pr.vx),
        vy: Math.round(pr.vy),
        facing: pr.facing,
        color: pr.color,
      })),
      doanhTrai: this.getDoanhTraiInfo(),
      serverTime: Date.now(),
    };
  }

  private getEquippedItems(p: ServerPlayer) {
    return [p.equippedWeapon, p.equippedArmor, p.equippedPants, p.equippedHead]
      .map((id) => (id ? EQUIPMENT_DEFINITIONS[id] : null))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }

  private computeMaxHp(p: ServerPlayer): number {
    const baseHp = CLASS_DEFINITIONS[p.classId].maxHp;
    const lvHp = (p.level - 1) * 25;
    const upgHp = p.upgrades.hp * STAT_UPGRADE_CONFIGS.hp.bonusPerLevel;
    const gearHp = this.getEquippedItems(p).reduce(
      (sum, it) => sum + Math.round((it.bonusHp || 0) * getEnhanceBonusMultiplier(p.enhanceLevels?.[it.slot] || 0)),
      0
    );
    const costumeHp = p.equippedCostume && COSTUME_DEFINITIONS[p.equippedCostume] ? COSTUME_DEFINITIONS[p.equippedCostume].bonusHp : 0;
    const mountHp = p.equippedMount && MOUNT_DEFINITIONS[p.equippedMount]?.bonusHp ? MOUNT_DEFINITIONS[p.equippedMount].bonusHp! : 0;
    const raw = baseHp + lvHp + upgHp + gearHp + costumeHp + mountHp + (p.bonusEventHp || 0);
    const discipleMult = p.disciple && p.disciple.mode !== 'rest' ? 1.1 : 1.0;
    return Math.round(raw * discipleMult);
  }

  private computeSpeed(p: ServerPlayer): number {
    const baseSpd = CLASS_DEFINITIONS[p.classId].speed;
    const upgSpd = p.upgrades.speed * STAT_UPGRADE_CONFIGS.speed.bonusPerLevel;
    const gearSpd = this.getEquippedItems(p).reduce((sum, it) => sum + (it.bonusSpeed || 0), 0);
    const costumeSpd = p.equippedCostume && COSTUME_DEFINITIONS[p.equippedCostume] ? COSTUME_DEFINITIONS[p.equippedCostume].bonusSpeed : 0;
    const buffMult = p.buffAtkUntil && Date.now() < p.buffAtkUntil ? 1.25 : 1.0;
    return Math.round((baseSpd + upgSpd + gearSpd + costumeSpd) * buffMult);
  }

  private computeDefense(p: ServerPlayer): number {
    return this.getEquippedItems(p).reduce(
      (sum, it) => sum + Math.round((it.bonusDef || 0) * getEnhanceBonusMultiplier(p.enhanceLevels?.[it.slot] || 0)),
      0
    );
  }

  private computeGearAtk(p: ServerPlayer): number {
    const gearAtk = this.getEquippedItems(p).reduce(
      (sum, it) => sum + Math.round((it.bonusAtk || 0) * getEnhanceBonusMultiplier(p.enhanceLevels?.[it.slot] || 0)),
      0
    );
    const costumeAtk = p.equippedCostume && COSTUME_DEFINITIONS[p.equippedCostume] ? COSTUME_DEFINITIONS[p.equippedCostume].bonusAtk : 0;
    const mountAtk = p.equippedMount && MOUNT_DEFINITIONS[p.equippedMount]?.bonusAtk ? MOUNT_DEFINITIONS[p.equippedMount].bonusAtk! : 0;
    const raw = gearAtk + costumeAtk + mountAtk + (p.bonusEventAtk || 0);
    const discipleBonus = p.disciple && p.disciple.mode !== 'rest' ? Math.round(raw * 0.1 + p.disciple.level * 1.5) : 0;
    return raw + discipleBonus;
  }

  private computeMaxMp(p: ServerPlayer): number {
    return COMBAT_CONFIG.BASE_MAX_MP + (p.level - 1) * 12;
  }

  private persistPlayer(p: ServerPlayer): void {
    if (!p.accountUsername) return;
    accountStore.updateCharacter(p.accountUsername, {
      name: p.name,
      classId: p.classId,
      level: p.level,
      exp: p.exp,
      availableExp: p.availableExp,
      gold: p.gold,
      gems: p.gems,
      upgrades: { ...p.upgrades },
      skillLevels: { ...p.skillLevels },
      equippedWeapon: p.equippedWeapon,
      equippedArmor: p.equippedArmor,
      equippedPants: p.equippedPants,
      equippedHead: p.equippedHead,
      equippedCostume: p.equippedCostume,
      unlockedCostumes: [...p.unlockedCostumes],
      equippedMount: p.equippedMount,
      unlockedMounts: [...p.unlockedMounts],
      inventory: [...p.inventory],
      chest: [...p.chest],
      eventItems: { ...(p.eventItems || {}) },
      bonusEventHp: p.bonusEventHp || 0,
      bonusEventAtk: p.bonusEventAtk || 0,
      lastDoanhTraiDate: p.lastDoanhTraiDate,
      bestDoanhTraiSec: p.bestDoanhTraiSec,
      doanhTraiClears: p.doanhTraiClears || 0,
      combatPower: this.computeCombatPower(p),
      friends: [...(p.friends || [])],
      disciple: p.disciple ? { ...p.disciple } : null,
      enhanceLevels: { ...(p.enhanceLevels || {}) },
      enhanceMaterials: { ...(p.enhanceMaterials || {}) },
      quests: JSON.parse(JSON.stringify(p.quests)),
    });
  }

  public addPlayer(socketId: string, payload: JoinPayload): PlayerState {
    const accountData = payload.accountUsername ? accountStore.getCharacter(payload.accountUsername) : null;
    const classId: MartialClassId =
      accountData?.classId && CLASS_DEFINITIONS[accountData.classId]
        ? accountData.classId
        : payload.classId && CLASS_DEFINITIONS[payload.classId]
          ? payload.classId
          : 'thiet_quyen';
    const def = CLASS_DEFINITIONS[classId];
    const cleanName = accountData ? accountData.name : this.sanitizeName(payload.name, def.name);
    const now = Date.now();

    const validItem = (id: unknown): id is string => typeof id === 'string' && Boolean(EQUIPMENT_DEFINITIONS[id]);
    const savedInventory = accountData
      ? accountData.inventory.filter(validItem)
      : Array.isArray(payload.savedInventory)
        ? payload.savedInventory.filter(validItem).slice(0, 24)
        : [];
    const savedChest = accountData
      ? accountData.chest.filter(validItem)
      : Array.isArray(payload.savedChest)
        ? payload.savedChest.filter(validItem).slice(0, 24)
        : [];
    const savedWeapon = accountData
      ? validItem(accountData.equippedWeapon)
        ? accountData.equippedWeapon
        : null
      : validItem(payload.savedWeapon)
        ? payload.savedWeapon
        : null;
    const savedArmor = accountData
      ? validItem(accountData.equippedArmor)
        ? accountData.equippedArmor
        : null
      : validItem(payload.savedArmor)
        ? payload.savedArmor
        : null;
    const savedPants = accountData
      ? validItem(accountData.equippedPants)
        ? accountData.equippedPants
        : null
      : validItem(payload.savedPants)
        ? payload.savedPants
        : null;
    const savedHead = accountData
      ? validItem(accountData.equippedHead)
        ? accountData.equippedHead
        : null
      : validItem(payload.savedHead)
        ? payload.savedHead
        : null;
    const clampSkillLv = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.floor(n))) : 1;
    };
    const savedSkills = accountData
      ? {
          punch: clampSkillLv(accountData.skillLevels?.punch),
          blast: clampSkillLv(accountData.skillLevels?.blast),
        }
      : {
          punch: clampSkillLv(payload.savedSkillLevels?.punch),
          blast: clampSkillLv(payload.savedSkillLevels?.blast),
        };

    const initialQuests: Record<string, PlayerQuestProgress> = {};
    for (const q of QUEST_DEFINITIONS) {
      initialQuests[q.id] = accountData?.quests?.[q.id]
        ? { ...accountData.quests[q.id] }
        : { questId: q.id, status: 'available', progress: 0 };
    }

    const startLv = accountData ? Math.max(1, accountData.level) : 1;
    const isAdmin = accountStore.isAdminAccount(payload.accountUsername);
    const validCostume = (id: unknown): id is string => typeof id === 'string' && Boolean(COSTUME_DEFINITIONS[id]);
    const unlockedCostumes = accountData
      ? (accountData.unlockedCostumes || []).filter(validCostume)
      : Array.isArray(payload.savedUnlockedCostumes)
        ? payload.savedUnlockedCostumes.filter(validCostume)
        : [];
    const equippedCostume = accountData
      ? validCostume(accountData.equippedCostume)
        ? accountData.equippedCostume
        : null
      : validCostume(payload.savedCostume) && unlockedCostumes.includes(payload.savedCostume)
        ? payload.savedCostume
        : null;

    const validMount = (id: unknown): id is string => typeof id === 'string' && Boolean(MOUNT_DEFINITIONS[id]);
    const rawUnlockedMounts = accountData?.unlockedMounts || payload.savedUnlockedMounts || ['mount_hac_tien'];
    const unlockedMounts = Array.from(new Set(['mount_hac_tien', ...rawUnlockedMounts.filter(validMount)]));
    const equippedMount = accountData
      ? accountData.equippedMount === null
        ? null
        : validMount(accountData.equippedMount)
          ? accountData.equippedMount
          : 'mount_hac_tien'
      : payload.savedMount === null
        ? null
        : validMount(payload.savedMount)
          ? payload.savedMount
          : 'mount_hac_tien';

    const player: ServerPlayer = {
      id: socketId,
      accountUsername: accountData ? payload.accountUsername : undefined,
      name: cleanName,
      classId,
      mapId: 'rung_linh_thu',
      x: WORLD_CONFIG.SPAWN_X + Math.floor(Math.random() * 60 - 30),
      y: WORLD_CONFIG.GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      mp: COMBAT_CONFIG.BASE_MAX_MP,
      maxMp: COMBAT_CONFIG.BASE_MAX_MP,
      charging: false,
      level: startLv,
      exp: accountData ? accountData.exp : 0,
      expToNext: getLevelBreakthroughCost(startLv),
      availableExp: accountData ? accountData.availableExp : 0,
      upgrades: accountData
        ? { ...accountData.upgrades }
        : { hp: 0, punch: 0, blast: 0, speed: 0 },
      skillLevels: savedSkills,
      gold: accountData ? accountData.gold : 0,
      gems: accountData ? accountData.gems || 0 : 0,
      isAdmin,
      godMode: isAdmin,
      equippedWeapon: savedWeapon,
      equippedArmor: savedArmor,
      equippedPants: savedPants,
      equippedHead: savedHead,
      equippedCostume,
      unlockedCostumes,
      equippedMount,
      unlockedMounts,
      isMounted: false,
      mountState: 'idle',
      inventory: savedInventory,
      chest: savedChest,
      eventItems: accountData?.eventItems
        ? { ...accountData.eventItems }
        : isAdmin
          ? { evt_dao_tien: 5, evt_long_huyet: 5, evt_ngoc_tu_linh: 5, evt_ho_hoa_chau: 5 }
          : {},
      bonusEventHp: accountData?.bonusEventHp || 0,
      bonusEventAtk: accountData?.bonusEventAtk || 0,
      lastDoanhTraiDate: accountData?.lastDoanhTraiDate,
      bestDoanhTraiSec: accountData?.bestDoanhTraiSec,
      doanhTraiClears: accountData?.doanhTraiClears || 0,
      friends: accountData?.friends ? [...accountData.friends] : [],
      duelOpponentId: null,
      disciple: accountData?.disciple
        ? {
            ...accountData.disciple,
            x: WORLD_CONFIG.SPAWN_X - 58,
            y: WORLD_CONFIG.GROUND_Y,
            anim: 'idle',
          }
        : null,
      enhanceLevels: accountData?.enhanceLevels ? { ...accountData.enhanceLevels } : {},
      enhanceMaterials: accountData?.enhanceMaterials
        ? { ...accountData.enhanceMaterials }
        : isAdmin
          ? { stone_basic: 30, stone_epic: 30, stone_mythic: 30, charm_protect: 20 }
          : { stone_basic: 3, stone_epic: 0, stone_mythic: 0, charm_protect: 0 },
      quests: initialQuests,
      alive: true,
      anim: 'idle',
      lastPunchAt: 0,
      lastBlastAt: 0,
      lastTacticalAt: 0,
      lastUltimateAt: 0,
      lastFinisherAt: 0,
      lastCombatAt: now,
      lastMoveAt: now,
      attackAnimUntil: 0,
      comboStep: 1,
      comboExpiresAt: 0,
      invulnUntil: 0,
    };

    player.maxHp = this.computeMaxHp(player);
    player.hp = player.maxHp;
    player.maxMp = this.computeMaxMp(player);
    player.mp = player.maxMp;

    this.players.set(socketId, player);
    this.pushSystemMessage(`${cleanName} (${def.name} - Lv.${player.level}) đã tiến vào thế giới Võ Hiệp!`);
    if (player.disciple) {
      player.disciple.x = player.x - player.facing * 58;
      player.disciple.y = player.y;
      player.disciple.facing = player.facing;
    }

    return this.serializePlayer(player);
  }

  public removePlayer(socketId: string): void {
    const existing = this.players.get(socketId);
    if (!existing) return;
    this.endDuelIfActive(socketId, `${existing.name} đã rời trận Solo.`);
    this.cancelTrade(socketId, `${existing.name} đã ngắt kết nối.`);
    this.dtLobbyMembers = this.dtLobbyMembers.filter((id) => id !== socketId);
    this.dtRunMembers.delete(socketId);
    this.persistPlayer(existing);
    this.players.delete(socketId);
    this.pushSystemMessage(`${existing.name} đã rời khỏi trò chơi.`);
  }

  // === SOCIAL INTERACTION: KẾT BẠN, SOLO 1v1 (PvP), GIAO DỊCH (TRADE) ===
  public sendSocialInvite(
    fromId: string,
    targetId: string,
    type: 'friend' | 'duel' | 'trade'
  ): { ok: boolean; reason?: string } {
    const from = this.players.get(fromId);
    const target = this.players.get(targetId);
    if (!from || !target || fromId === targetId) {
      return { ok: false, reason: 'Không tìm thấy người chơi này!' };
    }
    if (type === 'friend') {
      if ((from.friends || []).includes(target.name)) {
        return { ok: false, reason: `Bạn và ${target.name} đã là bạn bè rồi!` };
      }
    } else if (type === 'duel') {
      if (from.mapId !== target.mapId) {
        return { ok: false, reason: 'Cả hai phải ở cùng một bản đồ mới có thể Solo!' };
      }
      if (from.duelOpponentId || target.duelOpponentId) {
        return { ok: false, reason: 'Một trong hai người đang trong trận Solo khác!' };
      }
    } else if (type === 'trade') {
      if (from.mapId !== target.mapId) {
        return { ok: false, reason: 'Cả hai phải đứng cùng bản đồ để Giao Dịch!' };
      }
      if (this.playerTradeId.has(fromId) || this.playerTradeId.has(targetId)) {
        return { ok: false, reason: 'Một trong hai người đang giao dịch với người khác!' };
      }
    }
    this.callbacks.onSocialInvite?.(targetId, {
      type,
      fromId: from.id,
      fromName: from.name,
      fromLevel: from.level,
      fromClass: from.classId,
    });
    return { ok: true };
  }

  public respondSocialInvite(
    socketId: string,
    fromId: string,
    type: 'friend' | 'duel' | 'trade',
    accept: boolean
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const me = this.players.get(socketId);
    const other = this.players.get(fromId);
    if (!me || !other) return { ok: false, reason: 'Người chơi kia không còn trực tuyến.' };

    if (!accept) {
      const label = type === 'friend' ? 'kết bạn' : type === 'duel' ? 'thách đấu Solo' : 'giao dịch';
      this.pushSystemMessage(`${me.name} đã từ chối lời mời ${label} từ ${other.name}.`);
      return { ok: true, player: this.serializePlayer(me) };
    }

    if (type === 'friend') {
      me.friends = me.friends || [];
      other.friends = other.friends || [];
      if (!me.friends.includes(other.name)) me.friends.push(other.name);
      if (!other.friends.includes(me.name)) other.friends.push(me.name);
      this.persistPlayer(me);
      this.persistPlayer(other);
      this.pushSystemMessage(`🤝 ${me.name} và ${other.name} đã chính thức trở thành Bạn Bè!`);
      return { ok: true, player: this.serializePlayer(me) };
    }

    if (type === 'duel') {
      if (me.mapId !== other.mapId) return { ok: false, reason: 'Cả hai không còn ở cùng bản đồ!' };
      // Save each player's return map & position before teleporting to Võ Đài Tỷ Thí!
      if (me.mapId !== 'vo_dai_ty_thi') {
        this.duelReturnPoint.set(me.id, { mapId: me.mapId, x: me.x, y: me.y });
      }
      if (other.mapId !== 'vo_dai_ty_thi') {
        this.duelReturnPoint.set(other.id, { mapId: other.mapId, x: other.x, y: other.y });
      }

      me.duelOpponentId = other.id;
      other.duelOpponentId = me.id;
      me.mapId = 'vo_dai_ty_thi';
      other.mapId = 'vo_dai_ty_thi';
      other.x = 420;
      other.y = WORLD_CONFIG.GROUND_Y;
      other.vx = 0;
      other.vy = 0;
      other.facing = 1;
      other.isMounted = false;
      me.x = 1180;
      me.y = WORLD_CONFIG.GROUND_Y;
      me.vx = 0;
      me.vy = 0;
      me.facing = -1;
      me.isMounted = false;
      me.alive = true;
      other.alive = true;
      me.hp = me.maxHp;
      me.mp = me.maxMp;
      other.hp = other.maxHp;
      other.mp = other.maxMp;
      this.pushSystemMessage(
        `⚔️ [VÕ ĐÀI TỶ THÍ] ${other.name} VS ${me.name} — Cả hai đã nhảy vào Võ Đài! Dùng [J]/[K]/[U]/[I] phân cao thấp!`
      );
      return { ok: true, player: this.serializePlayer(me) };
    }

    if (type === 'trade') {
      if (me.mapId !== other.mapId) return { ok: false, reason: 'Cả hai không còn ở cùng bản đồ!' };
      if (this.playerTradeId.has(me.id) || this.playerTradeId.has(other.id)) {
        return { ok: false, reason: 'Đang có phiên giao dịch khác!' };
      }
      const tradeId = `tr_${this.nextTradeSeq++}`;
      const trade: ActiveTrade = {
        id: tradeId,
        aId: other.id,
        bId: me.id,
        aGold: 0,
        bGold: 0,
        aItemIndices: [],
        bItemIndices: [],
        aConfirmed: false,
        bConfirmed: false,
      };
      this.activeTrades.set(tradeId, trade);
      this.playerTradeId.set(other.id, tradeId);
      this.playerTradeId.set(me.id, tradeId);
      this.emitTradeState(trade);
      return { ok: true, player: this.serializePlayer(me) };
    }

    return { ok: false, reason: 'Yêu cầu không hợp lệ.' };
  }

  private emitTradeState(trade: ActiveTrade): void {
    const a = this.players.get(trade.aId);
    const b = this.players.get(trade.bId);
    if (!a || !b) return;
    const aItems = trade.aItemIndices.map((i) => a.inventory[i]).filter(Boolean);
    const bItems = trade.bItemIndices.map((i) => b.inventory[i]).filter(Boolean);
    this.callbacks.onTradeUpdate?.(a.id, {
      tradeId: trade.id,
      partnerId: b.id,
      partnerName: b.name,
      myGold: trade.aGold,
      myItems: aItems,
      myItemIndices: [...trade.aItemIndices],
      myConfirmed: trade.aConfirmed,
      theirGold: trade.bGold,
      theirItems: bItems,
      theirConfirmed: trade.bConfirmed,
    });
    this.callbacks.onTradeUpdate?.(b.id, {
      tradeId: trade.id,
      partnerId: a.id,
      partnerName: a.name,
      myGold: trade.bGold,
      myItems: bItems,
      myItemIndices: [...trade.bItemIndices],
      myConfirmed: trade.bConfirmed,
      theirGold: trade.aGold,
      theirItems: aItems,
      theirConfirmed: trade.aConfirmed,
    });
  }

  public updateTradeOffer(socketId: string, gold: number, itemIndices: number[]): { ok: boolean; reason?: string } {
    const tid = this.playerTradeId.get(socketId);
    const trade = tid ? this.activeTrades.get(tid) : null;
    const player = this.players.get(socketId);
    if (!trade || !player) return { ok: false, reason: 'Không có phiên giao dịch.' };

    const cleanGold = Math.max(0, Math.min(player.gold, Math.floor(Number(gold) || 0)));
    const uniqueIdx = Array.from(new Set((itemIndices || []).map((n) => Math.floor(Number(n)))))
      .filter((i) => i >= 0 && i < player.inventory.length)
      .slice(0, 6);

    if (trade.aId === socketId) {
      trade.aGold = cleanGold;
      trade.aItemIndices = uniqueIdx;
    } else {
      trade.bGold = cleanGold;
      trade.bItemIndices = uniqueIdx;
    }
    trade.aConfirmed = false;
    trade.bConfirmed = false;
    this.emitTradeState(trade);
    return { ok: true };
  }

  public confirmTrade(socketId: string): { ok: boolean; reason?: string } {
    const tid = this.playerTradeId.get(socketId);
    const trade = tid ? this.activeTrades.get(tid) : null;
    if (!trade) return { ok: false, reason: 'Không có phiên giao dịch.' };
    if (trade.aId === socketId) trade.aConfirmed = true;
    else trade.bConfirmed = true;

    if (!trade.aConfirmed || !trade.bConfirmed) {
      this.emitTradeState(trade);
      return { ok: true };
    }

    const a = this.players.get(trade.aId);
    const b = this.players.get(trade.bId);
    if (!a || !b || a.gold < trade.aGold || b.gold < trade.bGold) {
      this.cancelTrade(socketId, 'Giao dịch thất bại: không đủ Vàng hoặc vật phẩm!');
      return { ok: false, reason: 'Không đủ Vàng hoặc vật phẩm!' };
    }

    const aGiveItems = trade.aItemIndices.map((i) => a.inventory[i]).filter(Boolean);
    const bGiveItems = trade.bItemIndices.map((i) => b.inventory[i]).filter(Boolean);
    const aRemove = new Set(trade.aItemIndices);
    const bRemove = new Set(trade.bItemIndices);
    a.inventory = a.inventory.filter((_, idx) => !aRemove.has(idx));
    b.inventory = b.inventory.filter((_, idx) => !bRemove.has(idx));
    a.inventory.push(...bGiveItems);
    b.inventory.push(...aGiveItems);
    a.gold = a.gold - trade.aGold + trade.bGold;
    b.gold = b.gold - trade.bGold + trade.aGold;
    this.persistPlayer(a);
    this.persistPlayer(b);

    this.activeTrades.delete(trade.id);
    this.playerTradeId.delete(a.id);
    this.playerTradeId.delete(b.id);
    this.callbacks.onTradeClosed?.(a.id, `✅ Giao dịch thành công với ${b.name}!`);
    this.callbacks.onTradeClosed?.(b.id, `✅ Giao dịch thành công với ${a.name}!`);
    this.pushSystemMessage(`💱 ${a.name} và ${b.name} đã hoàn tất giao dịch!`);
    return { ok: true };
  }

  public cancelTrade(socketId: string, reason = 'Giao dịch đã bị hủy.'): void {
    const tid = this.playerTradeId.get(socketId);
    if (!tid) return;
    const trade = this.activeTrades.get(tid);
    this.activeTrades.delete(tid);
    if (!trade) return;
    this.playerTradeId.delete(trade.aId);
    this.playerTradeId.delete(trade.bId);
    this.callbacks.onTradeClosed?.(trade.aId, reason);
    this.callbacks.onTradeClosed?.(trade.bId, reason);
  }

  private returnPlayerFromDuel(p: ServerPlayer): void {
    const ret = this.duelReturnPoint.get(p.id);
    this.duelReturnPoint.delete(p.id);
    if (p.mapId === 'vo_dai_ty_thi') {
      p.mapId = ret && ret.mapId !== 'vo_dai_ty_thi' ? ret.mapId : 'lang_linh_thu';
      p.x = ret && ret.mapId !== 'vo_dai_ty_thi' ? ret.x : 900;
      p.y = ret && ret.mapId !== 'vo_dai_ty_thi' ? ret.y : WORLD_CONFIG.GROUND_Y;
      p.vx = 0;
      p.vy = 0;
    }
    p.alive = true;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
  }

  private endDuelIfActive(socketId: string, msg?: string): void {
    const p = this.players.get(socketId);
    if (!p) {
      this.duelReturnPoint.delete(socketId);
      return;
    }
    if (!p.duelOpponentId) {
      if (p.mapId === 'vo_dai_ty_thi') this.returnPlayerFromDuel(p);
      return;
    }
    const opp = this.players.get(p.duelOpponentId);
    p.duelOpponentId = null;
    this.returnPlayerFromDuel(p);
    if (opp) {
      opp.duelOpponentId = null;
      this.returnPlayerFromDuel(opp);
    }
    if (msg) this.pushSystemMessage(msg);
  }

  private damagePvpPlayer(
    victim: ServerPlayer,
    attacker: ServerPlayer,
    damage: number,
    skill: 'punch' | 'blast',
    skillLevel: number
  ): void {
    if (!victim.alive || victim.duelOpponentId !== attacker.id) return;
    const now = Date.now();
    if (now < victim.invulnUntil) return;
    const def = this.computeDefense(victim);
    const mitigated = Math.max(5, Math.round(damage * 0.45 - def * 0.3));
    victim.hp = Math.max(0, victim.hp - mitigated);
    victim.lastCombatAt = now;
    this.callbacks.onDamage({
      mapId: victim.mapId,
      targetType: 'player',
      targetId: victim.id,
      attackerId: attacker.id,
      amount: mitigated,
      x: Math.round(victim.x),
      y: Math.round(victim.y - 54),
      skill,
      skillLevel,
    });
    if (victim.hp <= 0) {
      victim.duelOpponentId = null;
      attacker.duelOpponentId = null;
      victim.hp = victim.maxHp;
      victim.mp = victim.maxMp;
      attacker.hp = attacker.maxHp;
      attacker.mp = attacker.maxMp;
      const vId = victim.id;
      const aId = attacker.id;
      this.pushSystemMessage(
        `🏆 [KẾT QUẢ VÕ ĐÀI] ${attacker.name} đã đánh bại ${victim.name}! Cả hai sẽ trở về bản đồ cũ sau 2.5 giây...`
      );
      setTimeout(() => {
        const vp = this.players.get(vId);
        const ap = this.players.get(aId);
        if (vp && !vp.duelOpponentId) this.returnPlayerFromDuel(vp);
        if (ap && !ap.duelOpponentId) this.returnPlayerFromDuel(ap);
      }, 2500);
    }
  }

  public handleDoanhTraiAction(
    socketId: string,
    action: 'create' | 'join' | 'leave' | 'start' | 'exit_run'
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const today = this.getTodayDateStr();
    this.dtLobbyMembers = this.dtLobbyMembers.filter((id) => this.players.has(id));

    if (action === 'exit_run') {
      this.dtRunMembers.delete(socketId);
      if (this.isDoanhTraiMap(player.mapId)) {
        player.mapId = 'lang_linh_thu';
        player.x = VILLAGE_NPCS.TOWER_X + 60;
        player.y = WORLD_CONFIG.GROUND_Y;
        player.hp = player.maxHp;
        player.alive = true;
      }
      if (this.dtRunMembers.size === 0 && this.dtActiveRun) {
        this.endDoanhTraiRun(false, 'Toàn đội đã rời khỏi Doanh Trại Thí Luyện.');
      }
      return { ok: true, player: this.serializePlayer(player) };
    }

    if (action === 'leave') {
      this.dtLobbyMembers = this.dtLobbyMembers.filter((id) => id !== socketId);
      return { ok: true, player: this.serializePlayer(player) };
    }

    if (action === 'create' || action === 'join') {
      if (this.dtActiveRun) {
        return { ok: false, reason: 'Hiện đang có tổ đội khác chiến đấu trong Doanh Trại! Vui lòng chờ giây lát.' };
      }
      if (player.lastDoanhTraiDate === today && !player.isAdmin) {
        return { ok: false, reason: 'Hôm nay bạn đã dùng hết 1/1 lượt vào Doanh Trại Thí Luyện! Hãy quay lại vào ngày mai.' };
      }
      if (this.dtLobbyMembers.includes(socketId)) {
        return { ok: true, player: this.serializePlayer(player) };
      }
      if (this.dtLobbyMembers.length >= 4) {
        return { ok: false, reason: 'Tổ đội Doanh Trại đã đủ tối đa 4 người!' };
      }
      this.dtLobbyMembers.push(socketId);
      this.pushSystemMessage(
        `🏯 ${player.name} đã tham gia tổ đội Doanh Trại Thí Luyện (${this.dtLobbyMembers.length}/4 người) tại Tháp Chủ Huyền Cơ!`
      );
      return { ok: true, player: this.serializePlayer(player) };
    }

    if (action === 'start') {
      if (this.dtActiveRun) {
        return { ok: false, reason: 'Doanh Trại đang có tổ đội chiến đấu!' };
      }
      if (this.dtLobbyMembers.length === 0) {
        if (player.lastDoanhTraiDate === today && !player.isAdmin) {
          return { ok: false, reason: 'Hôm nay bạn đã hết 1/1 lượt vào Doanh Trại Thí Luyện!' };
        }
        this.dtLobbyMembers = [socketId];
      } else if (this.dtLobbyMembers[0] !== socketId && !player.isAdmin) {
        return { ok: false, reason: 'Chỉ Đội Trưởng tổ đội mới có quyền bấm Bắt Đầu!' };
      }

      const validMembers = this.dtLobbyMembers
        .map((id) => this.players.get(id))
        .filter((p): p is ServerPlayer => Boolean(p && (p.isAdmin || p.lastDoanhTraiDate !== today)));
      if (validMembers.length === 0) {
        this.dtLobbyMembers = [];
        return { ok: false, reason: 'Không có thành viên nào còn lượt vào Doanh Trại hôm nay!' };
      }

      this.dtActiveRun = true;
      this.dtRunMembers = new Set(validMembers.map((p) => p.id));
      this.dtLobbyMembers = [];
      this.dtRunStartedAt = Date.now();
      this.dtRunEndsAt = this.dtRunStartedAt + 15 * 60 * 1000; // 15 minutes
      this.dtBoss3ClonesSpawned.clear();
      this.dtStageCleared.clear();
      this.spawnDoanhTraiAllStages(validMembers.length);

      for (const m of validMembers) {
        m.lastDoanhTraiDate = today;
        m.mapId = 'dt_map1';
        m.x = 180 + Math.floor(Math.random() * 70);
        m.y = WORLD_CONFIG.GROUND_Y;
        m.vx = 0;
        m.vy = 0;
        m.facing = 1;
        m.alive = true;
        m.hp = m.maxHp;
        m.mp = m.maxMp;
        this.persistPlayer(m);
      }
      const names = validMembers.map((m) => m.name).join(', ');
      this.pushSystemMessage(
        `🏯 [DOANH TRẠI THÍ LUYỆN] Tổ đội (${names}) đã tiến vào Ải 1: Tiền Đồn Thiết Giáp! Diệt sạch lính & Boss trong 15 phút để mở cổng qua 4 ải!`
      );
      return { ok: true, player: this.serializePlayer(player) };
    }

    return { ok: false, reason: 'Hành động không hợp lệ.' };
  }

  private spawnDoanhTraiAllStages(partySize: number): void {
    for (const [id, m] of this.monsters.entries()) {
      if (this.isDoanhTraiMap(m.mapId)) this.monsters.delete(id);
    }
    const hpMult = 1 + Math.max(0, partySize - 1) * 0.55;
    const spawns: Array<{ mapId: 'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4'; type: MonsterTypeId; x: number }> = [
      { mapId: 'dt_map1', type: 'dt_linh_giap', x: 580 },
      { mapId: 'dt_map1', type: 'dt_linh_giap', x: 820 },
      { mapId: 'dt_map1', type: 'dt_cung_thu', x: 1080 },
      { mapId: 'dt_map1', type: 'dt_cung_thu', x: 1320 },
      { mapId: 'dt_map1', type: 'dt_boss_thiet_khoi', x: 1620 },
      { mapId: 'dt_map2', type: 'dt_kiem_si', x: 560 },
      { mapId: 'dt_map2', type: 'dt_kiem_si', x: 810 },
      { mapId: 'dt_map2', type: 'dt_phap_su', x: 1090 },
      { mapId: 'dt_map2', type: 'dt_phap_su', x: 1340 },
      { mapId: 'dt_map2', type: 'dt_boss_thanh_phong', x: 1640 },
      { mapId: 'dt_map3', type: 'dt_thich_khach', x: 560 },
      { mapId: 'dt_map3', type: 'dt_thich_khach', x: 840 },
      { mapId: 'dt_map3', type: 'dt_thich_khach', x: 1120 },
      { mapId: 'dt_map3', type: 'dt_thich_khach', x: 1360 },
      { mapId: 'dt_map3', type: 'dt_boss_anh_sat', x: 1640 },
      { mapId: 'dt_map4', type: 'dt_ve_binh', x: 760 },
      { mapId: 'dt_map4', type: 'dt_ve_binh', x: 1180 },
      { mapId: 'dt_map4', type: 'dt_boss_chien_than', x: 1580 },
    ];

    spawns.forEach((sp, idx) => {
      const def = MONSTER_DEFINITIONS[sp.type];
      const maxHp = Math.round(def.maxHp * hpMult);
      const id = `dt_mob_${this.dtNextMobSeq++}`;
      this.monsters.set(id, {
        id,
        mapId: sp.mapId,
        type: sp.type,
        name: def.name,
        x: sp.x,
        y: WORLD_CONFIG.GROUND_Y,
        spawnX: sp.x,
        facing: -1,
        hp: maxHp,
        maxHp,
        alive: true,
        state: 'walk',
        bossPhase: sp.type === 'dt_boss_chien_than' ? 1 : undefined,
        patrolDir: idx % 2 === 0 ? 1 : -1,
        patrolTimer: 900 + Math.random() * 1200,
        lastAttackAt: 0,
        lastBlastAt: 0,
        actionAnimUntil: 0,
        hitStunUntil: 0,
        aggroExpiresAt: 0,
        lastDamagedAt: 0,
        contributors: new Map(),
      });
    });
  }

  private endDoanhTraiRun(victory: boolean, message: string): void {
    this.dtActiveRun = false;
    this.pushSystemMessage(message);
    for (const pid of Array.from(this.dtRunMembers)) {
      const p = this.players.get(pid);
      if (p && this.isDoanhTraiMap(p.mapId)) {
        p.mapId = 'lang_linh_thu';
        p.x = VILLAGE_NPCS.TOWER_X + 60;
        p.y = WORLD_CONFIG.GROUND_Y;
        p.alive = true;
        p.hp = p.maxHp;
        p.mp = p.maxMp;
        this.persistPlayer(p);
      }
    }
    this.dtRunMembers.clear();
    for (const [id, m] of this.monsters.entries()) {
      if (this.isDoanhTraiMap(m.mapId)) this.monsters.delete(id);
    }
    if (!victory) {
      this.dtRunEndsAt = 0;
    }
  }

  public changeMap(socketId: string, targetMap: MapId): PlayerState | null {
    const player = this.players.get(socketId);
    if (!player || !player.alive || !MAP_CONFIGS[targetMap]) return null;

    // Enforce linear map unlock gate for normal players (Admin can freely test all maps)
    const unlockReq = MAP_UNLOCK_REQUIREMENTS[targetMap];
    if (unlockReq?.requiredQuestId && !player.isAdmin) {
      const reqState = player.quests[unlockReq.requiredQuestId];
      if (!reqState || reqState.status !== 'claimed') {
        this.pushSystemMessage(
          `🔒 Chưa thể sang [${MAP_CONFIGS[targetMap].name}]! Hãy hoàn thành & trả [${unlockReq.requiredQuestTitle}] trước!`
        );
        return null;
      }
    }
    // Enforce Doanh Trại gate unlock between stages
    if (this.isDoanhTraiMap(targetMap)) {
      if (!this.dtActiveRun) {
        this.pushSystemMessage('🔒 Hãy gặp Tháp Chủ Huyền Cơ ở Làng Linh Thú để mở Doanh Trại Thí Luyện!');
        return null;
      }
      const prevStageMap: Partial<Record<MapId, 'dt_map1' | 'dt_map2' | 'dt_map3'>> = {
        dt_map2: 'dt_map1',
        dt_map3: 'dt_map2',
        dt_map4: 'dt_map3',
      };
      const reqStage = prevStageMap[targetMap];
      if (reqStage && !this.dtStageCleared.has(reqStage) && !player.isAdmin) {
        this.pushSystemMessage(`🔒 Cổng vẫn đang khóa! Hãy tiêu diệt toàn bộ lính canh & Boss tại [${MAP_CONFIGS[reqStage].name}] trước!`);
        return null;
      }
    }
    if (player.mapId === targetMap) return this.serializePlayer(player);

    const prevMap = player.mapId;
    player.mapId = targetMap;
    player.y = WORLD_CONFIG.GROUND_Y;
    player.vx = 0;
    player.vy = 0;

    if (targetMap === 'lang_linh_thu') {
      if (prevMap === 'map_thien_tien_dao') {
        player.x = 900;
        player.y = 260;
        player.facing = 1;
      } else if (prevMap === 'vo_anh_ma_coc') {
        player.x = VILLAGE_NPCS.PORTAL_TO_VO_ANH_X + 95;
        player.facing = 1;
      } else if (this.isDoanhTraiMap(prevMap)) {
        player.x = VILLAGE_NPCS.TOWER_X + 60;
        player.facing = 1;
        this.dtRunMembers.delete(socketId);
      } else {
        player.x = VILLAGE_NPCS.PORTAL_TO_FOREST_X - 75;
        player.facing = -1;
      }
      player.hp = player.maxHp;
    } else if (targetMap === 'vo_anh_ma_coc') {
      player.x = VILLAGE_NPCS.VO_ANH_PORTAL_TO_VILLAGE_X - 115;
      player.facing = -1;
      this.pushSystemMessage(`⚔️ ${player.name} đã tiến vào Vô Ảnh Ma Cốc khiêu chiến HẮC SÁT MA TÔN (Boss Nhận Tiểu Sư Đệ)!`);
    } else if (this.isDoanhTraiMap(targetMap)) {
      player.x = 180;
      player.facing = 1;
      this.pushSystemMessage(`🏯 ${player.name} đã tiến vào [${MAP_CONFIGS[targetMap].name}]!`);
    } else if (targetMap === 'map_thien_tien_dao') {
      player.x = THAN_TIEN_DAO_CONFIG.SPAWN_X;
      player.y = WORLD_CONFIG.GROUND_Y;
      player.facing = 1;
      player.hp = player.maxHp;
      this.pushSystemMessage(`☁️ ${player.name} đã bay lên Thần Tiên Đảo – Bến Mây (Khu An Toàn)!`);
    } else if (targetMap === 'cam_dia_van_yeu') {
      if (prevMap === 'cam_dia_ma_thu') {
        player.x = VILLAGE_NPCS.VANYEU_PORTAL_TO_BOSS_X - 110;
        player.facing = -1;
      } else {
        player.x = VILLAGE_NPCS.VANYEU_PORTAL_TO_FOREST_X + 115;
        player.facing = 1;
      }
      this.pushSystemMessage(`🌙 ${player.name} đã bước vào Cấm Địa Vạn Yêu – nơi Ma Tôn Vạn Cốt trấn giữ!`);
    } else if (targetMap === 'cam_dia_ma_thu') {
      player.x = 360; // xRatio = 0.20 in 1800px arena
      player.facing = 1;
      this.pushSystemMessage(`⚠️ ${player.name} đã bước vào Cấm Địa Ma Thú khiêu chiến ĐẠI MA VƯƠNG!`);
    } else {
      if (prevMap === 'cam_dia_van_yeu' || prevMap === 'cam_dia_ma_thu') {
        player.x = VILLAGE_NPCS.FOREST_PORTAL_TO_BOSS_X - 110;
        player.facing = -1;
      } else {
        player.x = VILLAGE_NPCS.FOREST_PORTAL_TO_VILLAGE_X + 95;
        player.facing = 1;
      }
    }

    if (player.disciple) {
      player.disciple.x = player.x - player.facing * 58;
      player.disciple.y = player.y;
      player.disciple.facing = player.facing;
    }

    return this.serializePlayer(player);
  }

  public switchClass(socketId: string, newClassId: MartialClassId): PlayerState | null {
    const player = this.players.get(socketId);
    if (!player || !CLASS_DEFINITIONS[newClassId]) return null;
    const def = CLASS_DEFINITIONS[newClassId];
    player.classId = newClassId;
    player.lastPunchAt = 0;
    player.lastBlastAt = 0;
    player.lastTacticalAt = 0;
    player.lastUltimateAt = 0;
    player.lastFinisherAt = 0;
    player.maxHp = this.computeMaxHp(player);
    player.hp = player.maxHp;
    player.maxMp = this.computeMaxMp(player);
    player.mp = player.maxMp;
    player.alive = true;
    player.respawnAt = undefined;
    this.persistPlayer(player);
    this.pushSystemMessage(`${player.name} đã chuyển sang môn phái ${def.name}!`);
    if (player.disciple) {
      player.disciple.x = player.x - player.facing * 58;
      player.disciple.y = player.y;
      player.disciple.facing = player.facing;
    }

    return this.serializePlayer(player);
  }

  public breakthroughLevel(socketId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };

    const cost = getLevelBreakthroughCost(player.level);
    const spendable = Math.max(player.availableExp, player.exp);
    if (spendable < cost) {
      return { ok: false, reason: `Cần ${cost} EXP để đột phá lên Cấp ${player.level + 1}!` };
    }

    // Deduct EXP cleanly
    if (player.availableExp >= cost) {
      player.availableExp -= cost;
    } else {
      player.availableExp = 0;
    }
    if (player.exp >= cost) {
      player.exp -= cost;
    } else {
      player.exp = 0;
    }

    player.level += 1;
    player.expToNext = getLevelBreakthroughCost(player.level);
    player.maxHp = this.computeMaxHp(player);
    player.hp = player.maxHp;
    player.maxMp = this.computeMaxMp(player);
    player.mp = player.maxMp;

    this.callbacks.onPlayerLevelUp({
      playerId: player.id,
      mapId: player.mapId,
      name: player.name,
      level: player.level,
      x: Math.round(player.x),
      y: Math.round(player.y),
    });
    this.pushSystemMessage(`${player.name} đã đột phá thành công lên Cấp ${player.level}! (+25 HP tối đa, +Sát thương cơ bản)`);

    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public upgradeStat(socketId: string, stat: StatUpgradeType): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const cfg = STAT_UPGRADE_CONFIGS[stat];
    if (!cfg) return { ok: false, reason: 'Chỉ số không hợp lệ.' };

    const curLv = player.upgrades[stat] || 0;
    if (curLv >= cfg.maxLevel) {
      return { ok: false, reason: 'Đã đạt cấp tối đa!' };
    }

    const cost = getUpgradeCost(stat, curLv);
    if (player.availableExp < cost) {
      return { ok: false, reason: 'Chưa đủ kinh nghiệm tích lũy!' };
    }

    player.availableExp -= cost;
    player.upgrades[stat] = curLv + 1;

    if (stat === 'hp') {
      player.maxHp = this.computeMaxHp(player);
      player.hp = Math.min(player.maxHp, player.hp + cfg.bonusPerLevel);
    }

    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public upgradeSkillBook(
    socketId: string,
    skill: SkillType
  ): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const sk: SkillType = skill === 'blast' ? 'blast' : 'punch';
    const curLv = player.skillLevels[sk] || 1;
    if (curLv >= SKILL_MAX_LEVEL) {
      return { ok: false, reason: 'Chiêu thức này đã đạt cấp tối đa (MAX Lv.5)!' };
    }
    const nextLv = curLv + 1;
    const cost = SKILL_BOOK_COSTS[nextLv] || 1500;
    if (player.gold < cost) {
      return { ok: false, reason: `Không đủ Vàng (cần ${cost.toLocaleString('vi-VN')} Vàng)!` };
    }

    player.gold -= cost;
    player.skillLevels[sk] = nextLv;

    const skillName = CLASS_DEFINITIONS[player.classId].skills[sk].name;
    this.callbacks.onSkillUpgraded({
      playerId: player.id,
      mapId: player.mapId,
      skillName,
      skillLevel: nextLv,
      x: Math.round(player.x),
      y: Math.round(player.y),
    });

    const extraMsg = nextLv === SKILL_MAX_LEVEL ? ' (MAX - ĐỘT PHÁ CẢNH GIỚI!)' : '!';
    this.pushSystemMessage(`Đã nâng cấp ${skillName} lên Lv.${nextLv}${extraMsg}`);
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  // Quests (Strict Linear Progression Chain)
  public acceptQuest(socketId: string, questId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const qDef = QUEST_DEFINITIONS.find((q) => q.id === questId);
    if (!qDef) return { ok: false, reason: 'Nhiệm vụ không tồn tại.' };

    // Must complete & claim previous quest in chain before accepting the next!
    if (qDef.requiredQuestId) {
      const prevState = player.quests[qDef.requiredQuestId];
      if (!prevState || prevState.status !== 'claimed') {
        const prevDef = QUEST_DEFINITIONS.find((q) => q.id === qDef.requiredQuestId);
        return {
          ok: false,
          reason: `Phải hoàn thành "${prevDef?.title || 'nhiệm vụ trước'}" trước mới được nhận nhiệm vụ này!`,
        };
      }
    }

    if (!player.quests[questId]) {
      player.quests[questId] = { questId, status: 'available', progress: 0 };
    }
    const state = player.quests[questId];
    if (state.status !== 'available') {
      return { ok: false, reason: 'Không thể nhận nhiệm vụ này.' };
    }
    state.status = 'active';
    state.progress = 0;
    this.persistPlayer(player);
    this.pushSystemMessage(`${player.name} đã nhận nhiệm vụ: ${qDef.title}!`);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public claimQuest(socketId: string, questId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const qDef = QUEST_DEFINITIONS.find((q) => q.id === questId);
    if (!qDef) return { ok: false, reason: 'Nhiệm vụ không tồn tại.' };

    const state = player.quests[questId];
    if (!state || state.status !== 'completed') {
      return { ok: false, reason: 'Nhiệm vụ chưa hoàn thành.' };
    }
    state.status = 'claimed';
    this.grantRewards(player, qDef.rewardExp, qDef.rewardGold);
    this.pushSystemMessage(`${player.name} hoàn thành "${qDef.title}", nhận +${qDef.rewardGold} Vàng và +${qDef.rewardExp} EXP!`);
    if (qDef.unlocksMapId) {
      this.pushSystemMessage(`🔓 CHÚC MỪNG! ${player.name} đã mở khóa bản đồ mới: [${MAP_CONFIGS[qDef.unlocksMapId].name}]!`);
    }
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  // Event Power-Up Items Usage
  public useEventItem(socketId: string, itemId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const def = EVENT_ITEM_DEFINITIONS[itemId];
    if (!def) return { ok: false, reason: 'Vật phẩm sự kiện không tồn tại.' };
    const qty = player.eventItems[itemId] || 0;
    if (qty <= 0) return { ok: false, reason: `Bạn chưa có [${def.name}] — hãy săn quái để nhặt!` };

    player.eventItems[itemId] = qty - 1;
    if (def.bonusHpPerm) {
      player.bonusEventHp = (player.bonusEventHp || 0) + def.bonusHpPerm;
      player.maxHp = this.computeMaxHp(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }
    if (def.bonusAtkPerm) {
      player.bonusEventAtk = (player.bonusEventAtk || 0) + def.bonusAtkPerm;
    }
    if (def.buffDurationMs) {
      player.buffAtkUntil = Math.max(Date.now(), player.buffAtkUntil || 0) + def.buffDurationMs;
    }

    this.persistPlayer(player);
    this.pushSystemMessage(`⚡ ${player.name} đã sử dụng [${def.name}]! ${def.description}`);
    return { ok: true, player: this.serializePlayer(player) };
  }

  // Shop, Equipment & Chest
  public buyItem(socketId: string, itemId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const item = EQUIPMENT_DEFINITIONS[itemId];
    if (!item) return { ok: false, reason: 'Vật phẩm không tồn tại.' };
    if (player.gold < item.price) {
      return { ok: false, reason: `Không đủ Vàng (cần ${item.price} Vàng)!` };
    }
    if (player.inventory.length >= 20) {
      return { ok: false, reason: 'Túi đồ đã đầy (tối đa 20 món)!' };
    }

    player.gold -= item.price;
    player.inventory.push(itemId);
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public equipItem(socketId: string, itemId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const item = EQUIPMENT_DEFINITIONS[itemId];
    if (!item) return { ok: false, reason: 'Vật phẩm không hợp lệ.' };

    const idx = player.inventory.indexOf(itemId);
    if (idx === -1) return { ok: false, reason: 'Không có vật phẩm này trong túi đồ.' };

    player.inventory.splice(idx, 1);
    if (item.slot === 'weapon') {
      if (player.equippedWeapon) player.inventory.push(player.equippedWeapon);
      player.equippedWeapon = itemId;
    } else if (item.slot === 'armor') {
      if (player.equippedArmor) player.inventory.push(player.equippedArmor);
      player.equippedArmor = itemId;
    } else if (item.slot === 'pants') {
      if (player.equippedPants) player.inventory.push(player.equippedPants);
      player.equippedPants = itemId;
    } else if (item.slot === 'head') {
      if (player.equippedHead) player.inventory.push(player.equippedHead);
      player.equippedHead = itemId;
    }

    const prevMax = player.maxHp;
    player.maxHp = this.computeMaxHp(player);
    if (player.maxHp > prevMax) {
      player.hp = Math.min(player.maxHp, player.hp + (player.maxHp - prevMax));
    } else {
      player.hp = Math.min(player.maxHp, player.hp);
    }

    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public unequipSlot(
    socketId: string,
    slot: 'weapon' | 'armor' | 'pants' | 'head'
  ): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    if (player.inventory.length >= 20) return { ok: false, reason: 'Túi đồ đã đầy!' };

    if (slot === 'weapon' && player.equippedWeapon) {
      player.inventory.push(player.equippedWeapon);
      player.equippedWeapon = null;
    } else if (slot === 'armor' && player.equippedArmor) {
      player.inventory.push(player.equippedArmor);
      player.equippedArmor = null;
    } else if (slot === 'pants' && player.equippedPants) {
      player.inventory.push(player.equippedPants);
      player.equippedPants = null;
    } else if (slot === 'head' && player.equippedHead) {
      player.inventory.push(player.equippedHead);
      player.equippedHead = null;
    }
    player.maxHp = this.computeMaxHp(player);
    player.hp = Math.min(player.maxHp, player.hp);
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public moveChestItem(
    socketId: string,
    direction: 'to_chest' | 'to_inventory',
    index: number
  ): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };

    if (direction === 'to_chest') {
      if (index < 0 || index >= player.inventory.length) return { ok: false, reason: 'Vật phẩm không tồn tại.' };
      if (player.chest.length >= 16) return { ok: false, reason: 'Rương đồ đã đầy (16 ô)!' };
      const [itemId] = player.inventory.splice(index, 1);
      player.chest.push(itemId);
    } else {
      if (index < 0 || index >= player.chest.length) return { ok: false, reason: 'Vật phẩm không tồn tại.' };
      if (player.inventory.length >= 20) return { ok: false, reason: 'Túi đồ đã đầy!' };
      const [itemId] = player.chest.splice(index, 1);
      player.inventory.push(itemId);
    }
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  // === COSTUME / CẢI TRANG SYSTEM ===
  public buyCostume(socketId: string, costumeId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const def = COSTUME_DEFINITIONS[costumeId];
    if (!def) return { ok: false, reason: 'Cải trang không tồn tại.' };
    if (player.unlockedCostumes.includes(costumeId)) {
      return { ok: false, reason: 'Bạn đã sở hữu cải trang này rồi!' };
    }
    if (player.gold < def.priceGold) {
      return { ok: false, reason: `Không đủ Vàng (cần ${def.priceGold.toLocaleString('vi-VN')} Vàng)!` };
    }
    if (player.gems < def.priceGems) {
      return { ok: false, reason: `Không đủ Ngọc (cần ${def.priceGems} Ngọc)!` };
    }

    player.gold -= def.priceGold;
    player.gems -= def.priceGems;
    player.unlockedCostumes.push(costumeId);
    player.equippedCostume = costumeId;
    const prevMax = player.maxHp;
    player.maxHp = this.computeMaxHp(player);
    player.hp = Math.min(player.maxHp, player.hp + Math.max(0, player.maxHp - prevMax));
    this.persistPlayer(player);
    this.pushSystemMessage(`${player.name} đã sở hữu và khoác lên cải trang [${def.name}]!`);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public equipCostume(socketId: string, costumeId: string | null): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    if (costumeId !== null) {
      if (!COSTUME_DEFINITIONS[costumeId]) return { ok: false, reason: 'Cải trang không hợp lệ.' };
      if (!player.unlockedCostumes.includes(costumeId)) {
        return { ok: false, reason: 'Bạn chưa sở hữu cải trang này!' };
      }
    }
    const prevMax = player.maxHp;
    player.equippedCostume = costumeId;
    player.maxHp = this.computeMaxHp(player);
    if (player.maxHp > prevMax) {
      player.hp = Math.min(player.maxHp, player.hp + (player.maxHp - prevMax));
    } else {
      player.hp = Math.min(player.maxHp, player.hp);
    }
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  // === FLYING MOUNT SYSTEM ===
  public equipMount(socketId: string, mountId: string | null): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    if (mountId !== null) {
      if (!MOUNT_DEFINITIONS[mountId]) return { ok: false, reason: 'Thú cưỡi không tồn tại.' };
      if (!player.unlockedMounts.includes(mountId)) {
        return { ok: false, reason: 'Bạn chưa sở hữu thú cưỡi này!' };
      }
      player.equippedMount = mountId;
      player.isMounted = true;
      player.mountState = 'idle';
      player.charging = false;
      this.pushSystemMessage(`${player.name} đã triệu hồi thú cưỡi [${MOUNT_DEFINITIONS[mountId].name}]!`);
    } else {
      player.isMounted = false;
      player.mountState = 'idle';
    }
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public toggleMount(socketId: string): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player || !player.alive) return { ok: false, reason: 'Không thể triệu hồi thú cưỡi lúc này.' };
    if (player.isMounted) {
      player.isMounted = false;
      player.mountState = 'idle';
    } else {
      const mId =
        player.equippedMount && MOUNT_DEFINITIONS[player.equippedMount]
          ? player.equippedMount
          : player.unlockedMounts[0] || null;
      if (!mId) return { ok: false, reason: 'Bạn chưa sở hữu thú cưỡi nào!' };
      player.equippedMount = mId;
      player.isMounted = true;
      player.mountState = 'idle';
      player.charging = false;
    }
    return { ok: true, player: this.serializePlayer(player) };
  }

  // === SERVER-AUTHORITATIVE ADMIN TEST PANEL ===
  public handleAdminAction(
    socketId: string,
    action: AdminActionType
  ): { ok: boolean; player?: PlayerState; reason?: string } {
    if (!ENABLE_ADMIN_TEST) {
      return { ok: false, reason: 'Admin Test bị vô hiệu hóa trong môi trường Production.' };
    }
    const player = this.players.get(socketId);
    if (!player || !player.isAdmin) {
      return { ok: false, reason: 'Không có quyền Admin!' };
    }

    if (action === 'refill_vitals') {
      player.alive = true;
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    } else if (action === 'toggle_godmode') {
      player.godMode = !player.godMode;
      this.pushSystemMessage(`${player.name} đã ${player.godMode ? 'BẬT' : 'TẮT'} chế độ Bất Tử (God Mode).`);
    } else if (action === 'add_resources') {
      player.gold += 100000;
      player.gems += 10000;
      player.availableExp += 50000;
      player.exp += 50000;
      player.enhanceMaterials = player.enhanceMaterials || {};
      player.enhanceMaterials.stone_basic = (player.enhanceMaterials.stone_basic || 0) + 25;
      player.enhanceMaterials.stone_epic = (player.enhanceMaterials.stone_epic || 0) + 25;
      player.enhanceMaterials.stone_mythic = (player.enhanceMaterials.stone_mythic || 0) + 25;
      player.enhanceMaterials.charm_protect = (player.enhanceMaterials.charm_protect || 0) + 15;
    } else if (action === 'max_all' || action === 'unlock_all_items') {
      if (action === 'max_all') {
        player.level = 99;
        player.exp = 999999;
        player.availableExp = 999999;
        player.upgrades = { hp: 20, punch: 20, blast: 20, speed: 10 };
        player.skillLevels = { punch: SKILL_MAX_LEVEL, blast: SKILL_MAX_LEVEL };
      }
      player.gold = Math.max(player.gold, 999999999);
      player.gems = Math.max(player.gems, 999999);
      // Unlock ALL Costumes & ALL Exclusive Flying Mounts (Hạc Tiên, Rồng Vàng, Phượng Hoàng Lửa)
      player.unlockedCostumes = Object.keys(COSTUME_DEFINITIONS);
      player.unlockedMounts = Object.keys(MOUNT_DEFINITIONS);
      if (!player.equippedMount) player.equippedMount = 'mount_rong_vang';

      // Grant +99 of ALL Enhancement Stones & Protection Charms + +50 of ALL Event Power-Up Items
      player.enhanceMaterials = {
        stone_basic: Math.max(player.enhanceMaterials?.stone_basic || 0, 99),
        stone_epic: Math.max(player.enhanceMaterials?.stone_epic || 0, 99),
        stone_mythic: Math.max(player.enhanceMaterials?.stone_mythic || 0, 99),
        charm_protect: Math.max(player.enhanceMaterials?.charm_protect || 0, 99),
      };
      player.eventItems = player.eventItems || {};
      for (const evId of Object.keys(EVENT_ITEM_DEFINITIONS)) {
        player.eventItems[evId] = Math.max(player.eventItems[evId] || 0, 50);
      }

      // Equip full Tier-9 Thần Trang for current class at +10 MAX & put other Tier-9 sets in inventory/chest!
      const prefix = player.classId === 'phong_anh' ? 'pa_t9_' : player.classId === 'hoa_linh' ? 'hl_t9_' : 'tq_t9_';
      player.equippedWeapon = `${prefix}weapon`;
      player.equippedArmor = `${prefix}armor`;
      player.equippedPants = `${prefix}pants`;
      player.equippedHead = `${prefix}head`;
      player.enhanceLevels = { weapon: 10, armor: 10, pants: 10, head: 10 };

      const allT9 = Object.keys(EQUIPMENT_DEFINITIONS).filter((id) => (EQUIPMENT_DEFINITIONS[id].gearTier || 0) >= 9);
      for (const id of allT9) {
        if (
          !player.inventory.includes(id) &&
          player.equippedWeapon !== id &&
          player.equippedArmor !== id &&
          player.equippedPants !== id &&
          player.equippedHead !== id &&
          player.inventory.length < 20
        ) {
          player.inventory.push(id);
        }
      }
      if (!player.disciple) {
        this.grantRandomDisciple(player, true);
      }
      player.maxHp = this.computeMaxHp(player);
      player.hp = player.maxHp;
      player.maxMp = this.computeMaxMp(player);
      player.mp = player.maxMp;
      this.pushSystemMessage(
        `👑 [ADMIN] ${player.name} đã mở khóa TOÀN BỘ Vật Phẩm (Thần Trang +10, Toàn Bộ Cải Trang, Rồng Vàng & Phượng Hoàng Lửa, x99 Đá Cường Hóa & Vật Phẩm Sự Kiện)!`
      );
    } else if (action === 'respawn_monsters') {
      for (const m of this.monsters.values()) {
        const def = MONSTER_DEFINITIONS[m.type];
        m.alive = true;
        m.hp = def.maxHp;
        m.x = m.spawnX;
        m.y =
          m.type === 'huyet_anh_yeu'
            ? WORLD_CONFIG.GROUND_Y - 125
            : m.type === 'tinh_linh_may'
              ? WORLD_CONFIG.GROUND_Y - 150
              : m.type === 'tien_nu_hoa_dao'
                ? WORLD_CONFIG.GROUND_Y - 160
                : WORLD_CONFIG.GROUND_Y;
        m.state = 'idle';
        m.respawnAt = undefined;
      }
      this.pushSystemMessage(`[ADMIN] Đã hồi sinh toàn bộ quái vật & Boss trên tất cả các map!`);
    } else if (action === 'teleport_village') {
      this.changeMap(socketId, 'lang_linh_thu');
    } else if (action === 'teleport_forest') {
      this.changeMap(socketId, 'rung_linh_thu');
    } else if (action === 'teleport_van_yeu') {
      this.changeMap(socketId, 'cam_dia_van_yeu');
    } else if (action === 'teleport_thien_tien_dao') {
      this.changeMap(socketId, 'map_thien_tien_dao');
    } else if (action === 'teleport_boss') {
      this.changeMap(socketId, 'cam_dia_ma_thu');
    } else if (action === 'teleport_vo_anh') {
      this.changeMap(socketId, 'vo_anh_ma_coc');
    } else if (action === 'grant_disciple') {
      this.grantRandomDisciple(player, true);
    } else if (action === 'spawn_world_boss') {
      this.spawnWorldBoss(true);
    } else if (
      action === 'switch_class_thiet_quyen' ||
      action === 'switch_class_phong_anh' ||
      action === 'switch_class_hoa_linh'
    ) {
      const targetClass: MartialClassId =
        action === 'switch_class_phong_anh'
          ? 'phong_anh'
          : action === 'switch_class_hoa_linh'
            ? 'hoa_linh'
            : 'thiet_quyen';
      player.classId = targetClass;
      player.lastPunchAt = 0;
      player.lastBlastAt = 0;
      player.lastTacticalAt = 0;
      player.lastUltimateAt = 0;
      player.lastFinisherAt = 0;
      player.maxHp = this.computeMaxHp(player);
      player.hp = player.maxHp;
      player.maxMp = this.computeMaxMp(player);
      player.mp = player.maxMp;
      this.pushSystemMessage(`${player.name} đã đổi sang trường phái [${CLASS_DEFINITIONS[targetClass].name}]!`);
    }

    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public setCharging(socketId: string, charging: boolean): void {
    const player = this.players.get(socketId);
    if (!player || !player.alive) return;
    player.charging = Boolean(charging);
    if (player.charging) {
      player.anim = 'charge';
      player.vx = 0;
    } else if (player.anim === 'charge') {
      player.anim = 'idle';
    }
  }

  public triggerDash(socketId: string): void {
    const player = this.players.get(socketId);
    if (!player || !player.alive) return;
    const now = Date.now();
    player.charging = false;
    player.invulnUntil = now + 240;
    player.anim = 'dash';
    player.attackAnimUntil = now + 180;
  }

  public handleMove(socketId: string, payload: MovePayload): void {
    const player = this.players.get(socketId);
    if (!player || !player.alive) return;

    const now = Date.now();
    const dt = Math.min(0.25, Math.max(0.016, (now - player.lastMoveAt) / 1000));
    player.lastMoveAt = now;

    const mapWidth = MAP_CONFIGS[player.mapId].width;
    const mountBonus =
      player.isMounted && player.equippedMount && MOUNT_DEFINITIONS[player.equippedMount]
        ? MOUNT_DEFINITIONS[player.equippedMount].speedBonus
        : 0;
    const effectiveSpeed = this.computeSpeed(player) + mountBonus;
    const maxDx = effectiveSpeed * dt * 3.0 + (now < player.invulnUntil ? 280 : 120);
    const clampedX = Math.max(36, Math.min(mapWidth - 36, Number(payload.x) || player.x));
    const dx = clampedX - player.x;
    if (Math.abs(dx) <= maxDx) {
      player.x = clampedX;
    } else {
      player.x += Math.sign(dx) * maxDx;
    }

    const minY = player.isMounted ? 60 : 100;
    const clampedY = Math.max(minY, Math.min(WORLD_CONFIG.GROUND_Y, Number(payload.y) || WORLD_CONFIG.GROUND_Y));
    player.y = clampedY;
    player.vx = Math.max(-effectiveSpeed * 1.8, Math.min(effectiveSpeed * 1.8, Number(payload.vx) || 0));
    player.vy = Math.max(-700, Math.min(900, Number(payload.vy) || 0));
    player.facing = payload.facing === -1 ? -1 : 1;

    if (typeof payload.isMounted === 'boolean' && player.equippedMount) {
      player.isMounted = payload.isMounted;
    }
    if (
      payload.mountState === 'idle' ||
      payload.mountState === 'takeoff' ||
      payload.mountState === 'fly' ||
      payload.mountState === 'fly_up' ||
      payload.mountState === 'fly_down' ||
      payload.mountState === 'landing'
    ) {
      player.mountState = payload.mountState;
    }

    if (Math.abs(dx) > 4) player.charging = false;

    if (now > player.attackAnimUntil && !player.charging) {
      player.anim =
        payload.anim === 'run' || payload.anim === 'jump' || payload.anim === 'fly' ? payload.anim : 'idle';
    }
  }

  public handleAttack(socketId: string, payload: AttackPayload): void {
    const player = this.players.get(socketId);
    if (!player || !player.alive) return;

    if (payload.skill === 'tactical' || payload.skill === 'ultimate') {
      this.handleSpecialSkill(player, payload.skill, payload, Date.now());
      return;
    }
    if (payload.skill === 'finisher') {
      this.handleFinisherSkill(player, payload, Date.now());
      return;
    }

    const skillType = payload.skill === 'blast' ? 'blast' : 'punch';
    const def = CLASS_DEFINITIONS[player.classId];
    const skill = def.skills[skillType];
    const skillLv = player.skillLevels[skillType] || 1;
    const effectiveCooldown = skill.cooldownMs * getSkillCooldownMultiplier(skillLv);
    const now = Date.now();

    if (skillType === 'punch') {
      if (now - player.lastPunchAt < effectiveCooldown - 30) return;
      player.lastPunchAt = now;
    } else {
      if (now - player.lastBlastAt < effectiveCooldown - 30) return;
      if (player.mp < COMBAT_CONFIG.BLAST_MP_COST) return;
      player.mp = Math.max(0, player.mp - COMBAT_CONFIG.BLAST_MP_COST);
      player.lastBlastAt = now;
    }

    player.charging = false;
    player.facing = payload.facing === -1 ? -1 : 1;
    player.anim = skillType;
    player.attackAnimUntil = now + (skillType === 'punch' ? 250 : 340);
    player.lastCombatAt = now;

    // 3-Hit Punch Combo tracker
    let comboStep: 1 | 2 | 3 = 1;
    if (skillType === 'punch') {
      if (now <= player.comboExpiresAt) {
        comboStep = player.comboStep === 1 ? 2 : player.comboStep === 2 ? 3 : 1;
      } else {
        comboStep = 1;
      }
      player.comboStep = comboStep;
      player.comboExpiresAt = now + COMBAT_CONFIG.COMBO_WINDOW_MS;
    }

    this.callbacks.onAttack({
      playerId: player.id,
      mapId: player.mapId,
      classId: player.classId,
      skill: skillType,
      skillLevel: skillLv,
      comboStep: skillType === 'punch' ? comboStep : undefined,
      x: Math.round(player.x),
      y: Math.round(player.y),
      facing: player.facing,
    });

    const levelBonus = skillType === 'punch' ? (player.level - 1) * 3 : (player.level - 1) * 5;
    const upgradeBonus =
      skillType === 'punch'
        ? player.upgrades.punch * STAT_UPGRADE_CONFIGS.punch.bonusPerLevel
        : player.upgrades.blast * STAT_UPGRADE_CONFIGS.blast.bonusPerLevel;
    const gearAtkBonus = this.computeGearAtk(player);
    const comboMult = skillType === 'punch' ? (comboStep === 3 ? 1.4 : comboStep === 2 ? 1.15 : 1.0) : 1.0;
    const eventBuffMult = player.buffAtkUntil && now < player.buffAtkUntil ? 2.0 : 1.0;
    const finalDamage = Math.round(
      (skill.damage + levelBonus + upgradeBonus + gearAtkBonus) *
        getSkillDamageMultiplier(skillLv) *
        comboMult *
        eventBuffMult
    );

    if (skillType === 'punch') {
      const rangeMult = skillLv >= 5 ? 3.2 : 1 + (skillLv - 1) * 0.15 + (comboStep === 3 ? 0.25 : 0);
      const hitAny = this.resolveMeleeAttack(player, finalDamage, Math.round(skill.range * rangeMult), skillLv, comboStep);
      if (hitAny) {
        player.mp = Math.min(player.maxMp, player.mp + COMBAT_CONFIG.PUNCH_MP_GAIN);
      }
    } else {
      const rangeMult = skillLv >= 5 ? 1.55 : 1 + (skillLv - 1) * 0.08;
      this.spawnProjectile(
        player,
        finalDamage,
        Math.round(skill.range * rangeMult),
        skill.projectileSpeed || 450,
        skill.color,
        skillLv,
        payload.targetX,
        payload.targetY
      );
    }
  }

  private handleSpecialSkill(
    player: ServerPlayer,
    skillType: 'tactical' | 'ultimate',
    payload: AttackPayload,
    now: number
  ): void {
    const def = CLASS_DEFINITIONS[player.classId];
    const skill = def.skills[skillType];
    const mpCost = skill.mpCost || 24;
    const lastAt = skillType === 'tactical' ? player.lastTacticalAt : player.lastUltimateAt;
    if (now - lastAt < skill.cooldownMs - 80) return;
    if (player.mp < mpCost) return;

    player.mp = Math.max(0, player.mp - mpCost);
    if (skillType === 'tactical') player.lastTacticalAt = now;
    else player.lastUltimateAt = now;

    player.charging = false;
    player.facing = payload.facing === -1 ? -1 : 1;
    player.anim = 'blast';
    player.attackAnimUntil = now + (skillType === 'ultimate' ? 520 : 360);
    player.lastCombatAt = now;

    const maxSkillLv = Math.max(player.skillLevels.punch || 1, player.skillLevels.blast || 1);
    const levelBonus = (player.level - 1) * 6;
    const upgradeBonus =
      Math.max(player.upgrades.punch, player.upgrades.blast) * STAT_UPGRADE_CONFIGS.blast.bonusPerLevel;
    const gearAtkBonus = this.computeGearAtk(player);
    const eventBuffMult = player.buffAtkUntil && now < player.buffAtkUntil ? 2.0 : 1.0;
    const baseDmg = Math.round(
      (skill.damage + levelBonus + upgradeBonus + gearAtkBonus) * getSkillDamageMultiplier(maxSkillLv) * eventBuffMult
    );
    const mapW = MAP_CONFIGS[player.mapId].width;
    const fromX = Math.round(player.x);
    let targetX = typeof payload.targetX === 'number' ? payload.targetX : Math.round(player.x + player.facing * 180);
    const targetY = typeof payload.targetY === 'number' ? payload.targetY : WORLD_CONFIG.GROUND_Y;

    const dealAoE = (centerX: number, radius: number, dmg: number, stunMs = 0, knockPx = 0, isCrit = false) => {
      if (player.mapId !== 'lang_linh_thu') {
        for (const m of this.monsters.values()) {
          if (!m.alive || m.mapId !== player.mapId) continue;
          if (Math.abs(m.x - centerX) <= radius) {
            this.damageMonster(m, player, dmg, 'blast', 5);
            if (stunMs > 0) {
              m.hitStunUntil = Math.max(m.hitStunUntil, Date.now() + stunMs);
              m.state = 'hit';
            }
            if (knockPx > 0) {
              const dir = m.x >= centerX ? 1 : -1;
              m.x = Math.max(120, Math.min(mapW - 120, m.x + dir * knockPx));
            }
          }
        }
      } else {
        for (const d of this.dummies.values()) {
          if (Math.abs(d.x - centerX) <= radius) {
            this.damageDummy(d, player, dmg, 'blast', 5, isCrit);
          }
        }
      }
      if (player.duelOpponentId) {
        const opp = this.players.get(player.duelOpponentId);
        if (opp && opp.alive && opp.mapId === player.mapId && Math.abs(opp.x - centerX) <= radius) {
          this.damagePvpPlayer(opp, player, dmg, 'blast', 5);
        }
      }
    };

    if (player.classId === 'thiet_quyen' && skillType === 'tactical') {
      // [U] Kim Cang Hộ Thể: 5s golden Vajra shield (-50% dmg + reflect + 15% HP heal)
      player.shieldUntil = now + 5000;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.15));
      dealAoE(player.x, 150, Math.round(baseDmg * 0.7), 600, 60);
    } else if (player.classId === 'thiet_quyen' && skillType === 'ultimate') {
      // [I] Địa Liệt Sư Tử Hống: Colossal Golden Lion Roar AoE + 2.5s Stun!
      targetX = Math.round(player.x + player.facing * 60);
      dealAoE(targetX, 340, Math.round(baseDmg * 2.2), 2500, 90, true);
    } else if (player.classId === 'phong_anh' && skillType === 'tactical') {
      // [U] Thuấn Bộ Ảo Ảnh: Instant blink behind nearest enemy + guaranteed 2.4x Crit Backstab!
      let bestX = Math.max(80, Math.min(mapW - 80, player.x + player.facing * 240));
      let bestDist = 480;
      if (player.mapId !== 'lang_linh_thu') {
        for (const m of this.monsters.values()) {
          if (!m.alive || m.mapId !== player.mapId) continue;
          const d = Math.abs(m.x - player.x);
          if (d < bestDist) {
            bestDist = d;
            bestX = Math.max(90, Math.min(mapW - 90, m.x + (m.x >= player.x ? 64 : -64)));
            targetX = Math.round(m.x);
          }
        }
      }
      player.x = bestX;
      player.facing = targetX >= player.x ? 1 : -1;
      dealAoE(targetX, 130, Math.round(baseDmg * 1.9), 3000, 0, true);
    } else if (player.classId === 'phong_anh' && skillType === 'ultimate') {
      // [I] Vạn Kiếm Quy Tông: 5 rapid sword-rain bursts over 2.0s!
      const zoneX = Math.max(120, Math.min(mapW - 120, targetX));
      targetX = zoneX;
      for (let w = 0; w < 5; w++) {
        setTimeout(() => {
          if (!player.alive) return;
          dealAoE(zoneX, 270, Math.round(baseDmg * 0.72), 250, 0, w === 4);
        }, 180 + w * 380);
      }
    } else if (player.classId === 'hoa_linh' && skillType === 'tactical') {
      // [U] Hỏa Liên Bộc Phát: 360° Fire Lotus knockback + 5s Burn DoT!
      targetX = Math.round(player.x);
      dealAoE(player.x, 235, Math.round(baseDmg * 1.35), 400, 145, true);
      const burnTargets: ServerMonster[] = [];
      if (player.mapId !== 'lang_linh_thu') {
        for (const m of this.monsters.values()) {
          if (m.alive && m.mapId === player.mapId && Math.abs(m.x - player.x) <= 260) {
            burnTargets.push(m);
          }
        }
      }
      for (let t = 1; t <= 4; t++) {
        setTimeout(() => {
          for (const bm of burnTargets) {
            if (bm.alive) this.damageMonster(bm, player, Math.round(baseDmg * 0.34), 'blast', 2);
          }
        }, t * 1000);
      }
    } else if (player.classId === 'hoa_linh' && skillType === 'ultimate') {
      // [I] Phần Thiên Hỏa Vũ: 5 colossal meteors crashing down 320ms apart!
      const zoneX = Math.max(160, Math.min(mapW - 160, targetX));
      targetX = zoneX;
      const offsets = [-150, -75, 0, 75, 150];
      offsets.forEach((ox, idx) => {
        setTimeout(() => {
          if (!player.alive) return;
          dealAoE(zoneX + ox, 145, Math.round(baseDmg * 1.15), 350, 40, idx === 2 || idx === 4);
        }, 240 + idx * 300);
      });
    }

    this.callbacks.onAttack({
      playerId: player.id,
      mapId: player.mapId,
      classId: player.classId,
      skill: skillType,
      skillLevel: 5,
      x: Math.round(player.x),
      y: Math.round(player.y),
      fromX,
      targetX,
      targetY,
      facing: player.facing,
    });
  }

  private findPriorityFinisherTarget(player: ServerPlayer): { x: number; y: number } | null {
    if (player.mapId !== 'lang_linh_thu') {
      let bestBoss: ServerMonster | null = null;
      let bestBossDist = Infinity;
      let bestMob: ServerMonster | null = null;
      let bestMobDist = Infinity;
      for (const m of this.monsters.values()) {
        if (!m.alive || m.mapId !== player.mapId) continue;
        const d = Math.abs(m.x - player.x);
        const isBoss =
          m.type === 'dai_ma_vuong' ||
          m.type === 'ma_ton_van_cot' ||
          m.type === 'cuu_vi_ho_tien' ||
          m.type.startsWith('dt_boss_');
        if (isBoss && d < bestBossDist) {
          bestBossDist = d;
          bestBoss = m;
        } else if (d < bestMobDist) {
          bestMobDist = d;
          bestMob = m;
        }
      }
      const chosen = bestBoss || bestMob;
      if (chosen) return { x: Math.round(chosen.x), y: Math.round(chosen.y) };
    } else {
      let bestDummy: ServerDummy | null = null;
      let bestDist = Infinity;
      for (const d of this.dummies.values()) {
        const dist = Math.abs(d.x - player.x);
        if (dist < bestDist) {
          bestDist = dist;
          bestDummy = d;
        }
      }
      if (bestDummy) return { x: Math.round(bestDummy.x), y: Math.round(bestDummy.y) };
    }
    return null;
  }

  private handleFinisherSkill(player: ServerPlayer, payload: AttackPayload, now: number): void {
    const def = CLASS_DEFINITIONS[player.classId];
    const skill = def.skills.finisher;
    const mpCost = skill.mpCost || 75;
    if (now - player.lastFinisherAt < skill.cooldownMs - 100) return;
    if (player.mp < mpCost) return;

    const chargeMs = skill.chargeMs || 1500;
    player.lastFinisherAt = now;
    player.charging = false;

    // Auto-face nearest Boss/enemy right at cast start (crucial for Phong Ảnh & Thiết Quyền!)
    const initialTarget = this.findPriorityFinisherTarget(player);
    if (initialTarget && (player.classId === 'phong_anh' || player.classId === 'thiet_quyen')) {
      player.facing = initialTarget.x >= player.x ? 1 : -1;
    } else {
      player.facing = payload.facing === -1 ? -1 : 1;
    }

    player.anim = 'charge';
    player.attackAnimUntil = now + chargeMs + 600;
    player.lastCombatAt = now;

    // Count allies in the same map for Thiết Quyền Spirit Bomb resonance (+10% per ally, max +50%)
    let allyCount = 0;
    for (const other of this.players.values()) {
      if (other.id !== player.id && other.alive && other.mapId === player.mapId) {
        allyCount++;
      }
    }
    const allyBonusPct = player.classId === 'thiet_quyen' ? Math.min(50, allyCount * 10) : 0;

    // Consume KI upfront (Hỏa Linh consumes 100% KI & 90% HP at release!)
    if (player.classId === 'hoa_linh') {
      player.mp = 0;
    } else {
      player.mp = Math.max(0, player.mp - mpCost);
    }

    const mapW = MAP_CONFIGS[player.mapId].width;
    const castX = Math.round(player.x);
    const castY = Math.round(player.y);
    const lockedTargetX = initialTarget
      ? initialTarget.x
      : typeof payload.targetX === 'number'
        ? Math.max(80, Math.min(mapW - 80, Math.round(payload.targetX)))
        : Math.max(80, Math.min(mapW - 80, Math.round(player.x + player.facing * 320)));

    this.pushSystemMessage(
      `🔥 ${player.name} đang tụ lực Tuyệt Kỹ Trảm Boss TOÀN MAP [${skill.name.toUpperCase()}]!`
    );

    // Phase 1: Broadcast CAST / CHARGE-UP immediately to all players on the map
    this.callbacks.onAttack({
      playerId: player.id,
      mapId: player.mapId,
      classId: player.classId,
      skill: 'finisher',
      skillLevel: 5,
      finisherPhase: 'cast',
      allyBonusPct,
      x: castX,
      y: castY,
      targetX: lockedTargetX,
      targetY: initialTarget ? initialTarget.y : WORLD_CONFIG.GROUND_Y,
      facing: player.facing,
    });

    const castClass = player.classId;
    const castMapId = player.mapId;

    // Phase 2: Release & FULL-MAP NRO Impact after chargeMs
    setTimeout(() => {
      if (!player.alive || player.mapId !== castMapId || player.classId !== castClass) return;

      const releaseNow = Date.now();
      // Re-resolve live Boss/enemy position so Spirit Bomb homes accurately & Phong Ảnh faces target cleanly!
      const liveTarget = this.findPriorityFinisherTarget(player);
      if (liveTarget && (castClass === 'phong_anh' || castClass === 'thiet_quyen')) {
        player.facing = liveTarget.x >= player.x ? 1 : -1;
      }
      const releaseFacing = player.facing;

      player.anim = 'blast';
      player.attackAnimUntil = releaseNow + 700;
      player.lastCombatAt = releaseNow;

      const maxSkillLv = Math.max(player.skillLevels.punch || 1, player.skillLevels.blast || 1);
      const levelBonus = (player.level - 1) * 16;
      const upgradeBonus =
        Math.max(player.upgrades.punch, player.upgrades.blast) * STAT_UPGRADE_CONFIGS.blast.bonusPerLevel * 2.4;
      const gearAtkBonus = this.computeGearAtk(player) * 2.6;
      const eventBuffMult = player.buffAtkUntil && releaseNow < player.buffAtkUntil ? 2.0 : 1.0;
      const basePower =
        (skill.damage + levelBonus + upgradeBonus + gearAtkBonus) *
        getSkillDamageMultiplier(maxSkillLv) *
        eventBuffMult;

      let executeTriggered = false;
      let finalTargetX = liveTarget ? liveTarget.x : lockedTargetX;
      let finalTargetY = liveTarget ? liveTarget.y : WORLD_CONFIG.GROUND_Y;

      if (castClass === 'thiet_quyen') {
        // VẠN VẬT QUY NGUYÊN (NRO Quả Cầu Kênh Khi): Homing Spirit Bomb flies straight into Boss/enemy -> FULL-MAP Golden Bagua Explosion!
        const resonanceMult = 1 + allyBonusPct / 100;
        const spiritDmg = Math.round(basePower * 3.8 * resonanceMult);

        if (player.mapId !== 'lang_linh_thu') {
          for (const m of this.monsters.values()) {
            if (!m.alive || m.mapId !== player.mapId) continue;
            const isExec = m.hp / Math.max(1, m.maxHp) <= 0.22;
            if (isExec) executeTriggered = true;
            const dmg = isExec ? Math.round(spiritDmg * 2.5) : spiritDmg;
            this.damageMonster(m, player, dmg, 'blast', 5, true);
            m.hitStunUntil = Math.max(m.hitStunUntil, Date.now() + 2600);
          }
        } else {
          for (const d of this.dummies.values()) {
            this.damageDummy(d, player, spiritDmg, 'blast', 5, true);
          }
        }
        if (player.duelOpponentId) {
          const opp = this.players.get(player.duelOpponentId);
          if (opp && opp.alive && opp.mapId === player.mapId) {
            this.damagePvpPlayer(opp, player, Math.round(spiritDmg * 0.42), 'blast', 5);
          }
        }
      } else if (castClass === 'phong_anh') {
        // PHÁ THIÊN CỰC QUANG (NRO Makankosappo): Auto-rotates hero toward Boss -> 100% Full-Map Piercing Laser Beam!
        const beamDmg = Math.round(basePower * 3.6);
        finalTargetX = liveTarget ? liveTarget.x : Math.max(40, Math.min(mapW - 40, Math.round(player.x + releaseFacing * 1200)));

        if (player.mapId !== 'lang_linh_thu') {
          for (const m of this.monsters.values()) {
            if (!m.alive || m.mapId !== player.mapId) continue;
            const inBeam =
              releaseFacing === 1 ? m.x >= player.x - 60 : m.x <= player.x + 60;
            if (inBeam) {
              const isExec = m.hp / Math.max(1, m.maxHp) <= 0.26;
              if (isExec) executeTriggered = true;
              const dmg = isExec ? Math.round(beamDmg * 2.5) : beamDmg;
              this.damageMonster(m, player, dmg, 'blast', 5, true);
              m.hitStunUntil = Math.max(m.hitStunUntil, Date.now() + 1800);
            }
          }
        } else {
          for (const d of this.dummies.values()) {
            const inBeam = releaseFacing === 1 ? d.x >= player.x - 60 : d.x <= player.x + 60;
            if (inBeam) this.damageDummy(d, player, beamDmg, 'blast', 5, true);
          }
        }
        if (player.duelOpponentId) {
          const opp = this.players.get(player.duelOpponentId);
          if (opp && opp.alive && opp.mapId === player.mapId) {
            const inBeam = releaseFacing === 1 ? opp.x >= player.x - 60 : opp.x <= player.x + 60;
            if (inBeam) this.damagePvpPlayer(opp, player, Math.round(beamDmg * 0.42), 'blast', 5);
          }
        }
      } else if (castClass === 'hoa_linh') {
        // PHẦN TÂM TỰ BẠO (NRO Tự Sát Xayda): Sacrifice 90% current HP (min 1 HP + 2.2s brief invuln) + 100% KI -> FULL-MAP Cataclysmic Nuke!
        const sacrificedHp = Math.max(0, Math.floor(player.hp * 0.9));
        if (!player.godMode) {
          player.hp = Math.max(1, player.hp - sacrificedHp);
          player.invulnUntil = Math.max(player.invulnUntil, releaseNow + 2200);
        }
        const nukeDmg = Math.round(basePower * 5.4 + sacrificedHp * 1.35);
        finalTargetX = Math.round(player.x);
        finalTargetY = Math.round(player.y);

        if (player.mapId !== 'lang_linh_thu') {
          for (const m of this.monsters.values()) {
            if (!m.alive || m.mapId !== player.mapId) continue;
            const isExec = m.hp / Math.max(1, m.maxHp) <= 0.3;
            if (isExec) executeTriggered = true;
            const dmg = isExec ? Math.round(nukeDmg * 1.6) : nukeDmg;
            this.damageMonster(m, player, dmg, 'blast', 5, true);
            m.hitStunUntil = Math.max(m.hitStunUntil, Date.now() + 2800);
          }
        } else {
          for (const d of this.dummies.values()) {
            this.damageDummy(d, player, nukeDmg, 'blast', 5, true);
          }
        }
        if (player.duelOpponentId) {
          const opp = this.players.get(player.duelOpponentId);
          if (opp && opp.alive && opp.mapId === player.mapId) {
            this.damagePvpPlayer(opp, player, Math.round(nukeDmg * 0.42), 'blast', 5);
          }
        }
      }

      this.callbacks.onAttack({
        playerId: player.id,
        mapId: player.mapId,
        classId: player.classId,
        skill: 'finisher',
        skillLevel: 5,
        finisherPhase: 'release',
        allyBonusPct,
        executeBonus: executeTriggered,
        x: Math.round(player.x),
        y: Math.round(player.y),
        targetX: finalTargetX,
        targetY: finalTargetY,
        facing: releaseFacing,
      });
    }, chargeMs);
  }

  private resolveMeleeAttack(
    player: ServerPlayer,
    damage: number,
    range: number,
    skillLv: number,
    comboStep: 1 | 2 | 3
  ): boolean {
    let hitAny = false;
    const knockMult = (skillLv >= 5 ? 2.8 : 1) * (comboStep === 3 ? 1.7 : 1);
    const yTolerance = skillLv >= 5 ? 140 : 76;
    if (player.mapId !== 'lang_linh_thu') {
      const mapW = MAP_CONFIGS[player.mapId].width;
      for (const monster of this.monsters.values()) {
        if (!monster.alive || monster.mapId !== player.mapId) continue;
        const def = MONSTER_DEFINITIONS[monster.type];
        const dx = monster.x - player.x;
        const dy = Math.abs(monster.y - player.y);
        const effectiveRange = range + def.width * 0.5;
        const inFront = player.facing === 1 ? dx >= -30 && dx <= effectiveRange : dx <= 30 && dx >= -effectiveRange;
        const isBigOrFly =
          monster.type === 'dai_ma_vuong' ||
          monster.type === 'ma_ton_van_cot' ||
          monster.type === 'cuu_vi_ho_tien' ||
          monster.type === 'huyet_anh_yeu' ||
          monster.type === 'tinh_linh_may' ||
          monster.type === 'tien_nu_hoa_dao';
        if (inFront && dy <= (isBigOrFly ? Math.max(yTolerance, 195) : yTolerance)) {
          hitAny = true;
          this.damageMonster(monster, player, damage, 'punch', skillLv, comboStep === 3);
          const isBoss =
            monster.type === 'dai_ma_vuong' ||
            monster.type === 'ma_ton_van_cot' ||
            monster.type === 'cuu_vi_ho_tien';
          const kb = isBoss ? 2 : monster.type === 'ma_thu' || monster.type === 'cu_ma_nham_giap' ? 6 : 16;
          const minX = player.mapId === 'map_thien_tien_dao' ? THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40 : 120;
          monster.x = Math.max(minX, Math.min(mapW - 120, monster.x + player.facing * Math.round(kb * knockMult)));
        }
      }
    } else if (player.mapId === 'lang_linh_thu') {
      for (const dummy of this.dummies.values()) {
        const dx = dummy.x - player.x;
        const dy = Math.abs(dummy.y - player.y);
        const effectiveRange = range + 38;
        const inFront = player.facing === 1 ? dx >= -24 && dx <= effectiveRange : dx <= 24 && dx >= -effectiveRange;
        if (inFront && dy <= yTolerance) {
          hitAny = true;
          this.damageDummy(dummy, player, damage, 'punch', skillLv, comboStep === 3);
        }
      }
    }

    // Solo 1v1 PvP melee hit check!
    if (player.duelOpponentId) {
      const opp = this.players.get(player.duelOpponentId);
      if (opp && opp.alive && opp.mapId === player.mapId) {
        const dx = opp.x - player.x;
        const dy = Math.abs(opp.y - player.y);
        const effectiveRange = range + 42;
        const inFront = player.facing === 1 ? dx >= -28 && dx <= effectiveRange : dx <= 28 && dx >= -effectiveRange;
        if (inFront && dy <= yTolerance) {
          hitAny = true;
          this.damagePvpPlayer(opp, player, damage, 'punch', skillLv);
        }
      }
    }
    return hitAny;
  }

  private damageDummy(
    dummy: ServerDummy,
    attacker: ServerPlayer,
    damage: number,
    skill: 'punch' | 'blast',
    skillLevel: number,
    isCrit = false
  ): void {
    const now = Date.now();
    dummy.lastHitAt = now;
    dummy.hp = Math.max(1, dummy.hp - damage);
    this.callbacks.onDamage({
      mapId: 'lang_linh_thu',
      targetType: 'dummy',
      targetId: dummy.id,
      attackerId: attacker.id,
      amount: damage,
      x: dummy.x,
      y: dummy.y - 78,
      isCrit,
      skill,
      skillLevel,
    });
  }

  private spawnProjectile(
    player: ServerPlayer,
    damage: number,
    maxDistance: number,
    speed: number,
    color: string,
    skillLevel: number,
    targetX?: number,
    targetY?: number
  ): void {
    const id = `proj_${this.nextProjectileId++}`;
    const startX = player.x + player.facing * (skillLevel >= 5 ? 46 : 28);
    const startY = player.y - (skillLevel >= 5 ? 54 : 34);

    let vx = player.facing * speed;
    let vy = 0;
    if (typeof targetX === 'number' && typeof targetY === 'number') {
      const dx = targetX - startX;
      const dy = targetY - startY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
      }
    }

    this.projectiles.set(id, {
      id,
      ownerId: player.id,
      mapId: player.mapId,
      classId: player.classId,
      skillLevel,
      x: startX,
      y: startY,
      vx,
      vy,
      facing: vx >= 0 ? 1 : -1,
      color,
      damage,
      maxDistance,
      traveled: 0,
      splashRadius: skillLevel >= 5 ? 210 : player.classId === 'hoa_linh' ? 68 : 28,
      hitIds: new Set(),
    });
  }

  private damageMonster(
    monster: ServerMonster,
    attacker: ServerPlayer,
    damage: number,
    skill: 'punch' | 'blast',
    skillLevel: number,
    isCrit = false
  ): void {
    if (!monster.alive) return;
    const now = Date.now();
    // Gấu Trúc Đạo Tặc front bamboo-staff guard reduces frontal damage by 30%!
    let finalDamage = damage;
    if (
      monster.type === 'gau_truc_dao_tac' &&
      now >= monster.hitStunUntil &&
      Math.sign(attacker.x - monster.x) === monster.facing
    ) {
      finalDamage = Math.max(1, Math.round(damage * 0.7));
    }

    monster.hp = Math.max(0, monster.hp - finalDamage);
    monster.contributors.set(attacker.id, now);
    if (!monster.damageByPlayer) monster.damageByPlayer = new Map();
    monster.damageByPlayer.set(attacker.id, (monster.damageByPlayer.get(attacker.id) || 0) + finalDamage);
    monster.aggroTargetId = attacker.id;
    monster.aggroExpiresAt = now + 9000;
    monster.lastDamagedAt = now;
    attacker.lastCombatAt = now;

    // NRO-style hit-stun + physical knockback (Raid Bosses resist hit-stun & heavy knockback)
    const isBoss =
      monster.type === 'dai_ma_vuong' ||
      monster.type === 'ma_ton_van_cot' ||
      monster.type === 'cuu_vi_ho_tien';
    const pushDir = monster.x >= attacker.x ? 1 : -1;
    const kb = isBoss ? 5 : skill === 'blast' ? 28 : 18;
    const mapW = MAP_CONFIGS[monster.mapId].width;
    const minX = monster.mapId === 'map_thien_tien_dao' ? THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40 : 120;
    monster.x = Math.max(minX, Math.min(mapW - 120, monster.x + pushDir * kb));
    if (!isBoss) {
      monster.hitStunUntil = Math.max(monster.hitStunUntil, now + (skill === 'blast' ? 210 : 160));
      monster.state = 'hit';
      monster.facing = -pushDir as 1 | -1;
    }

    this.callbacks.onDamage({
      mapId: monster.mapId,
      targetType: 'monster',
      targetId: monster.id,
      attackerId: attacker.id,
      amount: finalDamage,
      x: Math.round(monster.x),
      y: Math.round(monster.y - MONSTER_DEFINITIONS[monster.type].height * 0.85),
      isCrit,
      skill,
      skillLevel,
    });

    if (monster.hp <= 0) {
      this.killMonster(monster, attacker);
    }
  }

  private updateQuestProgressForKill(player: ServerPlayer, monsterType: MonsterTypeId): void {
    for (const qDef of QUEST_DEFINITIONS) {
      if (qDef.targetMonster !== monsterType) continue;
      const st = player.quests[qDef.id];
      if (!st || st.status !== 'active') continue;
      st.progress = Math.min(qDef.targetCount, st.progress + 1);
      if (st.progress >= qDef.targetCount) {
        st.status = 'completed';
        this.pushSystemMessage(`${player.name} đã hoàn thành mục tiêu "${qDef.title}"! Hãy về gặp Trưởng Làng để nhận thưởng.`);
      }
    }
  }

  private killMonster(monster: ServerMonster, killer: ServerPlayer): void {
    const now = Date.now();
    const def = MONSTER_DEFINITIONS[monster.type];
    monster.alive = false;
    monster.state = 'dead';
    const isBoss =
      monster.type === 'dai_ma_vuong' ||
      monster.type === 'ma_ton_van_cot' ||
      monster.type === 'cuu_vi_ho_tien' ||
      monster.type === 'hac_sat_ma_ton' ||
      monster.type === 'hac_long_ma_de';
    monster.respawnAt =
      monster.type === 'hac_long_ma_de'
        ? now + 999999999
        : now + (monster.type === 'hac_sat_ma_ton' ? 90000 : isBoss ? 60000 : WORLD_CONFIG.MONSTER_RESPAWN_MS);

    this.grantRewards(killer, def.exp, def.gold);
    if (monster.type === 'hac_long_ma_de') {
      this.handleWorldBossDefeated(monster, killer);
    } else if (monster.type === 'hac_sat_ma_ton') {
      killer.gems = (killer.gems || 0) + 15;
      this.grantRandomDisciple(killer, false);
      for (const [contributorId, hitTime] of monster.contributors.entries()) {
        if (contributorId === killer.id || now - hitTime > 45000) continue;
        const ally = this.players.get(contributorId);
        if (ally && ally.mapId === 'vo_anh_ma_coc') {
          this.grantRandomDisciple(ally, false);
        }
      }
    } else if (monster.type === 'dai_ma_vuong') {
      killer.gems = (killer.gems || 0) + 15;
      this.persistPlayer(killer);
      this.pushSystemMessage(`🏆 CHẤN ĐỘNG VÕ LÂM! ${killer.name} đã hạ gục ĐẠI MA VƯƠNG! (+2.500 EXP, +1.200 Vàng, +15 💎)`);
    } else if (monster.type === 'ma_ton_van_cot') {
      killer.gems = (killer.gems || 0) + 12;
      this.persistPlayer(killer);
      this.pushSystemMessage(`💀 THẦN TÍCH CẤM ĐỊA! ${killer.name} đã tiêu diệt MA TÔN VẠN CỐT! (+2.200 EXP, +1.000 Vàng, +12 💎)`);
    } else if (monster.type === 'cuu_vi_ho_tien') {
      killer.gems = (killer.gems || 0) + 16;
      this.persistPlayer(killer);
      this.pushSystemMessage(`🌸 TIÊN GIỚI CHẤN ĐỘNG! ${killer.name} đã phong ấn BOSS CỬU VĨ HỒ TIÊN! (+2.600 EXP, +1.400 Vàng, +16 💎)`);
    }

    // Data-driven material drops for Thần Tiên Đảo
    const dropEntry = THAN_TIEN_DAO_CONFIG.DROPS[monster.type];
    if (dropEntry && Math.random() <= dropEntry.chance) {
      killer.gold += dropEntry.goldValue;
      this.persistPlayer(killer);
      this.pushSystemMessage(`✨ [Thần Tiên Đảo] ${killer.name} nhận được [${dropEntry.itemName}] (+${dropEntry.goldValue} Vàng)!`);
    }

    // Event Power-Up Item Drops (Đào Tiên Ngàn Năm, Long Huyết Đan, Ngọc Bội Tụ Linh, Hồ Hỏa Linh Châu!)
    const mapTier = MAP_UNLOCK_REQUIREMENTS[monster.mapId]?.tier || 1;
    let droppedEventId: string | null = null;
    if (isBoss) {
      droppedEventId = Math.random() <= 0.85 ? 'evt_ho_hoa_chau' : 'evt_long_huyet';
    } else {
      const roll = Math.random();
      if (mapTier >= 2 && roll < 0.12) {
        droppedEventId = 'evt_long_huyet';
      } else if (roll < 0.28) {
        droppedEventId = 'evt_dao_tien';
      } else if (roll < 0.44) {
        droppedEventId = 'evt_ngoc_tu_linh';
      }
    }
    if (droppedEventId && EVENT_ITEM_DEFINITIONS[droppedEventId]) {
      const eDef = EVENT_ITEM_DEFINITIONS[droppedEventId];
      killer.eventItems[droppedEventId] = (killer.eventItems[droppedEventId] || 0) + 1;
      this.persistPlayer(killer);
      this.pushSystemMessage(`🎁 [Vật Phẩm Sự Kiện] ${killer.name} nhặt được [${eDef.name}]! Mở Túi Đồ (B) để sử dụng tăng sức mạnh!`);
    }

    // Enhancement Stones & Protection Charm Drops!
    killer.enhanceMaterials = killer.enhanceMaterials || {};
    let droppedMat: EnhanceMaterialId | null = null;
    let droppedMatQty = 1;
    if (isBoss) {
      droppedMat = 'stone_mythic';
      droppedMatQty = 2;
      if (Math.random() <= 0.45) {
        killer.enhanceMaterials.charm_protect = (killer.enhanceMaterials.charm_protect || 0) + 1;
        this.pushSystemMessage(`🧧 [Cường Hóa] ${killer.name} nhặt được [Bùa Bảo Hộ Cường Hóa] từ Boss!`);
      }
    } else if (mapTier >= 2 && Math.random() <= 0.24) {
      droppedMat = 'stone_epic';
    } else if (Math.random() <= 0.34) {
      droppedMat = 'stone_basic';
    }
    if (droppedMat) {
      killer.enhanceMaterials[droppedMat] = (killer.enhanceMaterials[droppedMat] || 0) + droppedMatQty;
      this.persistPlayer(killer);
      this.pushSystemMessage(
        `💎 [Đá Cường Hóa] ${killer.name} nhặt được +${droppedMatQty} [${ENHANCE_MATERIALS[droppedMat].name}]!`
      );
    }
    this.updateQuestProgressForKill(killer, monster.type);

    for (const [contributorId, hitTime] of monster.contributors.entries()) {
      if (contributorId === killer.id) continue;
      if (now - hitTime > 12000) continue;
      const ally = this.players.get(contributorId);
      if (ally) {
        this.grantRewards(ally, Math.max(1, Math.floor(def.exp * 0.5)), Math.max(1, Math.floor(def.gold * 0.5)));
        this.updateQuestProgressForKill(ally, monster.type);
      }
    }
    monster.contributors.clear();

    this.callbacks.onMonsterDied({
      monsterId: monster.id,
      x: Math.round(monster.x),
      y: Math.round(monster.y),
      killerName: killer.name,
      exp: def.exp,
      gold: def.gold,
    });

    if (this.dtActiveRun && this.isDoanhTraiMap(monster.mapId)) {
      const stageMap = monster.mapId;
      const aliveInStage = Array.from(this.monsters.values()).filter((m) => m.alive && m.mapId === stageMap).length;
      if (aliveInStage === 0 && !this.dtStageCleared.has(stageMap)) {
        this.dtStageCleared.add(stageMap);
        for (const pid of this.dtRunMembers) {
          const member = this.players.get(pid);
          if (!member) continue;
          if (!member.alive) {
            member.alive = true;
            member.hp = member.maxHp;
            member.mp = member.maxMp;
            member.anim = 'idle';
            member.respawnAt = undefined;
          }
          if (stageMap !== 'dt_map4') {
            member.gems = (member.gems || 0) + 2;
            this.grantRewards(member, 650, 380);
          }
        }
        if (stageMap !== 'dt_map4') {
          this.pushSystemMessage(
            `🔓 [DOANH TRẠI] Đã quét sạch ${MAP_CONFIGS[stageMap].name}! Cổng bên phải ĐÃ MỞ — Toàn đội được hồi sinh & thưởng +380 Vàng, +2 Ngọc!`
          );
        } else {
          const elapsedSec = Math.max(1, Math.round((Date.now() - this.dtRunStartedAt) / 1000));
          const mins = Math.floor(elapsedSec / 60);
          const secs = elapsedSec % 60;
          const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          const evPool = ['evt_dao_tien', 'evt_long_huyet', 'evt_ngoc_tu_linh', 'evt_ho_hoa_chau'];
          for (const pid of this.dtRunMembers) {
            const member = this.players.get(pid);
            if (!member) continue;
            member.doanhTraiClears = (member.doanhTraiClears || 0) + 1;
            if (!member.bestDoanhTraiSec || elapsedSec < member.bestDoanhTraiSec) {
              member.bestDoanhTraiSec = elapsedSec;
            }
            member.gems = (member.gems || 0) + 10;
            const bonusEv = evPool[Math.floor(Math.random() * evPool.length)];
            member.eventItems = member.eventItems || {};
            member.eventItems[bonusEv] = (member.eventItems[bonusEv] || 0) + 1;
            member.eventItems['evt_ho_hoa_chau'] = (member.eventItems['evt_ho_hoa_chau'] || 0) + 1;
            this.grantRewards(member, 6000, 4000);
          }
          this.pushSystemMessage(
            `🏆 [CHIẾN THẮNG DOANH TRẠI] Toàn đội đã hạ Chiến Thần Thiết Ma & phá đảo 4 Ải trong ${timeStr}! Mỗi thành viên nhận +4.000 Vàng, +6.000 EXP, +10 Ngọc & Hồ Hỏa Linh Châu!`
          );
          setTimeout(() => {
            if (this.dtActiveRun) {
              this.endDoanhTraiRun(true, '🏯 Đã hoàn tất Doanh Trại Thí Luyện! Đưa toàn đội trở về Làng Linh Thú...');
            }
          }, 4500);
        }
      }
    }
  }

  private grantRewards(player: ServerPlayer, expGain: number, goldGain: number): void {
    player.exp += expGain;
    player.availableExp += expGain;
    player.gold += goldGain;

    // Auto-level up if exp reaches expToNext (while keeping availableExp for player's own upgrades/breakthroughs)
    const threshold = player.expToNext * 1.5;
    if (player.exp >= threshold) {
      player.exp -= player.expToNext;
      player.level += 1;
      player.expToNext = getLevelBreakthroughCost(player.level);
      player.maxHp = this.computeMaxHp(player);
      player.hp = player.maxHp;

      this.callbacks.onPlayerLevelUp({
        playerId: player.id,
        mapId: player.mapId,
        name: player.name,
        level: player.level,
        x: Math.round(player.x),
        y: Math.round(player.y),
      });
      this.pushSystemMessage(`${player.name} đã đột phá lên Cấp ${player.level}!`);
    }
    this.persistPlayer(player);
  }

  public handleChat(socketId: string, rawText: string, channelMode: 'world' | 'map' = 'world'): void {
    const player = this.players.get(socketId);
    if (!player) return;
    const text = String(rawText || '').trim().slice(0, 140);
    if (!text) return;

    const msg: ChatMessage = {
      id: `chat_${this.nextChatId++}`,
      channel: channelMode === 'map' ? 'Map' : 'Thế Giới',
      sender: player.name,
      text,
      timestamp: Date.now(),
      playerId: player.id,
      mapId: player.mapId,
    };
    this.chatHistory.push(msg);
    if (this.chatHistory.length > 50) this.chatHistory.shift();
    this.callbacks.onChat(msg);
  }

  private pushRedAnnouncement(text: string): void {
    const msg: ChatMessage = {
      id: `chat_${this.nextChatId++}`,
      channel: 'Loa Đỏ',
      sender: 'LOA ĐỎ TOÀN SERVER',
      text,
      timestamp: Date.now(),
    };
    this.chatHistory.push(msg);
    if (this.chatHistory.length > 50) this.chatHistory.shift();
    this.callbacks.onChat(msg);
  }

  public spawnWorldBoss(force = false): void {
    const existing = Array.from(this.monsters.values()).find((m) => m.type === 'hac_long_ma_de' && m.alive);
    if (existing) {
      if (force) {
        this.pushRedAnnouncement('🔥 Hắc Long Ma Đế vẫn đang hoành hành tại Rừng Linh Thú! Mau hợp lực tiêu diệt!');
      }
      return;
    }
    const def = MONSTER_DEFINITIONS.hac_long_ma_de;
    const id = `wb_hac_long_${this.worldBossSeq++}`;
    this.monsters.set(id, {
      id,
      mapId: 'rung_linh_thu',
      type: 'hac_long_ma_de',
      name: def.name,
      x: 1380,
      y: WORLD_CONFIG.GROUND_Y,
      spawnX: 1380,
      facing: -1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      alive: true,
      state: 'idle',
      bossPhase: 1,
      patrolDir: -1,
      patrolTimer: 1500,
      lastAttackAt: 0,
      lastBlastAt: 0,
      actionAnimUntil: 0,
      hitStunUntil: 0,
      aggroExpiresAt: 0,
      lastDamagedAt: 0,
      contributors: new Map(),
      damageByPlayer: new Map(),
    });
    this.nextWorldBossAt = Date.now() + (22 + Math.random() * 8) * 60 * 1000;
    this.pushRedAnnouncement(
      '🔥 Hắc Long Ma Đế vừa xuất hiện tại Rừng Linh Thú! Toàn server mau ùa về săn Boss đoạt Rồng Vàng & Phượng Hoàng Lửa!'
    );
  }

  private tryDropExclusiveMount(player: ServerPlayer, chance: number, label: string): void {
    if (Math.random() > chance) return;
    player.unlockedMounts = player.unlockedMounts || ['mount_hac_tien'];
    const pool = ['mount_rong_vang', 'mount_phuong_hoang'].filter((m) => !player.unlockedMounts.includes(m));
    const picked = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : Math.random() < 0.5 ? 'mount_rong_vang' : 'mount_phuong_hoang';
    const mDef = MOUNT_DEFINITIONS[picked];
    if (!mDef) return;
    if (!player.unlockedMounts.includes(picked)) {
      player.unlockedMounts.push(picked);
      player.equippedMount = picked;
      player.maxHp = this.computeMaxHp(player);
      this.persistPlayer(player);
      this.pushRedAnnouncement(
        `🐉🔥 CHẤN ĐỘNG TOÀN SERVER! ${player.name} (${label}) đã rơi THÚ CƯỠI ĐỘC QUYỀN [${mDef.name}] từ Hắc Long Ma Đế!`
      );
    } else {
      player.gold += 8000;
      this.persistPlayer(player);
      this.pushSystemMessage(`✨ ${player.name} đã sở hữu [${mDef.name}], tự động quy đổi +8.000 Vàng!`);
    }
  }

  private handleWorldBossDefeated(monster: ServerMonster, killer: ServerPlayer): void {
    const dmgMap = monster.damageByPlayer || new Map<string, number>();
    let topDpsId: string | null = null;
    let topDpsVal = 0;
    for (const [pid, dmg] of dmgMap.entries()) {
      if (dmg > topDpsVal && this.players.has(pid)) {
        topDpsVal = dmg;
        topDpsId = pid;
      }
    }
    const topPlayer = topDpsId ? this.players.get(topDpsId) || killer : killer;
    const rewardPlayer = (p: ServerPlayer, gold: number, mythic: number, charm: number) => {
      p.gold += gold;
      p.gems = (p.gems || 0) + 20;
      p.enhanceMaterials = p.enhanceMaterials || {};
      p.enhanceMaterials.stone_mythic = (p.enhanceMaterials.stone_mythic || 0) + mythic;
      p.enhanceMaterials.charm_protect = (p.enhanceMaterials.charm_protect || 0) + charm;
      this.persistPlayer(p);
    };

    rewardPlayer(killer, 15000, 5, 3);
    this.tryDropExclusiveMount(killer, 0.35, 'Last-Hit');

    if (topPlayer.id !== killer.id) {
      rewardPlayer(topPlayer, 15000, 5, 3);
      this.tryDropExclusiveMount(topPlayer, 0.35, 'Top 1 Sát Thương');
    } else {
      // Same player got both Top 1 DPS & Last-Hit -> bonus roll!
      this.tryDropExclusiveMount(topPlayer, 0.25, 'Top 1 Sát Thương');
    }

    for (const [pid, dmg] of dmgMap.entries()) {
      if (pid === killer.id || pid === topPlayer.id) continue;
      if (dmg < monster.maxHp * 0.01) continue;
      const p = this.players.get(pid);
      if (!p) continue;
      p.gold += 3000;
      p.enhanceMaterials = p.enhanceMaterials || {};
      p.enhanceMaterials.stone_epic = (p.enhanceMaterials.stone_epic || 0) + 3;
      this.persistPlayer(p);
      this.tryDropExclusiveMount(p, 0.05, 'Tham Gia Săn Boss');
    }

    this.pushRedAnnouncement(
      `🏆 WORLD BOSS HẮC LONG MA ĐẾ ĐÃ BỊ TIÊU DIỆT! Last-Hit: ${killer.name} • Top 1 Sát Thương: ${topPlayer.name} (${topDpsVal.toLocaleString('vi-VN')} dmg)!`
    );

    const wbId = monster.id;
    setTimeout(() => {
      this.monsters.delete(wbId);
    }, 4000);
    this.nextWorldBossAt = Date.now() + (20 + Math.random() * 10) * 60 * 1000;
  }

  private pushSystemMessage(text: string): void {
    const msg: ChatMessage = {
      id: `chat_${this.nextChatId++}`,
      channel: 'Hệ Thống',
      sender: 'Hệ Thống',
      text,
      timestamp: Date.now(),
    };
    this.chatHistory.push(msg);
    if (this.chatHistory.length > 50) this.chatHistory.shift();
    this.callbacks.onChat(msg);
  }

  private sanitizeName(raw: string, fallback: string): string {
    const cleaned = String(raw || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 16);
    return cleaned || fallback;
  }

  // === TIỂU SƯ ĐỆ (ĐỆ TỬ ĐỒNG HÀNH — NGẪU NHIÊN 1 TRONG 3 PHÁI) ===
  private grantRandomDisciple(player: ServerPlayer, forceReroll = false): void {
    const classes: MartialClassId[] = ['thiet_quyen', 'phong_anh', 'hoa_linh'];
    if (player.disciple && !forceReroll) {
      this.grantDiscipleExp(player, 5000);
      player.gold += 2500;
      player.gems = (player.gems || 0) + 15;
      this.persistPlayer(player);
      this.pushSystemMessage(
        `🌟 ${player.name} hạ gục HẮC SÁT MA TÔN! Tiểu Sư Đệ nhận +5.000 EXP (Lv.${player.disciple.level}) + 2.500 Vàng + 15 💎!`
      );
      return;
    }

    const rolledClass = classes[Math.floor(Math.random() * classes.length)];
    const clsName = CLASS_DEFINITIONS[rolledClass].name;
    const disciple: DiscipleState = {
      classId: rolledClass,
      name: `Tiểu Sư Đệ (${clsName})`,
      level: 1,
      exp: 0,
      maxExp: getDiscipleExpRequired(1),
      mode: 'attack',
      x: Math.round(player.x - player.facing * 58),
      y: Math.round(player.y),
      facing: player.facing,
      anim: 'idle',
      hp: 300,
      maxHp: 300,
      atk: 26,
    };
    player.disciple = disciple;
    player.maxHp = this.computeMaxHp(player);
    player.hp = player.maxHp;
    this.persistPlayer(player);
    this.pushSystemMessage(
      `🎉 CHẤN ĐỘNG VÕ LÂM! ${player.name} đã thu phục thành công [Tiểu Sư Đệ – Phái ${clsName}]! Bấm [P] để điều khiển Đệ Tử!`
    );
  }

  private grantDiscipleExp(player: ServerPlayer, amount: number): void {
    const d = player.disciple;
    if (!d) return;
    d.exp += amount;
    let leveled = false;
    while (d.exp >= d.maxExp && d.level < 99) {
      d.exp -= d.maxExp;
      d.level += 1;
      d.maxExp = getDiscipleExpRequired(d.level);
      d.maxHp = 300 + (d.level - 1) * 45;
      d.hp = d.maxHp;
      d.atk = 26 + (d.level - 1) * 8;
      leveled = true;
    }
    if (leveled) {
      player.maxHp = this.computeMaxHp(player);
      this.pushSystemMessage(
        `✨ Tiểu Sư Đệ của ${player.name} đột phá lên Cấp ${d.level} (${getDiscipleRankTitle(d.level)})!`
      );
      this.persistPlayer(player);
    }
  }

  // === CƯỜNG HÓA TRANG BỊ (+1 -> +10) & MUA ĐÁ CƯỜNG HÓA ===
  public buyEnhanceMaterial(
    socketId: string,
    matId: EnhanceMaterialId
  ): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    const mat = ENHANCE_MATERIALS[matId];
    if (!mat || !mat.shopPrice) return { ok: false, reason: 'Nguyên liệu này chỉ rơi từ Boss!' };
    if (player.gold < mat.shopPrice) {
      return { ok: false, reason: `Không đủ Vàng (cần ${mat.shopPrice.toLocaleString('vi-VN')} Vàng)!` };
    }
    player.gold -= mat.shopPrice;
    player.enhanceMaterials = player.enhanceMaterials || {};
    player.enhanceMaterials[matId] = (player.enhanceMaterials[matId] || 0) + 1;
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  public enhanceSlot(
    socketId: string,
    slot: EquipSlot,
    useCharm: boolean
  ): { ok: boolean; success?: boolean; newLevel?: number; demoted?: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };

    const equippedId =
      slot === 'weapon'
        ? player.equippedWeapon
        : slot === 'armor'
          ? player.equippedArmor
          : slot === 'pants'
            ? player.equippedPants
            : player.equippedHead;
    if (!equippedId || !EQUIPMENT_DEFINITIONS[equippedId]) {
      return { ok: false, reason: 'Hãy mặc trang bị vào ô này trước khi cường hóa!' };
    }

    player.enhanceLevels = player.enhanceLevels || {};
    player.enhanceMaterials = player.enhanceMaterials || {};
    const curLv = player.enhanceLevels[slot] || 0;
    if (curLv >= 10) return { ok: false, reason: 'Trang bị này đã đạt cấp Cường Hóa tối đa (+10 MAX)!' };

    const cfg = ENHANCE_LEVEL_CONFIGS[curLv + 1];
    if (!cfg) return { ok: false, reason: 'Cấp cường hóa không hợp lệ.' };
    if (player.gold < cfg.goldCost) {
      return { ok: false, reason: `Không đủ Vàng (cần ${cfg.goldCost.toLocaleString('vi-VN')} Vàng)!` };
    }
    const haveMat = player.enhanceMaterials[cfg.materialId] || 0;
    if (haveMat < cfg.materialQty) {
      return { ok: false, reason: `Thiếu ${cfg.materialQty}x [${ENHANCE_MATERIALS[cfg.materialId].name}]!` };
    }
    const wantCharm = Boolean(useCharm && cfg.canDemote);
    if (wantCharm && (player.enhanceMaterials.charm_protect || 0) < 1) {
      return { ok: false, reason: 'Bạn không có Bùa Bảo Hộ Cường Hóa!' };
    }

    // Consume resources
    player.gold -= cfg.goldCost;
    player.enhanceMaterials[cfg.materialId] = haveMat - cfg.materialQty;
    if (wantCharm) {
      player.enhanceMaterials.charm_protect = (player.enhanceMaterials.charm_protect || 1) - 1;
    }

    const itemName = EQUIPMENT_DEFINITIONS[equippedId].name;
    const roll = Math.random();
    if (roll <= cfg.successRate) {
      const nextLv = curLv + 1;
      player.enhanceLevels[slot] = nextLv;
      player.maxHp = this.computeMaxHp(player);
      player.hp = Math.min(player.maxHp, player.hp + 100);
      this.persistPlayer(player);
      if (nextLv >= 7) {
        this.pushSystemMessage(
          `🔥 CHẤN ĐỘNG LÒ RÈN! ${player.name} vừa cường hóa thành công [${itemName} +${nextLv}] — Hào quang bùng sáng!`
        );
      }
      return { ok: true, success: true, newLevel: nextLv, demoted: false, player: this.serializePlayer(player) };
    } else {
      let demoted = false;
      let nextLv = curLv;
      if (cfg.canDemote && !wantCharm && curLv > 0) {
        nextLv = curLv - 1;
        player.enhanceLevels[slot] = nextLv;
        demoted = true;
      }
      player.maxHp = this.computeMaxHp(player);
      player.hp = Math.min(player.maxHp, player.hp);
      this.persistPlayer(player);
      return {
        ok: true,
        success: false,
        newLevel: nextLv,
        demoted,
        player: this.serializePlayer(player),
        reason: demoted
          ? `Rất tiếc! Cường hóa thất bại — [${itemName}] tụt xuống +${nextLv}!`
          : wantCharm
            ? `Cường hóa thất bại — Bùa Bảo Hộ đã giữ nguyên cấp +${curLv}!`
            : `Cường hóa thất bại — giữ nguyên cấp +${curLv}!`,
      };
    }
  }

  public setDiscipleMode(socketId: string, mode: DiscipleMode): { ok: boolean; player?: PlayerState; reason?: string } {
    const player = this.players.get(socketId);
    if (!player) return { ok: false, reason: 'Không tìm thấy nhân vật.' };
    if (!player.disciple) {
      return { ok: false, reason: 'Bạn chưa có Tiểu Sư Đệ! Hãy sang Vô Ảnh Ma Cốc (bên trái làng) hạ Boss Hắc Sát Ma Tôn!' };
    }
    player.disciple.mode = mode;
    if (mode !== 'rest') {
      player.disciple.x = Math.round(player.x - player.facing * 58);
      player.disciple.y = Math.round(player.y);
      player.disciple.facing = player.facing;
    }
    player.maxHp = this.computeMaxHp(player);
    player.hp = Math.min(player.maxHp, player.hp);
    this.persistPlayer(player);
    return { ok: true, player: this.serializePlayer(player) };
  }

  private updateDisciples(now: number, dt: number): void {
    for (const p of this.players.values()) {
      const d = p.disciple;
      if (!d || d.mode === 'rest' || !p.alive) continue;

      const mapW = MAP_CONFIGS[p.mapId].width;
      const followTargetX = Math.max(40, Math.min(mapW - 40, p.x - p.facing * 62));
      const followTargetY = p.y;

      // Protect mode: heal & restore KI for Master every 12s (or faster when Master < 50% HP)
      if (d.mode === 'protect') {
        const lastHeal = p.discipleLastHealAt || 0;
        const needHeal = p.hp < p.maxHp * 0.85 || p.mp < p.maxMp * 0.7;
        if (needHeal && now - lastHeal >= 12000) {
          p.discipleLastHealAt = now;
          p.discipleAnimUntil = now + 900;
          d.anim = 'protect';
          const healHp = Math.round(p.maxHp * 0.15);
          p.hp = Math.min(p.maxHp, p.hp + healHp);
          p.mp = Math.min(p.maxMp, p.mp + 25);
          this.pushSystemMessage(`🛡️ Tiểu Sư Đệ truyền Chân Khí hồi +${healHp} HP & +25 KI cho ${p.name}!`);
        }
      }

      // Find combat target in Attack or Protect mode
      let targetMob: ServerMonster | null = null;
      let targetDummy: ServerDummy | null = null;
      const searchRange = d.mode === 'attack' ? 460 : d.mode === 'protect' ? 210 : 0;
      if (searchRange > 0) {
        if (p.mapId !== 'lang_linh_thu') {
          let bestDist = searchRange;
          for (const m of this.monsters.values()) {
            if (!m.alive || m.mapId !== p.mapId) continue;
            const distToMaster = Math.abs(m.x - p.x);
            if (distToMaster < bestDist) {
              bestDist = distToMaster;
              targetMob = m;
            }
          }
        } else if (d.mode === 'attack') {
          let bestDist = 300;
          for (const dm of this.dummies.values()) {
            const distToMaster = Math.abs(dm.x - p.x);
            if (distToMaster < bestDist) {
              bestDist = distToMaster;
              targetDummy = dm;
            }
          }
        }
      }

      const combatTargetX = targetMob ? targetMob.x : targetDummy ? targetDummy.x : null;
      const desiredX = combatTargetX !== null ? combatTargetX + (d.x < combatTargetX ? -54 : 54) : followTargetX;
      const desiredY = combatTargetX !== null ? WORLD_CONFIG.GROUND_Y : followTargetY;
      const dx = desiredX - d.x;
      const dy = desiredY - d.y;
      const moveSpeed = 275;

      if (Math.abs(dx) > 14) {
        d.x = Math.max(36, Math.min(mapW - 36, d.x + Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt)));
        d.facing = dx >= 0 ? 1 : -1;
      } else if (combatTargetX !== null) {
        d.facing = combatTargetX >= d.x ? 1 : -1;
      } else {
        d.facing = p.facing;
      }

      if (Math.abs(dy) > 8) {
        d.y += Math.sign(dy) * Math.min(Math.abs(dy), 320 * dt);
      } else {
        d.y = desiredY;
      }

      // Autonomous attack strike
      if ((targetMob || targetDummy) && Math.abs(dx) <= 92 && now - (p.discipleLastAttackAt || 0) >= 1250) {
        p.discipleLastAttackAt = now;
        p.discipleAnimUntil = now + 420;
        const useBlast = Math.random() < 0.42;
        d.anim = useBlast ? 'blast' : 'punch';
        const masterScale = Math.min(0.55, 0.25 + d.level * 0.005);
        const masterAtk = 20 + p.level * 5 + this.computeGearAtk(p);
        const dmg = Math.max(12, Math.round((d.atk + masterAtk * masterScale) * (useBlast ? 1.35 : 1.0)));

        if (targetMob && targetMob.alive) {
          this.damageMonster(targetMob, p, dmg, useBlast ? 'blast' : 'punch', 2, useBlast);
          this.grantDiscipleExp(p, 16);
        } else if (targetDummy) {
          this.damageDummy(targetDummy, p, dmg, useBlast ? 'blast' : 'punch', 2, useBlast);
        }
      } else if (now > (p.discipleAnimUntil || 0)) {
        if (d.y < WORLD_CONFIG.GROUND_Y - 12) d.anim = 'jump';
        else if (Math.abs(dx) > 16) d.anim = 'run';
        else d.anim = 'idle';
      }
    }
  }

  private tick(): void {
    const now = Date.now();
    const dt = Math.min(0.1, (now - this.lastTickAt) / 1000);
    this.lastTickAt = now;

    this.updatePlayers(now);
    this.updateProjectiles(dt);
    this.updateMonsters(now, dt);
    this.updateDummies(now);
    this.updateDisciples(now, dt);

    if (this.dtActiveRun && now >= this.dtRunEndsAt) {
      this.endDoanhTraiRun(false, '⏱️ Hết 15 phút Doanh Trại Thí Luyện! Toàn đội được đưa trở về Làng Linh Thú.');
    }

    if (this.players.size > 0 && now >= this.nextWorldBossAt) {
      this.spawnWorldBoss(false);
    }

    this.callbacks.onWorldSnapshot(this.getSnapshot());
  }

  private updateDummies(now: number): void {
    for (const d of this.dummies.values()) {
      if (d.hp < d.maxHp && now - d.lastHitAt >= 3500) {
        d.hp = d.maxHp;
      }
    }
  }

  private updatePlayers(now: number): void {
    const tickSec = WORLD_CONFIG.SERVER_TICK_MS / 1000;
    for (const player of this.players.values()) {
      if (!player.alive && player.respawnAt && now >= player.respawnAt) {
        player.alive = true;
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        player.charging = false;
        if (this.isDoanhTraiMap(player.mapId) && this.dtActiveRun) {
          player.x = 180;
          player.y = WORLD_CONFIG.GROUND_Y;
        } else {
          player.mapId = 'rung_linh_thu';
          player.x = WORLD_CONFIG.SPAWN_X;
          player.y = WORLD_CONFIG.GROUND_Y;
        }
        player.anim = 'idle';
        player.respawnAt = undefined;
      } else if (player.alive) {
        if (player.charging) {
          player.mp = Math.min(player.maxMp, player.mp + COMBAT_CONFIG.CHARGE_MP_PER_SEC * tickSec);
          player.hp = Math.min(player.maxHp, player.hp + COMBAT_CONFIG.CHARGE_HP_PER_SEC * tickSec);
        } else if (player.anim === 'fly') {
          // Gentle KI drain during aerial Khinh Công flight
          player.mp = Math.max(0, player.mp - 6 * tickSec);
        } else {
          // Passive gentle MP regen
          if (player.mp < player.maxMp) {
            player.mp = Math.min(player.maxMp, player.mp + 4 * tickSec);
          }
          if (player.hp < player.maxHp && (player.mapId === 'lang_linh_thu' || now - player.lastCombatAt > 4000)) {
            if (now % 1000 < WORLD_CONFIG.SERVER_TICK_MS) {
              player.hp = Math.min(player.maxHp, player.hp + Math.max(6, Math.floor(player.maxHp * 0.08)));
            }
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const [id, proj] of this.projectiles.entries()) {
      const stepX = proj.vx * dt;
      const stepY = proj.vy * dt;
      proj.x += stepX;
      proj.y += stepY;
      proj.traveled += Math.hypot(stepX, stepY);

      const owner = this.players.get(proj.ownerId);
      let collided = false;

      if (proj.isBossProjectile) {
        const boss = this.monsters.get(proj.ownerId);
        if (boss) {
          for (const p of this.players.values()) {
            if (!p.alive || p.mapId !== proj.mapId || proj.hitIds.has(p.id)) continue;
            const dx = Math.abs(proj.x - p.x);
            const dy = Math.abs(proj.y - (p.y - 48));
            if (dx <= 52 && dy <= 62) {
              proj.hitIds.add(p.id);
              collided = true;
              this.damagePlayer(p, boss, proj.damage);
              break;
            }
          }
        }
      } else if (owner) {
        const hitPadX = proj.skillLevel >= 5 ? 64 : 16;
        const hitPadY = proj.skillLevel >= 5 ? 90 : 24;
        if (proj.mapId !== 'lang_linh_thu') {
          for (const monster of this.monsters.values()) {
            if (!monster.alive || monster.mapId !== proj.mapId || proj.hitIds.has(monster.id)) continue;
            const def = MONSTER_DEFINITIONS[monster.type];
            const dx = Math.abs(proj.x - monster.x);
            const dy = Math.abs(proj.y - (monster.y - def.height * 0.5));

            if (dx <= def.width * 0.55 + hitPadX && dy <= def.height * 0.65 + hitPadY) {
              collided = true;
              if (proj.splashRadius > 30) {
                for (const target of this.monsters.values()) {
                  if (!target.alive || target.mapId !== proj.mapId) continue;
                  if (Math.abs(target.x - proj.x) <= proj.splashRadius && Math.abs(target.y - proj.y) < 165) {
                    this.damageMonster(target, owner, proj.damage, 'blast', proj.skillLevel);
                  }
                }
              } else {
                this.damageMonster(monster, owner, proj.damage, 'blast', proj.skillLevel);
              }
              break;
            }
          }
        } else if (proj.mapId === 'lang_linh_thu') {
          for (const dummy of this.dummies.values()) {
            if (proj.hitIds.has(dummy.id)) continue;
            const dx = Math.abs(proj.x - dummy.x);
            const dy = Math.abs(proj.y - (dummy.y - 40));
            if (dx <= 34 + (proj.skillLevel >= 5 ? 48 : 0) && dy <= 52 + (proj.skillLevel >= 5 ? 60 : 0)) {
              collided = true;
              if (proj.splashRadius > 30) {
                for (const target of this.dummies.values()) {
                  if (Math.abs(target.x - proj.x) <= proj.splashRadius) {
                    this.damageDummy(target, owner, proj.damage, 'blast', proj.skillLevel);
                  }
                }
              } else {
                this.damageDummy(dummy, owner, proj.damage, 'blast', proj.skillLevel);
              }
              break;
            }
          }
        }
        // Solo 1v1 PvP projectile hit check!
        if (!collided && owner.duelOpponentId) {
          const opp = this.players.get(owner.duelOpponentId);
          if (opp && opp.alive && opp.mapId === proj.mapId && !proj.hitIds.has(opp.id)) {
            if (Math.abs(proj.x - opp.x) <= 44 + hitPadX * 0.5 && Math.abs(proj.y - (opp.y - 48)) <= 56 + hitPadY * 0.5) {
              proj.hitIds.add(opp.id);
              collided = true;
              this.damagePvpPlayer(opp, owner, proj.damage, 'blast', proj.skillLevel);
            }
          }
        }
      }

      const maxW = MAP_CONFIGS[proj.mapId].width;
      if (
        collided ||
        proj.traveled >= proj.maxDistance ||
        proj.x < 0 ||
        proj.x > maxW ||
        proj.y > WORLD_CONFIG.GROUND_Y + 12 ||
        proj.y < 0
      ) {
        this.projectiles.delete(id);
      }
    }
  }

  private updateMonsters(now: number, dt: number): void {
    const activePlayers = Array.from(this.players.values()).filter((p) => p.alive);

    for (const monster of this.monsters.values()) {
      if (!monster.alive) {
        if (this.isDoanhTraiMap(monster.mapId)) continue;
        if (monster.respawnAt && now >= monster.respawnAt) {
          const def = MONSTER_DEFINITIONS[monster.type];
          monster.alive = true;
          monster.hp = def.maxHp;
          monster.x = monster.spawnX;
          monster.y =
            monster.type === 'huyet_anh_yeu'
              ? WORLD_CONFIG.GROUND_Y - 125
              : monster.type === 'tinh_linh_may'
                ? WORLD_CONFIG.GROUND_Y - 150
                : monster.type === 'tien_nu_hoa_dao'
                  ? WORLD_CONFIG.GROUND_Y - 160
                  : WORLD_CONFIG.GROUND_Y;
          monster.state = 'idle';
          monster.respawnAt = undefined;
          monster.hitStunUntil = 0;
          monster.aggroTargetId = undefined;
          monster.aggroExpiresAt = 0;
          monster.lastDamagedAt = 0;
          this.callbacks.onMonsterRespawn({
            id: monster.id,
            mapId: monster.mapId,
            type: monster.type,
            name: monster.name,
            x: monster.x,
            y: monster.y,
            spawnX: monster.spawnX,
            facing: monster.facing,
            hp: monster.hp,
            maxHp: monster.maxHp,
            alive: true,
            state: 'idle',
          });
        }
        continue;
      }

      const def = MONSTER_DEFINITIONS[monster.type];
      const mapPlayers = activePlayers.filter(
        (p) =>
          p.mapId === monster.mapId &&
          !(p.mapId === 'map_thien_tien_dao' && p.x < THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X)
      );
      const isRaidBoss =
        monster.type === 'dai_ma_vuong' ||
        monster.type === 'ma_ton_van_cot' ||
        monster.type === 'cuu_vi_ho_tien' ||
        monster.type === 'dt_boss_thiet_khoi' ||
        monster.type === 'dt_boss_thanh_phong' ||
        monster.type === 'dt_boss_anh_sat' ||
        monster.type === 'dt_boss_chien_than';
      const isFlyMob =
        monster.type === 'huyet_anh_yeu' ||
        monster.type === 'tinh_linh_may' ||
        monster.type === 'tien_nu_hoa_dao';

      if (monster.type === 'dt_boss_anh_sat' && this.dtActiveRun) {
        const hpRatio = monster.hp / Math.max(1, monster.maxHp);
        const triggerMark = hpRatio <= 0.35 ? 35 : hpRatio <= 0.7 ? 70 : 0;
        if (triggerMark > 0 && !this.dtBoss3ClonesSpawned.has(triggerMark)) {
          this.dtBoss3ClonesSpawned.add(triggerMark);
          const cloneDef = MONSTER_DEFINITIONS['dt_phan_than'];
          for (const offset of [-130, 130]) {
            const cid = `dt_clone_${this.dtNextMobSeq++}`;
            const cx = Math.max(220, Math.min(1820, monster.x + offset));
            this.monsters.set(cid, {
              id: cid,
              mapId: 'dt_map3',
              type: 'dt_phan_than',
              name: cloneDef.name,
              x: cx,
              y: WORLD_CONFIG.GROUND_Y,
              spawnX: cx,
              facing: monster.facing,
              hp: cloneDef.maxHp,
              maxHp: cloneDef.maxHp,
              alive: true,
              state: 'chase',
              patrolDir: monster.facing,
              patrolTimer: 1000,
              lastAttackAt: 0,
              lastBlastAt: 0,
              actionAnimUntil: 0,
              hitStunUntil: 0,
              aggroTargetId: monster.aggroTargetId,
              aggroExpiresAt: now + 15000,
              lastDamagedAt: now,
              contributors: new Map(),
            });
          }
          this.pushSystemMessage('🥷 Ảnh Sát Ma Đao thi triển [PHÂN THÂN THUẬT] triệu hồi 2 bóng ảnh sát thủ!');
        }
      }
      if (monster.type === 'dt_boss_chien_than' || monster.type === 'hac_sat_ma_ton' || monster.type === 'hac_long_ma_de') {
        const r = monster.hp / Math.max(1, monster.maxHp);
        monster.bossPhase = r <= 0.3 ? 3 : r <= 0.65 ? 2 : 1;
      }

      // Compute 3-phase state for Ma Tôn Vạn Cốt & Cửu Vĩ Hồ Tiên
      if (monster.type === 'ma_ton_van_cot') {
        const ratio = monster.hp / Math.max(1, monster.maxHp);
        monster.bossPhase = ratio <= 0.3 ? 3 : ratio <= 0.7 ? 2 : 1;
      } else if (monster.type === 'cuu_vi_ho_tien') {
        const ratio = monster.hp / Math.max(1, monster.maxHp);
        monster.bossPhase =
          ratio <= THAN_TIEN_DAO_CONFIG.BOSS_PHASES.PHASE_3_HP_RATIO
            ? 3
            : ratio <= THAN_TIEN_DAO_CONFIG.BOSS_PHASES.PHASE_2_HP_RATIO
              ? 2
              : 1;
      }

      // NRO Hit-stun pause: briefly flinch on impact before resuming movement/counterattack
      if (now < monster.hitStunUntil) {
        monster.state = 'hit';
        continue;
      }

      // Target selection: prioritize aggro memory (who hit me!) within leash, else nearest player in aggroRange
      let target: ServerPlayer | null = null;
      if (monster.aggroTargetId && now < monster.aggroExpiresAt) {
        const remembered = this.players.get(monster.aggroTargetId);
        if (
          remembered &&
          remembered.alive &&
          remembered.mapId === monster.mapId &&
          (isRaidBoss || Math.abs(remembered.x - monster.spawnX) <= 520)
        ) {
          target = remembered;
        } else {
          monster.aggroTargetId = undefined;
        }
      }

      if (!target) {
        let bestDist = Infinity;
        for (const p of mapPlayers) {
          const dist = Math.abs(p.x - monster.x);
          const distFromSpawn = Math.abs(p.x - monster.spawnX);
          if (dist <= def.aggroRange && (isRaidBoss || distFromSpawn <= 440) && dist < bestDist) {
            bestDist = dist;
            target = p;
          }
        }
      }

      // Soft anti-stacking separation force between nearby alive monsters in the same map (NRO spacing!)
      let sepVx = 0;
      if (!isRaidBoss) {
        for (const other of this.monsters.values()) {
          if (other.id === monster.id || !other.alive || other.mapId !== monster.mapId) continue;
          const odx = monster.x - other.x;
          const absOdx = Math.abs(odx);
          if (absOdx < 62) {
            const push = (62 - absOdx) / 62;
            sepVx += (odx === 0 ? (monster.id > other.id ? 1 : -1) : Math.sign(odx)) * push * 88;
          }
        }
      }

      if (target) {
        const dx = target.x - monster.x;
        // Facing hysteresis (>16px) prevents rapid left/right flipping when overlapping player!
        if (Math.abs(dx) > 16) {
          monster.facing = dx >= 0 ? 1 : -1;
        }

        if (now < monster.actionAnimUntil) {
          continue;
        }

        // === BOSS CỬU VĨ HỒ TIÊN (3-PHASE AI — Điện Cửu Vĩ!) ===
        if (monster.type === 'cuu_vi_ho_tien') {
          const phase = monster.bossPhase || 1;
          const speedMult = phase === 3 ? 1.38 : phase === 2 ? 1.18 : 1.0;

          // Phase 3 (<30% HP): Telegraphed Fox-Blink + Phantom Clone Burst!
          if (phase >= 3 && now - monster.lastBlastAt >= 6400) {
            monster.lastBlastAt = now;
            monster.state = 'fox_clone';
            monster.skillTargetX = Math.round(target.x);
            monster.actionAnimUntil = now + 1500;
            const bossRef = monster;
            const cx = monster.skillTargetX;
            setTimeout(() => {
              if (!bossRef.alive) return;
              const blinkX = Math.max(THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X + 140, Math.min(5020, cx + (bossRef.x > cx ? -160 : 160)));
              bossRef.x = blinkX;
              const zones = [cx - 150, cx, cx + 150];
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== bossRef.mapId) continue;
                if (zones.some((zx) => Math.abs(p.x - zx) <= 62)) {
                  this.damagePlayer(p, bossRef, THAN_TIEN_DAO_CONFIG.BOSS_PHASES.CLONE_BURST_DAMAGE);
                }
              }
            }, THAN_TIEN_DAO_CONFIG.BOSS_PHASES.BLOSSOM_WARNING_MS);
            continue;
          }

          // Phase 2+ (<65% HP): 3 Sequential Peach Blossom Explosion Zones!
          if (phase >= 2 && now - monster.lastBlastAt >= 5200) {
            monster.lastBlastAt = now;
            monster.state = 'blossom_burst';
            monster.skillTargetX = Math.round(target.x);
            monster.actionAnimUntil = now + 1350;
            const bossRef = monster;
            const cx = monster.skillTargetX;
            setTimeout(() => {
              if (!bossRef.alive) return;
              const zones = [cx - 135, cx, cx + 135];
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== bossRef.mapId) continue;
                if (zones.some((zx) => Math.abs(p.x - zx) <= 60)) {
                  this.damagePlayer(p, bossRef, THAN_TIEN_DAO_CONFIG.BOSS_PHASES.BLOSSOM_DAMAGE);
                }
              }
            }, THAN_TIEN_DAO_CONFIG.BOSS_PHASES.BLOSSOM_WARNING_MS);
            continue;
          }

          // Phase 2+ close range: Nine-Tail Wide Sweep with Knockback!
          if (phase >= 2 && Math.abs(dx) <= 220 && now - monster.lastAttackAt >= 2600) {
            monster.lastAttackAt = now;
            monster.state = 'tail_sweep';
            monster.actionAnimUntil = now + 950;
            const bossRef = monster;
            const sweepDir = monster.facing;
            setTimeout(() => {
              if (!bossRef.alive) return;
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== bossRef.mapId) continue;
                if (Math.abs(p.x - bossRef.x) <= 235 && Math.abs(p.y - bossRef.y) <= 130) {
                  this.damagePlayer(p, bossRef, THAN_TIEN_DAO_CONFIG.BOSS_PHASES.TAIL_SWEEP_DAMAGE);
                  p.x = Math.max(THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X + 60, Math.min(5120, p.x + sweepDir * 85));
                }
              }
            }, 340);
            continue;
          }

          // Phase 1+ Ranged: 3-way Fox Fire Orb Spread!
          if (Math.abs(dx) >= 175 && Math.abs(dx) <= 620 && now - monster.lastBlastAt >= 3900) {
            monster.lastBlastAt = now;
            monster.state = 'blast';
            monster.actionAnimUntil = now + 960;
            const bossRef = monster;
            const castFacing = monster.facing;
            const angles = [-0.22, 0, 0.22];
            setTimeout(() => {
              if (!bossRef.alive) return;
              const startX = bossRef.x + castFacing * 72;
              const startY = bossRef.y - 135;
              const speed = 350;
              for (const a of angles) {
                const id = `proj_${this.nextProjectileId++}`;
                this.projectiles.set(id, {
                  id,
                  ownerId: bossRef.id,
                  isBossProjectile: true,
                  projStyle: 'fox_fire',
                  mapId: bossRef.mapId,
                  classId: 'hoa_linh',
                  skillLevel: 5,
                  x: startX,
                  y: startY,
                  vx: Math.cos(a) * castFacing * speed,
                  vy: Math.sin(a) * speed,
                  facing: castFacing,
                  color: '#ff6b9d',
                  damage: THAN_TIEN_DAO_CONFIG.BOSS_PHASES.FOX_FIRE_DAMAGE,
                  maxDistance: 740,
                  traveled: 0,
                  splashRadius: 0,
                  hitIds: new Set(),
                });
              }
            }, 340);
            continue;
          }

          if (Math.abs(dx) <= def.attackRange) {
            if (now - monster.lastAttackAt >= def.attackCooldownMs) {
              monster.lastAttackAt = now;
              monster.state = 'attack';
              monster.actionAnimUntil = now + 620;
              const bossRef = monster;
              const targetId = target.id;
              setTimeout(() => {
                if (!bossRef.alive) return;
                const liveTarget = this.players.get(targetId);
                if (liveTarget && liveTarget.alive && liveTarget.mapId === bossRef.mapId && Math.abs(liveTarget.x - bossRef.x) <= def.attackRange + 50) {
                  this.damagePlayer(liveTarget, bossRef, def.damage);
                }
              }, 240);
            }
          } else {
            monster.state = 'chase';
            monster.x += Math.sign(dx) * def.speed * speedMult * dt;
          }
          monster.x = Math.max(THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X + 100, Math.min(5080, monster.x));
          continue;
        }

        // === THẦN TIÊN ĐẢO — 5 DISTINCT MONSTER AIs ===
        if (monster.type === 'tinh_linh_may') {
          const desiredY = WORLD_CONFIG.GROUND_Y - 145 + Math.sin(now * 0.004 + monster.spawnX) * 26;
          monster.y += (desiredY - monster.y) * Math.min(1, dt * 4);
          if (Math.abs(dx) <= def.attackRange && now - monster.lastAttackAt >= def.attackCooldownMs) {
            monster.lastAttackAt = now;
            monster.state = 'skill';
            monster.actionAnimUntil = now + 620;
            const mobRef = monster;
            const tx = target.x;
            const ty = target.y - 45;
            setTimeout(() => {
              if (!mobRef.alive || Date.now() < mobRef.hitStunUntil) return;
              const id = `proj_${this.nextProjectileId++}`;
              const sx = mobRef.x + mobRef.facing * 32;
              const sy = mobRef.y;
              const dist = Math.max(10, Math.hypot(tx - sx, ty - sy));
              this.projectiles.set(id, {
                id,
                ownerId: mobRef.id,
                isBossProjectile: true,
                projStyle: 'wind_orb',
                mapId: mobRef.mapId,
                classId: 'phong_anh',
                skillLevel: 2,
                x: sx,
                y: sy,
                vx: ((tx - sx) / dist) * 295,
                vy: ((ty - sy) / dist) * 295,
                facing: mobRef.facing,
                color: '#74c0fc',
                damage: def.damage,
                maxDistance: 440,
                traveled: 0,
                splashRadius: 0,
                hitIds: new Set(),
              });
            }, 280);
          } else {
            monster.state = 'chase';
            const moveDir = Math.abs(dx) < 110 ? -Math.sign(dx) : Math.abs(dx) > 175 ? Math.sign(dx) : 0;
            monster.x += (moveDir * def.speed + sepVx) * dt;
          }
          monster.x = Math.max(THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40, Math.min(5080, monster.x));
          continue;
        }

        if (monster.type === 'tho_ngoc') {
          if (Math.abs(dx) < 130) {
            monster.state = 'chase';
            monster.x += (-Math.sign(dx || 1) * def.speed * 1.15 + sepVx) * dt;
          } else if (Math.abs(dx) <= def.attackRange && now - monster.lastAttackAt >= def.attackCooldownMs) {
            monster.lastAttackAt = now;
            monster.state = 'skill';
            monster.actionAnimUntil = now + 580;
            const mobRef = monster;
            const tx = target.x;
            const ty = target.y - 44;
            setTimeout(() => {
              if (!mobRef.alive || Date.now() < mobRef.hitStunUntil) return;
              const id = `proj_${this.nextProjectileId++}`;
              const sx = mobRef.x + mobRef.facing * 28;
              const sy = mobRef.y - 36;
              const dist = Math.max(10, Math.hypot(tx - sx, ty - sy));
              this.projectiles.set(id, {
                id,
                ownerId: mobRef.id,
                isBossProjectile: true,
                projStyle: 'moon_orb',
                mapId: mobRef.mapId,
                classId: 'phong_anh',
                skillLevel: 3,
                x: sx,
                y: sy,
                vx: ((tx - sx) / dist) * 320,
                vy: ((ty - sy) / dist) * 320 - 30,
                facing: mobRef.facing,
                color: '#ffe066',
                damage: def.damage,
                maxDistance: 460,
                traveled: 0,
                splashRadius: 0,
                hitIds: new Set(),
              });
            }, 240);
          } else {
            monster.state = 'chase';
            monster.x += (Math.sign(dx) * def.speed * 0.85 + sepVx) * dt;
          }
          monster.x = Math.max(THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40, Math.min(5080, monster.x));
          continue;
        }

        if (monster.type === 'tien_nu_hoa_dao') {
          const desiredY = WORLD_CONFIG.GROUND_Y - 155 + Math.sin(now * 0.0032 + monster.spawnX) * 20;
          monster.y += (desiredY - monster.y) * Math.min(1, dt * 3.5);

          if (now - monster.lastBlastAt >= 9000) {
            let injuredAlly: ServerMonster | null = null;
            for (const other of this.monsters.values()) {
              if (
                other.id !== monster.id &&
                other.alive &&
                other.mapId === monster.mapId &&
                other.type !== 'cuu_vi_ho_tien' &&
                other.hp < other.maxHp * 0.75 &&
                Math.abs(other.x - monster.x) <= 340
              ) {
                injuredAlly = other;
                break;
              }
            }
            if (injuredAlly) {
              monster.lastBlastAt = now;
              monster.state = 'heal';
              monster.actionAnimUntil = now + 750;
              injuredAlly.hp = Math.min(injuredAlly.maxHp, injuredAlly.hp + Math.round(injuredAlly.maxHp * 0.18));
              continue;
            }
          }

          if (Math.abs(dx) <= 360 && now - monster.lastBlastAt >= 5400) {
            monster.lastBlastAt = now;
            monster.state = 'blossom_burst';
            monster.skillTargetX = Math.round(target.x);
            monster.actionAnimUntil = now + 1100;
            const mobRef = monster;
            const markX = monster.skillTargetX;
            setTimeout(() => {
              if (!mobRef.alive) return;
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== mobRef.mapId) continue;
                if (Math.abs(p.x - markX) <= 64 && p.y >= WORLD_CONFIG.GROUND_Y - 140) {
                  this.damagePlayer(p, mobRef, Math.round(def.damage * 1.25));
                }
              }
            }, 800);
            continue;
          }

          if (Math.abs(dx) <= def.attackRange && now - monster.lastAttackAt >= def.attackCooldownMs) {
            monster.lastAttackAt = now;
            monster.state = 'skill';
            monster.actionAnimUntil = now + 680;
            const mobRef = monster;
            const castFacing = monster.facing;
            setTimeout(() => {
              if (!mobRef.alive || Date.now() < mobRef.hitStunUntil) return;
              for (const a of [-0.26, 0, 0.26]) {
                const id = `proj_${this.nextProjectileId++}`;
                this.projectiles.set(id, {
                  id,
                  ownerId: mobRef.id,
                  isBossProjectile: true,
                  projStyle: 'petal_fan',
                  mapId: mobRef.mapId,
                  classId: 'hoa_linh',
                  skillLevel: 3,
                  x: mobRef.x + castFacing * 36,
                  y: mobRef.y - 10,
                  vx: Math.cos(a) * castFacing * 315,
                  vy: Math.sin(a) * 315 + 42,
                  facing: castFacing,
                  color: '#f783ac',
                  damage: def.damage,
                  maxDistance: 460,
                  traveled: 0,
                  splashRadius: 0,
                  hitIds: new Set(),
                });
              }
            }, 260);
          } else {
            monster.state = 'chase';
            const moveDir = Math.abs(dx) < 150 ? -Math.sign(dx) : Math.abs(dx) > 250 ? Math.sign(dx) : 0;
            monster.x += (moveDir * def.speed + sepVx) * dt;
          }
          monster.x = Math.max(THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40, Math.min(THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X - 80, monster.x));
          continue;
        }

        // === 4 DOANH TRẠI BOSSES: AGGRESSIVE NRO-STYLE RUSH / JUMP-SLAM / TELEPORT-BACKSTAB / GUARD AI ===
        if (
          monster.type === 'dt_boss_thiet_khoi' ||
          monster.type === 'dt_boss_thanh_phong' ||
          monster.type === 'dt_boss_anh_sat' ||
          monster.type === 'dt_boss_chien_than' ||
          monster.type === 'hac_sat_ma_ton' ||
          monster.type === 'hac_long_ma_de'
        ) {
          const mapW = MAP_CONFIGS[monster.mapId].width;
          const dist = Math.abs(dx);
          const rushDir: 1 | -1 = dx >= 0 ? 1 : -1;

          // 1) BOSS 1: HỘ VỆ THIẾT KHÔI — Thiết Ngưu Lao Húc + Nhảy Đập Đất + Kim Cang Hộ Thể
          if (monster.type === 'dt_boss_thiet_khoi') {
            if (monster.hp < monster.maxHp * 0.55 && now - monster.lastBlastAt >= 8500) {
              monster.lastBlastAt = now;
              monster.state = 'guard';
              monster.actionAnimUntil = now + 2600;
              monster.hp = Math.min(monster.maxHp, monster.hp + Math.round(monster.maxHp * 0.04));
              this.pushSystemMessage('🛡️ Hộ Vệ Thiết Khôi kích hoạt [KIM CANG HỘ THỂ]!');
              continue;
            }
            if (dist >= 110 && dist <= 520 && now - monster.lastBlastAt >= 3600) {
              monster.lastBlastAt = now;
              monster.state = 'windup';
              monster.actionAnimUntil = now + 1150;
              const bossRef = monster;
              const dashDir = rushDir;
              // 380ms telegraph crouch -> 420ms high-speed bull charge rush across map!
              setTimeout(() => {
                if (!bossRef.alive) return;
                bossRef.state = 'dash_rush';
                bossRef.facing = dashDir;
                const steps = 8;
                const stepDist = 42;
                let stepIdx = 0;
                const rushTimer = setInterval(() => {
                  stepIdx++;
                  if (!bossRef.alive || stepIdx > steps) {
                    clearInterval(rushTimer);
                    return;
                  }
                  bossRef.x = Math.max(130, Math.min(mapW - 130, bossRef.x + dashDir * stepDist));
                  for (const p of this.players.values()) {
                    if (!p.alive || p.mapId !== bossRef.mapId) continue;
                    if (Math.abs(p.x - bossRef.x) <= 78 && Math.abs(p.y - bossRef.y) <= 105) {
                      this.damagePlayer(p, bossRef, Math.round(def.damage * 1.25));
                      p.x = Math.max(80, Math.min(mapW - 80, p.x + dashDir * 85));
                    }
                  }
                }, 48);
              }, 380);
              continue;
            }
            if (dist <= 260 && now - monster.lastAttackAt >= 2600 && Math.random() < 0.45) {
              monster.lastAttackAt = now;
              monster.state = 'jump_slam';
              monster.skillTargetX = Math.round(target.x);
              monster.actionAnimUntil = now + 980;
              const bossRef = monster;
              const startX = bossRef.x;
              const slamX = Math.max(140, Math.min(mapW - 140, target.x));
              let step = 0;
              const leapTimer = setInterval(() => {
                step++;
                if (!bossRef.alive || step > 9) {
                  clearInterval(leapTimer);
                  return;
                }
                bossRef.x = startX + ((slamX - startX) * step) / 9;
                if (step === 9) {
                  for (const p of this.players.values()) {
                    if (!p.alive || p.mapId !== bossRef.mapId) continue;
                    if (Math.abs(p.x - bossRef.x) <= 165 && p.y >= WORLD_CONFIG.GROUND_Y - 110) {
                      this.damagePlayer(p, bossRef, Math.round(def.damage * 1.4));
                      p.x = Math.max(80, Math.min(mapW - 80, p.x + (p.x >= bossRef.x ? 1 : -1) * 95));
                    }
                  }
                }
              }, 50);
              continue;
            }
          }

          // 2) BOSS 2: THỐNG LĨNH THANH PHONG — Tật Phong Lao Chém + Quạt 3 Kiếm Khí
          if (monster.type === 'dt_boss_thanh_phong') {
            if (dist >= 130 && dist <= 560 && now - monster.lastBlastAt >= 3200) {
              monster.lastBlastAt = now;
              const doDash = Math.random() < 0.58;
              if (doDash) {
                monster.state = 'windup';
                monster.actionAnimUntil = now + 980;
                const bossRef = monster;
                const dashDir = rushDir;
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  bossRef.state = 'dash_rush';
                  bossRef.facing = dashDir;
                  let s = 0;
                  const tmr = setInterval(() => {
                    s++;
                    if (!bossRef.alive || s > 7) {
                      clearInterval(tmr);
                      return;
                    }
                    bossRef.x = Math.max(130, Math.min(mapW - 130, bossRef.x + dashDir * 52));
                    for (const p of this.players.values()) {
                      if (!p.alive || p.mapId !== bossRef.mapId) continue;
                      if (Math.abs(p.x - bossRef.x) <= 84 && Math.abs(p.y - bossRef.y) <= 105) {
                        this.damagePlayer(p, bossRef, Math.round(def.damage * 1.18));
                      }
                    }
                  }, 42);
                }, 280);
                continue;
              } else {
                monster.state = 'blast';
                monster.actionAnimUntil = now + 720;
                const bossRef = monster;
                const castDir = rushDir;
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  for (const spreadVy of [-70, 0, 70]) {
                    const pid = `dtproj_${this.nextProjectileId++}`;
                    this.projectiles.set(pid, {
                      id: pid,
                      ownerId: bossRef.id,
                      isBossProjectile: true,
                      projStyle: 'petal_fan',
                      mapId: bossRef.mapId,
                      classId: 'phong_anh',
                      skillLevel: 4,
                      x: bossRef.x + castDir * 52,
                      y: bossRef.y - 95,
                      vx: castDir * 520,
                      vy: spreadVy,
                      facing: castDir,
                      color: '#38d9ff',
                      damage: def.damage,
                      maxDistance: 720,
                      traveled: 0,
                      splashRadius: 28,
                      hitIds: new Set(),
                    });
                  }
                }, 220);
                continue;
              }
            }
          }

          // 3) BOSS 3: ẢNH SÁT MA ĐAO — Thuấn Bộ Dịch Chuyển Ám Sát Sau Lưng + Loạn Đao Lao Chém
          if (monster.type === 'dt_boss_anh_sat') {
            if (dist >= 120 && dist <= 650 && now - monster.lastBlastAt >= 3300) {
              monster.lastBlastAt = now;
              monster.state = 'teleport_strike';
              monster.actionAnimUntil = now + 960;
              const bossRef = monster;
              const targetId = target.id;
              setTimeout(() => {
                if (!bossRef.alive) return;
                const live = this.players.get(targetId);
                if (!live || !live.alive || live.mapId !== bossRef.mapId) return;
                // Teleport directly behind the player's back like Ninja Áo Tím!
                const behindX = Math.max(130, Math.min(mapW - 130, live.x - live.facing * 72));
                bossRef.x = behindX;
                bossRef.facing = live.x >= behindX ? 1 : -1;
                bossRef.state = 'attack';
                if (Math.abs(live.x - bossRef.x) <= 135 && Math.abs(live.y - bossRef.y) <= 110) {
                  this.damagePlayer(live, bossRef, Math.round(def.damage * 1.32));
                }
              }, 340);
              continue;
            }
          }

          // 5) WORLD BOSS: HẮC LONG MA ĐẾ — ĐÁNH TOÀN BỘ NGƯỜI CHƠI TRONG MAP + SÁT THƯƠNG CỰC CAO (3 PHASE!)
          if (monster.type === 'hac_long_ma_de') {
            const phase = monster.bossPhase || 1;
            const phaseMult = phase >= 3 ? 1.65 : phase === 2 ? 1.35 : 1.0;
            const cd = phase >= 3 ? 2500 : phase === 2 ? 3100 : 3700;
            const allMapPlayers = () =>
              Array.from(this.players.values()).filter((p) => p.alive && p.mapId === monster.mapId);

            if (now - monster.lastBlastAt >= cd) {
              monster.lastBlastAt = now;
              const roll = Math.random();
              const bossRef = monster;
              const baseDmg = Math.round(def.damage * phaseMult);

              if (roll < 0.34) {
                // SKILL 1: 🔥 HẮC LONG THIÊN THẠCH — Mưa thiên thạch rơi lên TOÀN BỘ người chơi trong map!
                bossRef.state = 'windup';
                bossRef.actionAnimUntil = now + 1500;
                this.pushSystemMessage(
                  `☄️ [HẮC LONG MA ĐẾ] Triệu hồi HẮC LONG THIÊN THẠCH — tấn công TOÀN BỘ người chơi trong map!`
                );
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  bossRef.state = 'blast';
                  const meteorDmg = Math.round(baseDmg * 1.5);
                  for (const pl of allMapPlayers()) {
                    this.damagePlayer(pl, bossRef, meteorDmg);
                  }
                }, 720);
                continue;
              } else if (roll < 0.66) {
                // SKILL 2: ⚡ LONG ĐẾ CHẤN ĐỊA — Bay lên bổ kiếm đập nát mặt đất toàn map!
                bossRef.state = 'jump_slam';
                bossRef.actionAnimUntil = now + 1350;
                this.pushSystemMessage(
                  `⚡ [HẮC LONG MA ĐẾ] Thi triển LONG ĐẾ CHẤN ĐỊA — hãy bay lên cao để giảm sát thương!`
                );
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  for (const pl of allMapPlayers()) {
                    const isFlyingHigh = pl.y < WORLD_CONFIG.GROUND_Y - 115;
                    const slamDmg = Math.round(baseDmg * (isFlyingHigh ? 0.65 : 1.65));
                    this.damagePlayer(pl, bossRef, slamDmg);
                  }
                }, 580);
                continue;
              } else if (roll < 0.86) {
                // SKILL 3: 🐉 HẮC VIÊM PHẦN THIÊN — Sóng lửa rồng quét 2 chiều toàn map!
                bossRef.state = 'blast';
                bossRef.actionAnimUntil = now + 1250;
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  const waveDmg = Math.round(baseDmg * 1.45);
                  for (const pl of allMapPlayers()) {
                    if (Math.abs(pl.x - bossRef.x) <= 1350) {
                      this.damagePlayer(pl, bossRef, waveDmg);
                    }
                  }
                }, 460);
                continue;
              } else {
                // SKILL 4: ⚔️ LIÊN HOÀN LONG TRẢM — Lao tốc độ cao chém mọi người trên đường đi!
                bossRef.state = 'dash_rush';
                bossRef.facing = rushDir;
                bossRef.actionAnimUntil = now + 1100;
                let step = 0;
                const tmr = setInterval(() => {
                  step++;
                  if (!bossRef.alive || step > 7) {
                    clearInterval(tmr);
                    return;
                  }
                  bossRef.x = Math.max(160, Math.min(mapW - 160, bossRef.x + rushDir * 56));
                  for (const pl of allMapPlayers()) {
                    if (Math.abs(pl.x - bossRef.x) <= 230 && Math.abs(pl.y - bossRef.y) <= 150) {
                      this.damagePlayer(pl, bossRef, Math.round(baseDmg * 1.15));
                    }
                  }
                }, 90);
                continue;
              }
            }
          }

          // 4) BOSS 4: CHIẾN THẦN THIẾT MA / HẮC SÁT MA TÔN
          if (monster.type === 'dt_boss_chien_than' || monster.type === 'hac_sat_ma_ton') {
            const phase = monster.bossPhase || 1;
            const cd = phase >= 3 ? 3000 : phase === 2 ? 3600 : 4200;
            if (dist <= 760 && now - monster.lastBlastAt >= cd) {
              monster.lastBlastAt = now;
              const roll = Math.random();
              if (roll < 0.36 && dist >= 120) {
                // Juggernaut Bull Rush!
                monster.state = 'windup';
                monster.actionAnimUntil = now + 1150;
                const bossRef = monster;
                const dashDir = rushDir;
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  bossRef.state = 'dash_rush';
                  bossRef.facing = dashDir;
                  let s = 0;
                  const tmr = setInterval(() => {
                    s++;
                    if (!bossRef.alive || s > 8) {
                      clearInterval(tmr);
                      return;
                    }
                    bossRef.x = Math.max(140, Math.min(mapW - 140, bossRef.x + dashDir * 48));
                    for (const p of this.players.values()) {
                      if (!p.alive || p.mapId !== bossRef.mapId) continue;
                      if (Math.abs(p.x - bossRef.x) <= 95 && Math.abs(p.y - bossRef.y) <= 130) {
                        this.damagePlayer(p, bossRef, Math.round(def.damage * 1.3));
                        p.x = Math.max(80, Math.min(mapW - 80, p.x + dashDir * 95));
                      }
                    }
                  }, 48);
                }, 380);
                continue;
              } else if (roll < 0.68) {
                // Leap Shockwave Slam (smooth aerial leap + 3 crimson pillars!)
                monster.state = 'jump_slam';
                monster.skillTargetX = Math.round(target.x);
                monster.actionAnimUntil = now + 1250;
                const bossRef = monster;
                const startX = bossRef.x;
                const cx = Math.max(160, Math.min(mapW - 160, monster.skillTargetX));
                let step = 0;
                const leapTimer = setInterval(() => {
                  step++;
                  if (!bossRef.alive || step > 10) {
                    clearInterval(leapTimer);
                    return;
                  }
                  bossRef.x = startX + ((cx - startX) * step) / 10;
                  if (step === 10) {
                    const pillars = [cx - 145, cx, cx + 145];
                    for (const p of this.players.values()) {
                      if (!p.alive || p.mapId !== bossRef.mapId) continue;
                      if (pillars.some((px) => Math.abs(p.x - px) <= 68) && p.y >= WORLD_CONFIG.GROUND_Y - 150) {
                        this.damagePlayer(p, bossRef, Math.round(def.damage * 1.38));
                      }
                    }
                  }
                }, 55);
                continue;
              } else {
                // Crimson Beam Volley (2–3 orbs!)
                monster.state = 'blast';
                monster.actionAnimUntil = now + 820;
                const bossRef = monster;
                const castDir = rushDir;
                const count = phase >= 3 ? 3 : 2;
                setTimeout(() => {
                  if (!bossRef.alive) return;
                  for (let k = 0; k < count; k++) {
                    const pid = `dtproj_${this.nextProjectileId++}`;
                    this.projectiles.set(pid, {
                      id: pid,
                      ownerId: bossRef.id,
                      isBossProjectile: true,
                      projStyle: 'boss_crimson',
                      mapId: bossRef.mapId,
                      classId: 'hoa_linh',
                      skillLevel: 5,
                      x: bossRef.x + castDir * 60,
                      y: bossRef.y - 115,
                      vx: castDir * (440 + k * 55),
                      vy: count === 3 ? (k - 1) * 48 : (k === 0 ? -24 : 24),
                      facing: castDir,
                      color: '#ff3b5c',
                      damage: def.damage,
                      maxDistance: 780,
                      traveled: 0,
                      splashRadius: 85,
                      hitIds: new Set(),
                    });
                  }
                }, 260);
                continue;
              }
            }
          }
        }

        // === MA TÔN VẠN CỐT (3-PHASE BOSS AI: Ma Vực, Vạn Cốt Ma Trảm, Chưởng Yêu Khí, Chém Lưỡi Hái!) ===
        if (monster.type === 'ma_ton_van_cot') {
          const phase = monster.bossPhase || 1;
          const speedMult = phase === 3 ? 1.4 : phase === 2 ? 1.22 : 1.0;

          // Phase 3 (<30% HP): MA VỰC — Warning runes on ground -> 3 towering purple demon pillars!
          if (phase >= 3 && now - monster.lastBlastAt >= 6200) {
            monster.lastBlastAt = now;
            monster.state = 'ma_vuc';
            monster.skillTargetX = Math.round(target.x);
            monster.actionAnimUntil = now + 1550;
            const bossRef = monster;
            const centerX = monster.skillTargetX;
            setTimeout(() => {
              if (!bossRef.alive) return;
              const pillars = [centerX - 140, centerX, centerX + 140];
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== bossRef.mapId) continue;
                if (pillars.some((px) => Math.abs(p.x - px) <= 58 && p.y >= WORLD_CONFIG.GROUND_Y - 190)) {
                  this.damagePlayer(p, bossRef, 78);
                }
              }
            }, 850);
            continue;
          }

          // Phase 2+ (<70% HP): VẠN CỐT MA TRẢM — 360° spinning purple scythe AoE!
          if (phase >= 2 && Math.abs(dx) <= 235 && now - monster.lastBlastAt >= 4600) {
            monster.lastBlastAt = now;
            monster.state = 'spin';
            monster.actionAnimUntil = now + 1050;
            const bossRef = monster;
            setTimeout(() => {
              if (!bossRef.alive) return;
              for (const p of this.players.values()) {
                if (!p.alive || p.mapId !== bossRef.mapId) continue;
                if (Math.abs(p.x - bossRef.x) <= 245 && Math.abs(p.y - bossRef.y) <= 150) {
                  this.damagePlayer(p, bossRef, 64);
                }
              }
            }, 420);
            continue;
          }

          // Ranged: CHƯỞNG YÊU KHÍ — Purple demon orb!
          if (Math.abs(dx) >= 195 && Math.abs(dx) <= 640 && now - monster.lastBlastAt >= 4200) {
            monster.lastBlastAt = now;
            monster.state = 'blast';
            monster.actionAnimUntil = now + 1150;
            const bossRef = monster;
            const targetId = target.id;
            const castFacing = monster.facing;
            setTimeout(() => {
              if (!bossRef.alive) return;
              const liveTarget = this.players.get(targetId);
              const id = `proj_${this.nextProjectileId++}`;
              const startX = bossRef.x + castFacing * 96;
              const startY = bossRef.y - 165;
              const aimX = liveTarget && liveTarget.mapId === bossRef.mapId ? liveTarget.x : startX + castFacing * 440;
              const aimY = liveTarget && liveTarget.mapId === bossRef.mapId ? liveTarget.y - 48 : startY;
              const dist = Math.max(10, Math.hypot(aimX - startX, aimY - startY));
              const speed = 385;
              this.projectiles.set(id, {
                id,
                ownerId: bossRef.id,
                isBossProjectile: true,
                projStyle: 'van_yeu_purple',
                mapId: bossRef.mapId,
                classId: 'hoa_linh',
                skillLevel: 5,
                x: startX,
                y: startY,
                vx: ((aimX - startX) / dist) * speed,
                vy: ((aimY - startY) / dist) * speed,
                facing: castFacing,
                color: '#9c36b5',
                damage: 54,
                maxDistance: 780,
                traveled: 0,
                splashRadius: 0,
                hitIds: new Set(),
              });
            }, 420);
            continue;
          }

          if (Math.abs(dx) <= def.attackRange) {
            if (now - monster.lastAttackAt >= def.attackCooldownMs) {
              monster.lastAttackAt = now;
              monster.state = 'attack';
              monster.actionAnimUntil = now + 680;
              const bossRef = monster;
              const targetId = target.id;
              setTimeout(() => {
                if (!bossRef.alive) return;
                const liveTarget = this.players.get(targetId);
                if (liveTarget && liveTarget.alive && liveTarget.mapId === bossRef.mapId && Math.abs(liveTarget.x - bossRef.x) <= def.attackRange + 55) {
                  this.damagePlayer(liveTarget, bossRef, def.damage);
                }
              }, 260);
            }
          } else {
            monster.state = 'chase';
            monster.x += Math.sign(dx) * def.speed * speedMult * dt;
          }
          const mapW = MAP_CONFIGS[monster.mapId].width;
          monster.x = Math.max(120, Math.min(mapW - 120, monster.x));
          continue;
        }

        // === VAN YEU MONSTER SKILLS (Lang Ma purple claw wave, Cự Ma purple shockwave, Huyết Ảnh crimson slash!) ===
        if (
          (monster.type === 'lang_ma_u_anh' || monster.type === 'cu_ma_nham_giap' || monster.type === 'huyet_anh_yeu') &&
          Math.abs(dx) >= 110 &&
          Math.abs(dx) <= 390 &&
          now - monster.lastBlastAt >= (monster.type === 'cu_ma_nham_giap' ? 4600 : 3800)
        ) {
          monster.lastBlastAt = now;
          monster.state = 'skill';
          monster.actionAnimUntil = now + 560;
          const id = `proj_${this.nextProjectileId++}`;
          const startX = monster.x + monster.facing * 42;
          const startY = monster.type === 'cu_ma_nham_giap' ? WORLD_CONFIG.GROUND_Y - 26 : monster.y - 44;
          const aimX = target.x;
          const aimY = monster.type === 'cu_ma_nham_giap' ? WORLD_CONFIG.GROUND_Y - 26 : target.y - 46;
          const dist = Math.max(10, Math.hypot(aimX - startX, aimY - startY));
          const speed = monster.type === 'huyet_anh_yeu' ? 360 : monster.type === 'lang_ma_u_anh' ? 350 : 285;
          const projStyle =
            monster.type === 'huyet_anh_yeu'
              ? 'huyet_slash'
              : monster.type === 'cu_ma_nham_giap'
                ? 'nham_wave'
                : 'lang_claw';
          this.projectiles.set(id, {
            id,
            ownerId: monster.id,
            isBossProjectile: true,
            projStyle,
            mapId: monster.mapId,
            classId: 'phong_anh',
            skillLevel: 3,
            x: startX,
            y: startY,
            vx: ((aimX - startX) / dist) * speed,
            vy: ((aimY - startY) / dist) * speed,
            facing: monster.facing,
            color: monster.type === 'huyet_anh_yeu' ? '#ff4d6d' : '#ae3ec9',
            damage: Math.round(def.damage * 1.15),
            maxDistance: 460,
            traveled: 0,
            splashRadius: 0,
            hitIds: new Set(),
          });
          continue;
        }

        // Flying bat smoothly swoops altitude toward player while staying airborne!
        if (isFlyMob) {
          const desiredY = Math.min(WORLD_CONFIG.GROUND_Y - 68, Math.max(WORLD_CONFIG.GROUND_Y - 190, target.y - 82));
          monster.y += (desiredY - monster.y) * Math.min(1, dt * 3.5);
        }

        // RAID BOSS RANGED SKILL: Hắc Ma Phá Thiên Chưởng (0.50s charge -> fire -> 0.55s recovery!)
        if (isRaidBoss && Math.abs(dx) >= 210 && Math.abs(dx) <= 620 && now - monster.lastBlastAt >= 4800) {
          monster.lastBlastAt = now;
          monster.state = 'blast';
          monster.actionAnimUntil = now + 1330;

          const bossRef = monster;
          const targetId = target.id;
          const castFacing = monster.facing;
          setTimeout(() => {
            if (!bossRef.alive) return;
            const liveTarget = this.players.get(targetId);
            const id = `proj_${this.nextProjectileId++}`;
            const startX = bossRef.x + castFacing * 100;
            const startY = bossRef.y - 175;
            const aimX = liveTarget && liveTarget.mapId === bossRef.mapId ? liveTarget.x : startX + castFacing * 450;
            const aimY = liveTarget && liveTarget.mapId === bossRef.mapId ? liveTarget.y - 48 : startY;
            const dist = Math.max(10, Math.hypot(aimX - startX, aimY - startY));
            const speed = 390;
            this.projectiles.set(id, {
              id,
              ownerId: bossRef.id,
              isBossProjectile: true,
              mapId: bossRef.mapId,
              classId: 'hoa_linh',
              skillLevel: 5,
              x: startX,
              y: startY,
              vx: ((aimX - startX) / dist) * speed,
              vy: ((aimY - startY) / dist) * speed,
              facing: castFacing,
              color: '#c92a2a',
              damage: 58,
              maxDistance: 800,
              traveled: 0,
              splashRadius: 0,
              hitIds: new Set(),
            });
          }, 500);
          continue;
        }

        if (Math.abs(dx) <= def.attackRange && Math.abs(target.y - monster.y) <= (isRaidBoss ? 140 : isFlyMob ? 110 : 75)) {
          if (now - monster.lastAttackAt >= def.attackCooldownMs) {
            monster.lastAttackAt = now;
            monster.state = 'attack';
            if (
              monster.type === 'dt_cung_thu' ||
              monster.type === 'dt_phap_su' ||
              monster.type === 'dt_boss_thanh_phong' ||
              monster.type === 'dt_boss_chien_than' ||
              monster.type === 'hac_sat_ma_ton'
            ) {
              monster.state = 'blast';
              monster.actionAnimUntil = now + 560;
              const mobRef = monster;
              const projStyle =
                monster.type === 'dt_boss_chien_than' || monster.type === 'hac_sat_ma_ton'
                  ? 'boss_crimson'
                  : monster.type === 'dt_boss_thanh_phong'
                    ? 'petal_fan'
                    : monster.type === 'dt_phap_su'
                      ? 'van_yeu_purple'
                      : 'huyet_slash';
              const projColor =
                monster.type === 'dt_boss_chien_than'
                  ? '#ff3b5c'
                  : monster.type === 'dt_boss_thanh_phong'
                    ? '#38d9ff'
                    : monster.type === 'dt_phap_su'
                      ? '#cc5de8'
                      : '#ff6b6b';
              const volleyCount =
                monster.type === 'dt_boss_thanh_phong'
                  ? 3
                  : monster.type === 'dt_boss_chien_than' && (monster.bossPhase || 1) >= 2
                    ? 2
                    : 1;
              setTimeout(() => {
                if (!mobRef.alive || Date.now() < mobRef.hitStunUntil) return;
                for (let k = 0; k < volleyCount; k++) {
                  const spreadVy = volleyCount === 3 ? (k - 1) * 55 : volleyCount === 2 ? (k === 0 ? -24 : 24) : 0;
                  const pid = `dtproj_${this.nextProjectileId++}`;
                  this.projectiles.set(pid, {
                    id: pid,
                    ownerId: mobRef.id,
                    isBossProjectile: true,
                    projStyle,
                    mapId: mobRef.mapId,
                    classId: 'hoa_linh',
                    skillLevel: monster.type === 'dt_boss_chien_than' ? 5 : 2,
                    x: mobRef.x + mobRef.facing * 48,
                    y: mobRef.y - def.height * 0.52,
                    vx: mobRef.facing * (monster.type === 'dt_boss_thanh_phong' ? 500 : 410),
                    vy: spreadVy,
                    facing: mobRef.facing,
                    color: projColor,
                    damage: def.damage,
                    maxDistance: 680,
                    traveled: 0,
                    splashRadius: monster.type === 'dt_boss_chien_than' ? 75 : 24,
                    hitIds: new Set(),
                  });
                }
              }, 220);
            } else if (isRaidBoss) {
              // 3-phase Punch: 320ms windup -> strike impact (+knockback) -> 420ms recovery
              monster.actionAnimUntil = now + 960;
              const bossRef = monster;
              const targetId = target.id;
              const strikeFacing = monster.facing;
              setTimeout(() => {
                if (!bossRef.alive) return;
                const liveTarget = this.players.get(targetId);
                if (
                  liveTarget &&
                  liveTarget.alive &&
                  liveTarget.mapId === bossRef.mapId &&
                  Math.abs(liveTarget.x - bossRef.x) <= def.attackRange + 55
                ) {
                  this.damagePlayer(liveTarget, bossRef, def.damage);
                  const mapW = MAP_CONFIGS[bossRef.mapId].width;
                  liveTarget.x = Math.max(80, Math.min(mapW - 80, liveTarget.x + strikeFacing * 65));
                }
              }, 320);
            } else {
              // NRO-style 200ms attack windup telegraph before melee impact so player can dodge/dash!
              monster.actionAnimUntil = now + 460;
              const mobRef = monster;
              const targetId = target.id;
              setTimeout(() => {
                if (!mobRef.alive || Date.now() < mobRef.hitStunUntil) return;
                const liveTarget = this.players.get(targetId);
                if (
                  liveTarget &&
                  liveTarget.alive &&
                  liveTarget.mapId === mobRef.mapId &&
                  Math.abs(liveTarget.x - mobRef.x) <= def.attackRange + 36 &&
                  Math.abs(liveTarget.y - mobRef.y) <= (isFlyMob ? 120 : 85)
                ) {
                  this.damagePlayer(liveTarget, mobRef, def.damage);
                }
              }, 200);
            }
          } else {
            // Brief combat idle / spacing while waiting for next attack cooldown
            monster.state = 'idle';
            if (Math.abs(sepVx) > 8) {
              monster.x += sepVx * dt;
            }
          }
        } else {
          monster.state = 'chase';
          const desiredStop = Math.max(38, def.attackRange * 0.78);
          const chaseVx = Math.abs(dx) > desiredStop ? Math.sign(dx) * def.speed : 0;
          monster.x += (chaseVx + sepVx) * dt;
        }
      } else {
        // Out of combat: gradually regenerate HP if undamaged for >5s while returning to spawn
        if (monster.hp < monster.maxHp && now - monster.lastDamagedAt > 5000) {
          monster.hp = Math.min(monster.maxHp, monster.hp + Math.ceil(monster.maxHp * 0.05 * dt));
        }
        // Flying mobs gently glide in smooth figure-8 waves during patrol
        if (isFlyMob) {
          const baseAlt = monster.type === 'tinh_linh_may' ? 148 : monster.type === 'tien_nu_hoa_dao' ? 156 : 125;
          const cruiseY = WORLD_CONFIG.GROUND_Y - baseAlt + Math.sin(now * 0.0032 + monster.spawnX) * 26;
          monster.y += (cruiseY - monster.y) * Math.min(1, dt * 3.5);
        }

        const distFromSpawn = monster.x - monster.spawnX;
        const maxPatrol = isRaidBoss ? 220 : isFlyMob ? 155 : 135;
        if (Math.abs(distFromSpawn) > maxPatrol) {
          monster.patrolDir = distFromSpawn > 0 ? -1 : 1;
        }

        monster.patrolTimer -= dt * 1000;
        if (monster.patrolTimer <= 0) {
          if (Math.random() < 0.18 && !isFlyMob) {
            monster.state = 'idle';
            monster.patrolTimer = 550 + Math.random() * 650;
          } else {
            monster.state = 'walk';
            monster.patrolTimer = 1400 + Math.random() * 1800;
            if (Math.abs(distFromSpawn) <= 95) {
              monster.patrolDir = Math.random() < 0.5 ? -1 : 1;
            }
          }
        }

        if (monster.state === 'walk' || isFlyMob || Math.abs(distFromSpawn) > maxPatrol) {
          monster.state = 'walk';
          monster.facing = monster.patrolDir;
          monster.x += (monster.patrolDir * def.speed * 0.65 + sepVx * 0.35) * dt;
        }
      }

      const mapW = MAP_CONFIGS[monster.mapId].width;
      const minX = monster.mapId === 'map_thien_tien_dao' ? THAN_TIEN_DAO_CONFIG.SAFE_ZONE_MAX_X + 40 : 120;
      const maxX =
        monster.mapId === 'map_thien_tien_dao' && monster.type !== 'cuu_vi_ho_tien'
          ? THAN_TIEN_DAO_CONFIG.BOSS_ARENA_START_X - 60
          : mapW - 120;
      monster.x = Math.max(minX, Math.min(maxX, monster.x));
    }
  }

  private damagePlayer(player: ServerPlayer, monster: ServerMonster, damage: number): void {
    if (!player.alive || player.godMode) return;
    const now = Date.now();
    if (now < player.invulnUntil) return; // Dash i-frames!
    const def = this.computeDefense(player);
    const hasVajraShield = Boolean(player.shieldUntil && now < player.shieldUntil);
    const rawMitigated = Math.max(1, damage - Math.floor(def * 0.4));
    const mitigated = hasVajraShield ? Math.max(1, Math.round(rawMitigated * 0.5)) : rawMitigated;
    player.hp = Math.max(0, player.hp - mitigated);
    player.lastCombatAt = now;

    // Kim Cang Hộ Thể damage reflect!
    if (hasVajraShield && monster.alive) {
      this.damageMonster(monster, player, Math.max(8, Math.round(damage * 0.4)), 'punch', 3);
    }

    this.callbacks.onDamage({
      mapId: player.mapId,
      targetType: 'player',
      targetId: player.id,
      attackerId: monster.id,
      amount: mitigated,
      x: Math.round(player.x),
      y: Math.round(player.y - 52),
    });

    if (player.hp <= 0) {
      player.alive = false;
      player.anim = 'dead';
      player.respawnAt = now + WORLD_CONFIG.PLAYER_RESPAWN_MS;
      this.pushSystemMessage(`${player.name} bị ${monster.name} đánh gục! Đang hồi sinh tại cổng rừng...`);
    }
  }
}
