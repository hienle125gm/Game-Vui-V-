export type MartialClassId = 'thiet_quyen' | 'phong_anh' | 'hoa_linh';

export type MonsterTypeId = 'slime' | 'soi_rung' | 'ma_thu';

export type SkillType = 'punch' | 'blast';

export type StatUpgradeType = 'hp' | 'punch' | 'blast' | 'speed';

export type MapId = 'lang_linh_thu' | 'rung_linh_thu';

export type EquipSlot = 'weapon' | 'armor';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  tier?: 'basic' | 'advanced' | 'epic' | 'legendary';
  price: number;
  bonusAtk: number;
  bonusHp: number;
  bonusSpeed?: number;
  color: string;
  tintHex: number;
  visualSet?: 'thanh_y' | 'xich_hoa' | 'huyen_vu' | 'tien_phong' | 'hoa_ma' | 'than_long';
  description: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  targetMonster: MonsterTypeId;
  targetCount: number;
  rewardGold: number;
  rewardExp: number;
}

export interface PlayerQuestProgress {
  questId: string;
  status: 'available' | 'active' | 'completed' | 'claimed';
  progress: number;
}

export interface PlayerUpgrades {
  hp: number;
  punch: number;
  blast: number;
  speed: number;
}

export interface StatUpgradeConfig {
  id: StatUpgradeType;
  name: string;
  statLabel: string;
  description: string;
  bonusPerLevel: number;
  baseCostExp: number;
  costStepExp: number;
  maxLevel: number;
}

export const MAP_CONFIGS: Record<MapId, { id: MapId; name: string; width: number; safeZone: boolean }> = {
  lang_linh_thu: {
    id: 'lang_linh_thu',
    name: 'Làng Linh Thú',
    width: 1800,
    safeZone: true,
  },
  rung_linh_thu: {
    id: 'rung_linh_thu',
    name: 'Rừng Linh Thú',
    width: 2400,
    safeZone: false,
  },
};

export const VILLAGE_NPCS = {
  QUEST_X: 240,
  SHOP_X: 560,
  CHEST_X: 840,
  PORTAL_TO_FOREST_X: 1710,
  FOREST_PORTAL_TO_VILLAGE_X: 70,
  DUMMY_POSITIONS: [1110, 1200, 1290, 1380, 1470],
} as const;

export const EQUIPMENT_DEFINITIONS: Record<string, EquipmentItem> = {
  // === VŨ KHÍ (KIẾM / ĐAO) ===
  sword_thanh_phong: {
    id: 'sword_thanh_phong',
    name: 'Thanh Phong Kiếm',
    slot: 'weapon',
    tier: 'basic',
    price: 25,
    bonusAtk: 8,
    bonusHp: 0,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: 'Bảo kiếm thanh phong nhẹ bẫng, tăng +8 Sát thương.',
  },
  sword_huyet_long: {
    id: 'sword_huyet_long',
    name: 'Huyết Long Đao',
    slot: 'weapon',
    tier: 'advanced',
    price: 65,
    bonusAtk: 18,
    bonusHp: 0,
    color: '#ff4d4f',
    tintHex: 0xff4d4f,
    description: 'Đao khí rực lửa xé gió, tăng +18 Sát thương.',
  },
  sword_thien_loi: {
    id: 'sword_thien_loi',
    name: 'Thiên Lôi Thần Kiếm',
    slot: 'weapon',
    tier: 'epic',
    price: 140,
    bonusAtk: 32,
    bonusHp: 0,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: 'Thần kiếm sấm sét hoàng kim, tăng +32 Sát thương.',
  },
  sword_than_long: {
    id: 'sword_than_long',
    name: 'Thần Long Bảo Kiếm',
    slot: 'weapon',
    tier: 'legendary',
    price: 260,
    bonusAtk: 52,
    bonusHp: 40,
    color: '#ffe066',
    tintHex: 0xffe066,
    description: 'Thần kiếm khắc long văn hoàng kim: +52 Công, +40 HP.',
  },
  sword_hoa_ma: {
    id: 'sword_hoa_ma',
    name: 'Hỏa Ma Đại Đao',
    slot: 'weapon',
    tier: 'legendary',
    price: 340,
    bonusAtk: 68,
    bonusHp: 20,
    color: '#ff595e',
    tintHex: 0xff595e,
    description: 'Ma đao rực cháy địa ngục: +68 Công, +20 HP.',
  },

  // === TRANG PHỤC / BỘ GIÁP (ĐỔI NGOẠI HÌNH ĐẦY ĐỦ) ===
  armor_thanh_y: {
    id: 'armor_thanh_y',
    name: 'Thanh Y Võ Phục',
    slot: 'armor',
    tier: 'basic',
    price: 30,
    bonusAtk: 0,
    bonusHp: 35,
    color: '#20c997',
    tintHex: 0x9ef0d8,
    visualSet: 'thanh_y',
    description: 'Võ phục tiên hiệp sắc xanh ngọc, tăng +35 HP tối đa.',
  },
  armor_xich_hoa: {
    id: 'armor_xich_hoa',
    name: 'Xích Hỏa Chiến Giáp',
    slot: 'armor',
    tier: 'basic',
    price: 75,
    bonusAtk: 4,
    bonusHp: 80,
    color: '#ff6b35',
    tintHex: 0xffc7a6,
    visualSet: 'xich_hoa',
    description: 'Chiến giáp đỏ rực hộ thân: +80 HP, +4 Công.',
  },
  armor_tien_phong: {
    id: 'armor_tien_phong',
    name: 'Bộ Tiên Phong (Cao Cấp)',
    slot: 'armor',
    tier: 'advanced',
    price: 120,
    bonusAtk: 12,
    bonusHp: 140,
    bonusSpeed: 18,
    color: '#63e6be',
    tintHex: 0xd8fff4,
    visualSet: 'tien_phong',
    description: 'Áo + Quần + Khăn Tiên Phong tóc bạc & dải lụa bay: +140 HP, +12 Công, +18 Tốc độ.',
  },
  armor_hoa_ma: {
    id: 'armor_hoa_ma',
    name: 'Bộ Hỏa Ma (Siêu Cấp)',
    slot: 'armor',
    tier: 'epic',
    price: 220,
    bonusAtk: 26,
    bonusHp: 240,
    bonusSpeed: 10,
    color: '#ff4d4f',
    tintHex: 0xffb3b3,
    visualSet: 'hoa_ma',
    description: 'Áo + Quần + Sừng Hỏa Ma vai bốc lửa & lõi rực cháy: +240 HP, +26 Công, +10 Tốc độ.',
  },
  armor_than_long: {
    id: 'armor_than_long',
    name: 'Bộ Thần Long (Thần Thoại)',
    slot: 'armor',
    tier: 'legendary',
    price: 380,
    bonusAtk: 45,
    bonusHp: 400,
    bonusSpeed: 22,
    color: '#ffd43b',
    tintHex: 0xfff3bf,
    visualSet: 'than_long',
    description: 'Áo + Quần + Vương Miện & Đuôi Thần Long hoàng kim: +400 HP, +45 Công, +22 Tốc độ.',
  },
};

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  {
    id: 'quest_slime',
    title: 'Dọn Sạch Bãi Slime',
    description: 'Tiêu diệt 5 con Slime tại Rừng Linh Thú để bảo vệ dân làng.',
    targetMonster: 'slime',
    targetCount: 5,
    rewardGold: 50,
    rewardExp: 80,
  },
  {
    id: 'quest_wolf',
    title: 'Đánh Đuổi Sói Rừng',
    description: 'Tiêu diệt 4 con Sói Rừng hung dữ ở sâu trong Rừng Linh Thú.',
    targetMonster: 'soi_rung',
    targetCount: 4,
    rewardGold: 90,
    rewardExp: 140,
  },
  {
    id: 'quest_demon',
    title: 'Chinh Phục Ma Thú',
    description: 'Tiêu diệt 2 con Ma Thú tại Hang Ổ Ma Thú để khẳng định thực lực.',
    targetMonster: 'ma_thu',
    targetCount: 2,
    rewardGold: 180,
    rewardExp: 260,
  },
];

export const STAT_UPGRADE_CONFIGS: Record<StatUpgradeType, StatUpgradeConfig> = {
  hp: {
    id: 'hp',
    name: 'Thể Phách',
    statLabel: 'HP Tối Đa',
    description: 'Tăng sinh lực tối đa và hồi phục ngay phần máu tăng thêm.',
    bonusPerLevel: 20,
    baseCostExp: 20,
    costStepExp: 15,
    maxLevel: 20,
  },
  punch: {
    id: 'punch',
    name: 'Quyền Lực',
    statLabel: 'Sát Thương Đấm (J)',
    description: 'Gia tăng uy lực đòn đấm cận chiến.',
    bonusPerLevel: 4,
    baseCostExp: 25,
    costStepExp: 20,
    maxLevel: 20,
  },
  blast: {
    id: 'blast',
    name: 'Nội Công',
    statLabel: 'Sát Thương Chưởng (K)',
    description: 'Gia tăng sức mạnh chưởng pháp tầm xa.',
    bonusPerLevel: 6,
    baseCostExp: 30,
    costStepExp: 25,
    maxLevel: 20,
  },
  speed: {
    id: 'speed',
    name: 'Thân Pháp',
    statLabel: 'Tốc Độ Di Chuyển',
    description: 'Tăng tốc độ chạy và khả năng né đòn.',
    bonusPerLevel: 12,
    baseCostExp: 25,
    costStepExp: 20,
    maxLevel: 10,
  },
};

export function getUpgradeCost(stat: StatUpgradeType, currentLevel: number): number {
  const cfg = STAT_UPGRADE_CONFIGS[stat];
  return cfg.baseCostExp + currentLevel * cfg.costStepExp;
}

export function getLevelBreakthroughCost(level: number): number {
  return 70 + (level - 1) * 50;
}

export interface SkillDefinition {
  id: SkillType;
  key: 'J' | 'K';
  name: string;
  damage: number;
  cooldownMs: number;
  range: number;
  projectileSpeed?: number;
  color: string;
}

export interface ClassDefinition {
  id: MartialClassId;
  name: string;
  title: string;
  description: string;
  maxHp: number;
  speed: number;
  primaryColor: string;
  accentColor: string;
  skills: {
    punch: SkillDefinition;
    blast: SkillDefinition;
  };
}

export interface MonsterDefinition {
  id: MonsterTypeId;
  name: string;
  maxHp: number;
  damage: number;
  exp: number;
  gold: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldownMs: number;
  width: number;
  height: number;
}

export const WORLD_CONFIG = {
  WIDTH: 2400,
  HEIGHT: 600,
  GROUND_Y: 492,
  GRAVITY: 1100,
  JUMP_VELOCITY: -470,
  SPAWN_X: 240,
  MONSTER_RESPAWN_MS: 5000,
  PLAYER_RESPAWN_MS: 5000,
  SERVER_TICK_MS: 50,
} as const;

export const CLASS_DEFINITIONS: Record<MartialClassId, ClassDefinition> = {
  thiet_quyen: {
    id: 'thiet_quyen',
    name: 'Thiết Quyền',
    title: 'Cương Mãnh Cận Chiến',
    description: 'Sinh lực dồi dào, quyền cước uy mãnh, chuyên càn quét cận chiến.',
    maxHp: 150,
    speed: 205, // +35% speed boost
    primaryColor: '#d93829',
    accentColor: '#f5a623',
    skills: {
      punch: {
        id: 'punch',
        key: 'J',
        name: 'Thiết Sơn Quyền',
        damage: 20,
        cooldownMs: 600,
        range: 55,
        color: '#ff4d4f',
      },
      blast: {
        id: 'blast',
        key: 'K',
        name: 'Liệt Địa Chưởng',
        damage: 35,
        cooldownMs: 3000,
        range: 220,
        projectileSpeed: 420,
        color: '#ff3b1f',
      },
    },
  },
  phong_anh: {
    id: 'phong_anh',
    name: 'Phong Ảnh',
    title: 'Thân Pháp Linh Hoạt',
    description: 'Tốc độ di chuyển vượt trội, ra chiêu nhanh gọn bằng kiếm khí thanh phong.',
    maxHp: 110,
    speed: 255, // +34% speed boost
    primaryColor: '#1f9d65',
    accentColor: '#4be8ff',
    skills: {
      punch: {
        id: 'punch',
        key: 'J',
        name: 'Ảnh Phong Quyền',
        damage: 15,
        cooldownMs: 350,
        range: 50,
        color: '#4de89b',
      },
      blast: {
        id: 'blast',
        key: 'K',
        name: 'Thanh Phong Kiếm Khí',
        damage: 28,
        cooldownMs: 2000,
        range: 280,
        projectileSpeed: 560,
        color: '#38d9ff',
      },
    },
  },
  hoa_linh: {
    id: 'hoa_linh',
    name: 'Hỏa Linh',
    title: 'Bộc Phát Hỏa Diễm',
    description: 'Nội công thâm hậu, chiêu Hỏa Long Chưởng gây sát thương hủy diệt.',
    maxHp: 100,
    speed: 196, // +35% speed boost
    primaryColor: '#e85d1a',
    accentColor: '#ffd147',
    skills: {
      punch: {
        id: 'punch',
        key: 'J',
        name: 'Hỏa Quyền',
        damage: 12,
        cooldownMs: 500,
        range: 45,
        color: '#ff9436',
      },
      blast: {
        id: 'blast',
        key: 'K',
        name: 'Hỏa Long Chưởng',
        damage: 45,
        cooldownMs: 4000,
        range: 320,
        projectileSpeed: 330,
        color: '#ff6a00',
      },
    },
  },
};

export const MONSTER_DEFINITIONS: Record<MonsterTypeId, MonsterDefinition> = {
  slime: {
    id: 'slime',
    name: 'Slime',
    maxHp: 60,
    damage: 5,
    exp: 10,
    gold: 2,
    speed: 48,
    aggroRange: 210,
    attackRange: 56,
    attackCooldownMs: 1400,
    width: 44,
    height: 36,
  },
  soi_rung: {
    id: 'soi_rung',
    name: 'Sói Rừng',
    maxHp: 120,
    damage: 12,
    exp: 25,
    gold: 5,
    speed: 98,
    aggroRange: 290,
    attackRange: 64,
    attackCooldownMs: 1200,
    width: 64,
    height: 44,
  },
  ma_thu: {
    id: 'ma_thu',
    name: 'Ma Thú',
    maxHp: 300,
    damage: 20,
    exp: 60,
    gold: 15,
    speed: 68,
    aggroRange: 340,
    attackRange: 78,
    attackCooldownMs: 1550,
    width: 78,
    height: 82,
  },
};

export interface PlayerState {
  id: string;
  name: string;
  classId: MartialClassId;
  mapId: MapId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  level: number;
  exp: number;
  expToNext: number;
  availableExp: number;
  upgrades: PlayerUpgrades;
  gold: number;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  inventory: string[];
  chest: string[];
  quests: Record<string, PlayerQuestProgress>;
  alive: boolean;
  anim: 'idle' | 'run' | 'jump' | 'punch' | 'blast' | 'dead';
}

export interface MonsterState {
  id: string;
  type: MonsterTypeId;
  name: string;
  x: number;
  y: number;
  spawnX: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  alive: boolean;
  state: 'idle' | 'walk' | 'chase' | 'attack' | 'dead';
  respawnAt?: number;
}

export interface DummyState {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface ProjectileState {
  id: string;
  ownerId: string;
  mapId: MapId;
  classId: MartialClassId;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  color: string;
}

export interface DamageEvent {
  mapId: MapId;
  targetType: 'monster' | 'player' | 'dummy';
  targetId: string;
  attackerId: string;
  amount: number;
  x: number;
  y: number;
  isCrit?: boolean;
  skill?: SkillType;
}

export interface ChatMessage {
  id: string;
  channel: 'Thế Giới' | 'Hệ Thống';
  sender: string;
  text: string;
  timestamp: number;
}

export interface WorldSnapshot {
  players: PlayerState[];
  monsters: MonsterState[];
  dummies: DummyState[];
  projectiles: ProjectileState[];
  serverTime: number;
}

export interface JoinPayload {
  name: string;
  classId: MartialClassId;
  savedChest?: string[];
  savedInventory?: string[];
  savedWeapon?: string | null;
  savedArmor?: string | null;
}

export interface MovePayload {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  anim: 'idle' | 'run' | 'jump';
}

export interface AttackPayload {
  skill: SkillType;
  facing: 1 | -1;
}

export interface AttackBroadcast {
  playerId: string;
  mapId: MapId;
  classId: MartialClassId;
  skill: SkillType;
  x: number;
  y: number;
  facing: 1 | -1;
}
