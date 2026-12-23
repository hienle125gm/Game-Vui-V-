export type MartialClassId = 'thiet_quyen' | 'phong_anh' | 'hoa_linh';

export type MonsterTypeId = 'slime' | 'soi_rung' | 'ma_thu';

export type SkillType = 'punch' | 'blast';

export type StatUpgradeType = 'hp' | 'punch' | 'blast' | 'speed';

export type MapId = 'lang_linh_thu' | 'rung_linh_thu';

export type EquipSlot = 'weapon' | 'armor' | 'pants' | 'head';

export type GearSetId = 'tien_phong' | 'hoa_ma' | 'than_long';

export type CostumeRarity = 'common' | 'rare' | 'epic' | 'mythic';

export interface CostumeDefinition {
  id: string;
  name: string;
  rarity: CostumeRarity;
  rarityLabel: string;
  rarityColor: string;
  priceGold: number;
  priceGems: number;
  bonusHp: number;
  bonusAtk: number;
  bonusSpeed: number;
  auraColor: number;
  description: string;
}

export const COSTUME_DEFINITIONS: Record<string, CostumeDefinition> = {
  ct_tieu_hiep: {
    id: 'ct_tieu_hiep',
    name: 'Tiểu Hiệp Cổ Phong',
    rarity: 'common',
    rarityLabel: 'Thường',
    rarityColor: '#8ce99a',
    priceGold: 80,
    priceGems: 0,
    bonusHp: 45,
    bonusAtk: 6,
    bonusSpeed: 8,
    auraColor: 0x69db7c,
    description: 'Cải trang võ sĩ cổ phong gọn gàng, linh hoạt.',
  },
  ct_ngo_khong: {
    id: 'ct_ngo_khong',
    name: 'Võ Đạo Ngộ Không',
    rarity: 'rare',
    rarityLabel: 'Hiếm',
    rarityColor: '#4dabf7',
    priceGold: 220,
    priceGems: 0,
    bonusHp: 120,
    bonusAtk: 18,
    bonusSpeed: 12,
    auraColor: 0x38d9ff,
    description: 'Võ phục cam – xanh dương kinh điển, tụ chưởng hào quang xanh.',
  },
  ct_bach_kiem: {
    id: 'ct_bach_kiem',
    name: 'Bạch Kiếm Tiên',
    rarity: 'epic',
    rarityLabel: 'Sử Thi',
    rarityColor: '#cc5de8',
    priceGold: 450,
    priceGems: 0,
    bonusHp: 220,
    bonusAtk: 34,
    bonusSpeed: 18,
    auraColor: 0x63e6be,
    description: 'Tóc trắng áo choàng tiên kiếm, thân pháp phiêu dật.',
  },
  ct_huyet_ma: {
    id: 'ct_huyet_ma',
    name: 'Huyết Ma Tôn Giả',
    rarity: 'epic',
    rarityLabel: 'Sử Thi',
    rarityColor: '#ff6b6b',
    priceGold: 600,
    priceGems: 0,
    bonusHp: 300,
    bonusAtk: 48,
    bonusSpeed: 15,
    auraColor: 0xff4d1f,
    description: 'Sừng lửa & hắc giáp bốc cháy, sát khí áp đảo.',
  },
  ct_hoang_kim_than: {
    id: 'ct_hoang_kim_than',
    name: 'Siêu Chiến Thần Hoàng Kim',
    rarity: 'mythic',
    rarityLabel: 'Thần Thoại',
    rarityColor: '#ffd43b',
    priceGold: 1200,
    priceGems: 20,
    bonusHp: 500,
    bonusAtk: 75,
    bonusSpeed: 26,
    auraColor: 0xffe066,
    description: 'Biến hình tóc vàng rực & giáp thần hoàng kim, hào quang sấm sét.',
  },
};

export type AdminActionType =
  | 'refill_vitals'
  | 'toggle_godmode'
  | 'add_resources'
  | 'max_all'
  | 'respawn_monsters'
  | 'teleport_village'
  | 'teleport_forest'
  | 'switch_class_thiet_quyen'
  | 'switch_class_phong_anh'
  | 'switch_class_hoa_linh';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  tier?: 'basic' | 'advanced' | 'epic' | 'legendary';
  setId?: GearSetId;
  price: number;
  bonusAtk: number;
  bonusHp: number;
  bonusDef?: number;
  bonusSpeed?: number;
  color: string;
  tintHex: number;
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
  CHEST_X: 820,
  MASTER_X: 985,
  PORTAL_TO_FOREST_X: 1710,
  FOREST_PORTAL_TO_VILLAGE_X: 70,
  DUMMY_POSITIONS: [1130, 1215, 1300, 1385, 1470],
} as const;

export const SKILL_MAX_LEVEL = 5;

export const COMBAT_CONFIG = {
  BASE_MAX_MP: 100,
  BLAST_MP_COST: 22,
  PUNCH_MP_GAIN: 6,
  CHARGE_MP_PER_SEC: 28,
  CHARGE_HP_PER_SEC: 14,
  DASH_COOLDOWN_MS: 1800,
  COMBO_WINDOW_MS: 1200,
} as const;

export const SKILL_BOOK_COSTS: Record<number, number> = {
  2: 100,
  3: 300,
  4: 700,
  5: 1500,
};

export function getSkillDamageMultiplier(lv: number): number {
  if (lv >= 5) return 3.0; // Đột phá cảnh giới Lv.5: x3 sát thương Lv.1!
  if (lv === 4) return 1.75;
  if (lv === 3) return 1.5;
  if (lv === 2) return 1.25;
  return 1.0;
}

export function getSkillCooldownMultiplier(lv: number): number {
  return lv >= 5 ? 0.8 : 1.0; // Lv.5 giảm 20% hồi chiêu
}

export interface PlayerSkillLevels {
  punch: number;
  blast: number;
}

export const EQUIPMENT_DEFINITIONS: Record<string, EquipmentItem> = {
  // === BỘ 1: BỘ TIÊN PHONG (Tân thủ – Xanh lá & Trắng) ===
  armor_tien_phong: {
    id: 'armor_tien_phong',
    name: 'Áo Tiên Phong',
    slot: 'armor',
    tier: 'basic',
    setId: 'tien_phong',
    price: 30,
    bonusAtk: 2,
    bonusHp: 45,
    bonusDef: 4,
    color: '#2ecc71',
    tintHex: 0xa8f5d2,
    description: 'Võ phục Tiên Phong xanh trắng nhẹ nhàng: +45 HP, +4 Giáp, +2 Công.',
  },
  pants_tien_phong: {
    id: 'pants_tien_phong',
    name: 'Quần Tiên Phong',
    slot: 'pants',
    tier: 'basic',
    setId: 'tien_phong',
    price: 25,
    bonusAtk: 0,
    bonusHp: 30,
    bonusDef: 3,
    bonusSpeed: 10,
    color: '#2ecc71',
    tintHex: 0xa8f5d2,
    description: 'Quần võ Tiên Phong gọn gàng: +30 HP, +3 Giáp, +10 Tốc độ.',
  },
  head_tien_phong: {
    id: 'head_tien_phong',
    name: 'Khăn Tiên Phong',
    slot: 'head',
    tier: 'basic',
    setId: 'tien_phong',
    price: 20,
    bonusAtk: 5,
    bonusHp: 15,
    bonusDef: 2,
    bonusSpeed: 8,
    color: '#63e6be',
    tintHex: 0xc3fae8,
    description: 'Khăn buộc đầu Tiên Phong kèm dải lụa: +5 Công, +15 HP, +8 Tốc độ.',
  },

  // === BỘ 2: BỘ HỎA MA (Siêu cấp – Đen & Đỏ rực) ===
  armor_hoa_ma: {
    id: 'armor_hoa_ma',
    name: 'Áo Hỏa Ma',
    slot: 'armor',
    tier: 'epic',
    setId: 'hoa_ma',
    price: 110,
    bonusAtk: 14,
    bonusHp: 140,
    bonusDef: 10,
    color: '#ff4d4f',
    tintHex: 0xffb3b3,
    description: 'Chiến giáp Hỏa Ma đen đỏ có lõi lửa rực cháy: +140 HP, +14 Công, +10 Giáp.',
  },
  pants_hoa_ma: {
    id: 'pants_hoa_ma',
    name: 'Quần Hỏa Ma',
    slot: 'pants',
    tier: 'epic',
    setId: 'hoa_ma',
    price: 85,
    bonusAtk: 8,
    bonusHp: 90,
    bonusDef: 7,
    bonusSpeed: 12,
    color: '#ff6b35',
    tintHex: 0xffccb3,
    description: 'Quần giáp Hỏa Ma đỏ thẫm viền gai thép: +90 HP, +8 Công, +7 Giáp, +12 Tốc độ.',
  },
  head_hoa_ma: {
    id: 'head_hoa_ma',
    name: 'Sừng Hỏa Ma',
    slot: 'head',
    tier: 'epic',
    setId: 'hoa_ma',
    price: 75,
    bonusAtk: 18,
    bonusHp: 45,
    bonusDef: 4,
    color: '#ff595e',
    tintHex: 0xffb3b3,
    description: 'Cặp sừng Hỏa Ma bốc cháy rực lửa: +18 Công, +45 HP, +4 Giáp.',
  },

  // === BỘ 3: BỘ THẦN LONG (Thần thoại – Vàng kim & Xanh dương) ===
  armor_than_long: {
    id: 'armor_than_long',
    name: 'Áo Thần Long',
    slot: 'armor',
    tier: 'legendary',
    setId: 'than_long',
    price: 220,
    bonusAtk: 26,
    bonusHp: 260,
    bonusDef: 18,
    color: '#ffd43b',
    tintHex: 0xfff3bf,
    description: 'Long Giáp hoàng kim chạm khắc vảy rồng: +260 HP, +26 Công, +18 Giáp.',
  },
  pants_than_long: {
    id: 'pants_than_long',
    name: 'Quần Thần Long',
    slot: 'pants',
    tier: 'legendary',
    setId: 'than_long',
    price: 170,
    bonusAtk: 14,
    bonusHp: 160,
    bonusDef: 12,
    bonusSpeed: 18,
    color: '#4dabf7',
    tintHex: 0xd0ebff,
    description: 'Quần Thần Long xanh lam viền giáp vàng: +160 HP, +14 Công, +12 Giáp, +18 Tốc độ.',
  },
  head_than_long: {
    id: 'head_than_long',
    name: 'Vương Miện Thần Long',
    slot: 'head',
    tier: 'legendary',
    setId: 'than_long',
    price: 160,
    bonusAtk: 32,
    bonusHp: 90,
    bonusDef: 8,
    bonusSpeed: 10,
    color: '#ffe066',
    tintHex: 0xfff3bf,
    description: 'Vương miện rồng vàng gắn ngọc xanh: +32 Công, +90 HP, +8 Giáp, +10 Tốc độ.',
  },

  // === VŨ KHÍ (KIẾM / ĐAO) ===
  sword_thanh_phong: {
    id: 'sword_thanh_phong',
    name: 'Thanh Phong Kiếm',
    slot: 'weapon',
    tier: 'basic',
    price: 25,
    bonusAtk: 10,
    bonusHp: 0,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: 'Bảo kiếm thanh phong nhẹ bẫng: +10 Sát thương.',
  },
  sword_huyet_long: {
    id: 'sword_huyet_long',
    name: 'Huyết Long Đao',
    slot: 'weapon',
    tier: 'advanced',
    price: 65,
    bonusAtk: 20,
    bonusHp: 0,
    color: '#ff4d4f',
    tintHex: 0xff4d4f,
    description: 'Đao khí rực lửa xé gió: +20 Sát thương.',
  },
  sword_thien_loi: {
    id: 'sword_thien_loi',
    name: 'Thiên Lôi Thần Kiếm',
    slot: 'weapon',
    tier: 'epic',
    price: 140,
    bonusAtk: 34,
    bonusHp: 0,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: 'Thần kiếm sấm sét hoàng kim: +34 Sát thương.',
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
  mp: number;
  maxMp: number;
  charging: boolean;
  level: number;
  exp: number;
  expToNext: number;
  availableExp: number;
  upgrades: PlayerUpgrades;
  skillLevels: PlayerSkillLevels;
  gold: number;
  gems: number;
  isAdmin: boolean;
  godMode: boolean;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  equippedPants: string | null;
  equippedHead: string | null;
  equippedCostume: string | null;
  unlockedCostumes: string[];
  inventory: string[];
  chest: string[];
  quests: Record<string, PlayerQuestProgress>;
  alive: boolean;
  anim: 'idle' | 'run' | 'jump' | 'fly' | 'punch' | 'blast' | 'charge' | 'dash' | 'dead';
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
  skillLevel: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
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
  skillLevel?: number;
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
  accountUsername?: string;
  savedChest?: string[];
  savedInventory?: string[];
  savedWeapon?: string | null;
  savedArmor?: string | null;
  savedPants?: string | null;
  savedHead?: string | null;
  savedCostume?: string | null;
  savedUnlockedCostumes?: string[];
  savedSkillLevels?: PlayerSkillLevels;
}

export interface MovePayload {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  anim: 'idle' | 'run' | 'jump' | 'fly';
}

export interface AttackPayload {
  skill: SkillType;
  facing: 1 | -1;
  targetX?: number;
  targetY?: number;
}

export interface AttackBroadcast {
  playerId: string;
  mapId: MapId;
  classId: MartialClassId;
  skill: SkillType;
  skillLevel: number;
  comboStep?: 1 | 2 | 3;
  x: number;
  y: number;
  facing: 1 | -1;
}
