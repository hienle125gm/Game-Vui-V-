export type MartialClassId = 'thiet_quyen' | 'phong_anh' | 'hoa_linh';

export type MonsterTypeId =
  | 'slime'
  | 'soi_rung'
  | 'ma_thu'
  | 'dai_ma_vuong'
  | 'lang_ma_u_anh'
  | 'cu_ma_nham_giap'
  | 'huyet_anh_yeu'
  | 'ma_ton_van_cot'
  | 'tinh_linh_may'
  | 'ho_ly_tieu'
  | 'gau_truc_dao_tac'
  | 'tho_ngoc'
  | 'tien_nu_hoa_dao'
  | 'cuu_vi_ho_tien';

export type SkillType = 'punch' | 'blast';

export type StatUpgradeType = 'hp' | 'punch' | 'blast' | 'speed';

export type MapId = 'lang_linh_thu' | 'rung_linh_thu' | 'cam_dia_van_yeu' | 'cam_dia_ma_thu' | 'map_thien_tien_dao';

export type EquipSlot = 'weapon' | 'armor' | 'pants' | 'head';

export type GearSetId = 'tien_phong' | 'hoa_ma' | 'than_long';

export type CostumeRarity = 'common' | 'rare' | 'epic' | 'mythic';

export interface CostumeDefinition {
  id: string;
  name: string;
  assetPath: string;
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
  ct_kiem_khach: {
    id: 'ct_kiem_khach',
    name: 'Kiếm Khách Thanh Vân',
    assetPath: '/assets/costumes/ct_kiem_khach_idle.png',
    rarity: 'rare',
    rarityLabel: 'Hiếm',
    rarityColor: '#4dabf7',
    priceGold: 180,
    priceGems: 0,
    bonusHp: 140,
    bonusAtk: 22,
    bonusSpeed: 14,
    auraColor: 0x4dabf7,
    description: 'Kiếm khách áo lam bạch, 6 tư thế hoạt ảnh mượt với tuyệt kỹ Trăng Khuyết Lam Kiếm.',
  },
  ct_thieu_lam: {
    id: 'ct_thieu_lam',
    name: 'Thiếu Lâm Cao Tăng',
    assetPath: '/assets/costumes/ct_thieu_lam_idle.png',
    rarity: 'epic',
    rarityLabel: 'Sử Thi',
    rarityColor: '#cc5de8',
    priceGold: 350,
    priceGems: 0,
    bonusHp: 280,
    bonusAtk: 34,
    bonusSpeed: 14,
    auraColor: 0xffd43b,
    description: 'Cao tăng áo cà sa vàng cùng tràng hạt, 6 tư thế hoạt ảnh với Kim Cương Phật Chưởng.',
  },
  ct_phap_su: {
    id: 'ct_phap_su',
    name: 'Pháp Sư Huyền Âm',
    assetPath: '/assets/costumes/ct_phap_su_idle.png',
    rarity: 'mythic',
    rarityLabel: 'Thần Thoại',
    rarityColor: '#ffd43b',
    priceGold: 650,
    priceGems: 10,
    bonusHp: 340,
    bonusAtk: 54,
    bonusSpeed: 22,
    auraColor: 0xbe4bdb,
    description: 'Pháp sư trường bào tử kim, 6 tư thế hoạt ảnh với Huyền Âm Linh Châu bùng nổ.',
  },
};

export type MountAnimState = 'idle' | 'takeoff' | 'fly' | 'fly_up' | 'fly_down' | 'landing';

export interface MountDefinition {
  id: string;
  name: string;
  rarity: CostumeRarity;
  rarityLabel: string;
  rarityColor: string;
  priceGold: number;
  priceGems: number;
  speedBonus: number;
  flySpeed: number;
  maxAltitude: number;
  seatOffsetX: number;
  seatOffsetY: number;
  scaleHeight: number;
  trailColor: number;
  iconPath: string;
  description: string;
}

export const MOUNT_DEFINITIONS: Record<string, MountDefinition> = {
  mount_hac_tien: {
    id: 'mount_hac_tien',
    name: 'Hạc Tiên',
    rarity: 'epic',
    rarityLabel: 'Tiên Thú',
    rarityColor: '#74c0fc',
    priceGold: 0,
    priceGems: 0,
    speedBonus: 95,
    flySpeed: 235,
    maxAltitude: 340,
    seatOffsetX: -4,
    seatOffsetY: -44,
    scaleHeight: 138,
    trailColor: 0x74c0fc,
    iconPath: '/assets/mounts/mount_hac_tien_icon.png',
    description: 'Bạch Hạc tiên gia cánh trắng pha lam, cưỡi mây đạp gió phi hành tự do giữa không trung.',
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
  | 'teleport_van_yeu'
  | 'teleport_boss'
  | 'teleport_thien_tien_dao'
  | 'switch_class_thiet_quyen'
  | 'switch_class_phong_anh'
  | 'switch_class_hoa_linh';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  classId?: MartialClassId;
  gearTier?: 1 | 2 | 3 | 4;
  iconPath?: string;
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
  cam_dia_van_yeu: {
    id: 'cam_dia_van_yeu',
    name: 'Cấm Địa Vạn Yêu',
    width: 2200,
    safeZone: false,
  },
  cam_dia_ma_thu: {
    id: 'cam_dia_ma_thu',
    name: 'Cấm Địa Ma Thú (Boss)',
    width: 1800,
    safeZone: false,
  },
  map_thien_tien_dao: {
    id: 'map_thien_tien_dao',
    name: 'Thần Tiên Đảo',
    width: 5200,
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
  FOREST_PORTAL_TO_BOSS_X: 2330,
  VANYEU_PORTAL_TO_FOREST_X: 95,
  VANYEU_PORTAL_TO_BOSS_X: 2115,
  BOSS_PORTAL_TO_FOREST_X: 198,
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
  // ================= THIẾT QUYỀN (4 CẤP ĐỘ: ÁO / QUẦN / GĂNG) =================
  tq_t1_armor: {
    id: 'tq_t1_armor',
    name: 'Áo Võ Đồ Sơ Cấp',
    slot: 'armor',
    classId: 'thiet_quyen',
    gearTier: 1,
    iconPath: '/assets/gear/tq_t1_armor.png',
    tier: 'basic',
    price: 30,
    bonusAtk: 4,
    bonusHp: 45,
    bonusDef: 4,
    color: '#c96f53',
    tintHex: 0xc96f53,
    description: '[Thiết Quyền – Cấp 1] Áo võ nâu đỏ không tay: +45 HP, +4 Công, +4 Giáp.',
  },
  tq_t1_pants: {
    id: 'tq_t1_pants',
    name: 'Quần Vải Thô',
    slot: 'pants',
    classId: 'thiet_quyen',
    gearTier: 1,
    iconPath: '/assets/gear/tq_t1_pants.png',
    tier: 'basic',
    price: 25,
    bonusAtk: 2,
    bonusHp: 35,
    bonusDef: 3,
    bonusSpeed: 6,
    color: '#a67c52',
    tintHex: 0xa67c52,
    description: '[Thiết Quyền – Cấp 1] Quần võ vải thô buộc dây thừng: +35 HP, +3 Giáp, +6 Tốc.',
  },
  tq_t1_weapon: {
    id: 'tq_t1_weapon',
    name: 'Băng Tay Võ Sĩ',
    slot: 'weapon',
    classId: 'thiet_quyen',
    gearTier: 1,
    iconPath: '/assets/gear/tq_t1_weapon.png',
    tier: 'basic',
    price: 35,
    bonusAtk: 10,
    bonusHp: 15,
    color: '#e9ecef',
    tintHex: 0xe9ecef,
    description: '[Thiết Quyền – Cấp 1] Băng quấn tay & băng trán võ sĩ: +10 Công, +15 HP.',
  },
  tq_t2_armor: {
    id: 'tq_t2_armor',
    name: 'Giáp Da Chiến Sĩ',
    slot: 'armor',
    classId: 'thiet_quyen',
    gearTier: 2,
    iconPath: '/assets/gear/tq_t2_armor.png',
    tier: 'advanced',
    price: 90,
    bonusAtk: 10,
    bonusHp: 110,
    bonusDef: 9,
    color: '#b07242',
    tintHex: 0xb07242,
    description: '[Thiết Quyền – Cấp 2] Giáp da đinh tán bền chắc: +110 HP, +10 Công, +9 Giáp.',
  },
  tq_t2_pants: {
    id: 'tq_t2_pants',
    name: 'Quần Chiến Sĩ Đai Đỏ',
    slot: 'pants',
    classId: 'thiet_quyen',
    gearTier: 2,
    iconPath: '/assets/gear/tq_t2_pants.png',
    tier: 'advanced',
    price: 80,
    bonusAtk: 6,
    bonusHp: 85,
    bonusDef: 7,
    bonusSpeed: 10,
    color: '#e03131',
    tintHex: 0xe03131,
    description: '[Thiết Quyền – Cấp 2] Quần võ đai đỏ bọc gối da: +85 HP, +7 Giáp, +10 Tốc.',
  },
  tq_t2_weapon: {
    id: 'tq_t2_weapon',
    name: 'Găng Da Đinh Tán',
    slot: 'weapon',
    classId: 'thiet_quyen',
    gearTier: 2,
    iconPath: '/assets/gear/tq_t2_weapon.png',
    tier: 'advanced',
    price: 100,
    bonusAtk: 22,
    bonusHp: 30,
    color: '#d98a4e',
    tintHex: 0xd98a4e,
    description: '[Thiết Quyền – Cấp 2] Đôi găng tay da đinh đồng: +22 Công, +30 HP.',
  },
  tq_t3_armor: {
    id: 'tq_t3_armor',
    name: 'Thiết Sư Trọng Giáp',
    slot: 'armor',
    classId: 'thiet_quyen',
    gearTier: 3,
    iconPath: '/assets/gear/tq_t3_armor.png',
    tier: 'epic',
    price: 210,
    bonusAtk: 20,
    bonusHp: 210,
    bonusDef: 16,
    color: '#adb5bd',
    tintHex: 0xadb5bd,
    description: '[Thiết Quyền – Cấp 3] Trọng giáp sắt đầu sư tử: +210 HP, +20 Công, +16 Giáp.',
  },
  tq_t3_pants: {
    id: 'tq_t3_pants',
    name: 'Quần Giáp Thiết Sư',
    slot: 'pants',
    classId: 'thiet_quyen',
    gearTier: 3,
    iconPath: '/assets/gear/tq_t3_pants.png',
    tier: 'epic',
    price: 185,
    bonusAtk: 14,
    bonusHp: 160,
    bonusDef: 12,
    bonusSpeed: 14,
    color: '#868e96',
    tintHex: 0x868e96,
    description: '[Thiết Quyền – Cấp 3] Quần giáp thép đỏ đen: +160 HP, +14 Công, +12 Giáp.',
  },
  tq_t3_weapon: {
    id: 'tq_t3_weapon',
    name: 'Thiết Quyền Đinh Sắt',
    slot: 'weapon',
    classId: 'thiet_quyen',
    gearTier: 3,
    iconPath: '/assets/gear/tq_t3_weapon.png',
    tier: 'epic',
    price: 230,
    bonusAtk: 40,
    bonusHp: 55,
    color: '#ced4da',
    tintHex: 0xced4da,
    description: '[Thiết Quyền – Cấp 3] Đôi quyền giáp thép gai uy lực: +40 Công, +55 HP.',
  },
  tq_t4_armor: {
    id: 'tq_t4_armor',
    name: 'Hoàng Kim Long Sư Giáp',
    slot: 'armor',
    classId: 'thiet_quyen',
    gearTier: 4,
    iconPath: '/assets/gear/tq_t4_armor.png',
    tier: 'legendary',
    price: 420,
    bonusAtk: 38,
    bonusHp: 380,
    bonusDef: 26,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Thiết Quyền – Cấp 4 Thần Thoại] Thần giáp hoàng kim sư tử: +380 HP, +38 Công, +26 Giáp.',
  },
  tq_t4_pants: {
    id: 'tq_t4_pants',
    name: 'Quần Hoàng Kim Long Sư',
    slot: 'pants',
    classId: 'thiet_quyen',
    gearTier: 4,
    iconPath: '/assets/gear/tq_t4_pants.png',
    tier: 'legendary',
    price: 360,
    bonusAtk: 24,
    bonusHp: 260,
    bonusDef: 18,
    bonusSpeed: 20,
    color: '#fcc419',
    tintHex: 0xfcc419,
    description: '[Thiết Quyền – Cấp 4 Thần Thoại] Quần giáp vàng đỏ vảy rồng: +260 HP, +24 Công, +20 Tốc.',
  },
  tq_t4_weapon: {
    id: 'tq_t4_weapon',
    name: 'Hỏa Kim Sư Quyền',
    slot: 'weapon',
    classId: 'thiet_quyen',
    gearTier: 4,
    iconPath: '/assets/gear/tq_t4_weapon.png',
    tier: 'legendary',
    price: 460,
    bonusAtk: 70,
    bonusHp: 90,
    color: '#ffe066',
    tintHex: 0xffe066,
    description: '[Thiết Quyền – Cấp 4 Thần Thoại] Quyền giáp đầu sư tử rực lửa + Kim Quan: +70 Công, +90 HP.',
  },

  // ================= PHONG ẢNH (4 CẤP ĐỘ: ÁO / QUẦN / VŨ KHÍ) =================
  pa_t1_armor: {
    id: 'pa_t1_armor',
    name: 'Áo Lãng Ảnh',
    slot: 'armor',
    classId: 'phong_anh',
    gearTier: 1,
    iconPath: '/assets/gear/pa_t1_armor.png',
    tier: 'basic',
    price: 30,
    bonusAtk: 5,
    bonusHp: 38,
    bonusDef: 3,
    bonusSpeed: 8,
    color: '#38a3a5',
    tintHex: 0x38a3a5,
    description: '[Phong Ảnh – Cấp 1] Áo không tay lam đậm kèm khăn choàng: +38 HP, +5 Công, +8 Tốc.',
  },
  pa_t1_pants: {
    id: 'pa_t1_pants',
    name: 'Quần Lãng Ảnh',
    slot: 'pants',
    classId: 'phong_anh',
    gearTier: 1,
    iconPath: '/assets/gear/pa_t1_pants.png',
    tier: 'basic',
    price: 25,
    bonusAtk: 3,
    bonusHp: 30,
    bonusDef: 2,
    bonusSpeed: 10,
    color: '#2d6a4f',
    tintHex: 0x2d6a4f,
    description: '[Phong Ảnh – Cấp 1] Quần vải gọn nhẹ dễ ẩn thân: +30 HP, +3 Công, +10 Tốc.',
  },
  pa_t1_weapon: {
    id: 'pa_t1_weapon',
    name: 'Đoản Đao Lãng Khách',
    slot: 'weapon',
    classId: 'phong_anh',
    gearTier: 1,
    iconPath: '/assets/gear/pa_t1_weapon.png',
    tier: 'basic',
    price: 35,
    bonusAtk: 12,
    bonusHp: 10,
    bonusSpeed: 6,
    color: '#74c0fc',
    tintHex: 0x74c0fc,
    description: '[Phong Ảnh – Cấp 1] Đoản đao thép sắc bén & băng tay: +12 Công, +6 Tốc.',
  },
  pa_t2_armor: {
    id: 'pa_t2_armor',
    name: 'Hắc Y Nhẫn Giả',
    slot: 'armor',
    classId: 'phong_anh',
    gearTier: 2,
    iconPath: '/assets/gear/pa_t2_armor.png',
    tier: 'advanced',
    price: 90,
    bonusAtk: 12,
    bonusHp: 95,
    bonusDef: 7,
    bonusSpeed: 14,
    color: '#495057',
    tintHex: 0x495057,
    description: '[Phong Ảnh – Cấp 2] Dạ hành y đen nhánh có đai chéo: +95 HP, +12 Công, +14 Tốc.',
  },
  pa_t2_pants: {
    id: 'pa_t2_pants',
    name: 'Quần Dạ Hành',
    slot: 'pants',
    classId: 'phong_anh',
    gearTier: 2,
    iconPath: '/assets/gear/pa_t2_pants.png',
    tier: 'advanced',
    price: 80,
    bonusAtk: 8,
    bonusHp: 75,
    bonusDef: 6,
    bonusSpeed: 16,
    color: '#343a40',
    tintHex: 0x343a40,
    description: '[Phong Ảnh – Cấp 2] Quần nhẫn giả bó ống tăng khinh công: +75 HP, +8 Công, +16 Tốc.',
  },
  pa_t2_weapon: {
    id: 'pa_t2_weapon',
    name: 'Khăn Che Mặt & Băng Trán',
    slot: 'weapon',
    classId: 'phong_anh',
    gearTier: 2,
    iconPath: '/assets/gear/pa_t2_weapon.png',
    tier: 'advanced',
    price: 100,
    bonusAtk: 24,
    bonusHp: 25,
    bonusSpeed: 10,
    color: '#868e96',
    tintHex: 0x868e96,
    description: '[Phong Ảnh – Cấp 2] Trang bị ẩn thân sát thủ: +24 Công, +10 Tốc.',
  },
  pa_t3_armor: {
    id: 'pa_t3_armor',
    name: 'Khinh Giáp Thanh Ảnh',
    slot: 'armor',
    classId: 'phong_anh',
    gearTier: 3,
    iconPath: '/assets/gear/pa_t3_armor.png',
    tier: 'epic',
    price: 210,
    bonusAtk: 24,
    bonusHp: 185,
    bonusDef: 13,
    bonusSpeed: 20,
    color: '#20c997',
    tintHex: 0x20c997,
    description: '[Phong Ảnh – Cấp 3] Khinh giáp vai bạc xanh ngọc: +185 HP, +24 Công, +20 Tốc.',
  },
  pa_t3_pants: {
    id: 'pa_t3_pants',
    name: 'Quần Giáp Thanh Ảnh',
    slot: 'pants',
    classId: 'phong_anh',
    gearTier: 3,
    iconPath: '/assets/gear/pa_t3_pants.png',
    tier: 'epic',
    price: 185,
    bonusAtk: 16,
    bonusHp: 140,
    bonusDef: 10,
    bonusSpeed: 22,
    color: '#38d9a9',
    tintHex: 0x38d9a9,
    description: '[Phong Ảnh – Cấp 3] Quần giáp bọc thép nhẹ: +140 HP, +16 Công, +22 Tốc.',
  },
  pa_t3_weapon: {
    id: 'pa_t3_weapon',
    name: 'Thiết Trảo Thanh Phong',
    slot: 'weapon',
    classId: 'phong_anh',
    gearTier: 3,
    iconPath: '/assets/gear/pa_t3_weapon.png',
    tier: 'epic',
    price: 230,
    bonusAtk: 44,
    bonusHp: 45,
    bonusSpeed: 14,
    color: '#63e6be',
    tintHex: 0x63e6be,
    description: '[Phong Ảnh – Cấp 3] Móng vuốt thép 3 lưỡi & mặt nạ lam: +44 Công, +14 Tốc.',
  },
  pa_t4_armor: {
    id: 'pa_t4_armor',
    name: 'Thần Giáp U Linh',
    slot: 'armor',
    classId: 'phong_anh',
    gearTier: 4,
    iconPath: '/assets/gear/pa_t4_armor.png',
    tier: 'legendary',
    price: 420,
    bonusAtk: 44,
    bonusHp: 330,
    bonusDef: 22,
    bonusSpeed: 28,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: '[Phong Ảnh – Cấp 4 Thần Thoại] Thần giáp cánh gió U Linh phát sáng: +330 HP, +44 Công, +28 Tốc.',
  },
  pa_t4_pants: {
    id: 'pa_t4_pants',
    name: 'Quần Thần Giáp U Linh',
    slot: 'pants',
    classId: 'phong_anh',
    gearTier: 4,
    iconPath: '/assets/gear/pa_t4_pants.png',
    tier: 'legendary',
    price: 360,
    bonusAtk: 28,
    bonusHp: 220,
    bonusDef: 16,
    bonusSpeed: 30,
    color: '#66f0ff',
    tintHex: 0x66f0ff,
    description: '[Phong Ảnh – Cấp 4 Thần Thoại] Quần giáp ngọc linh quang: +220 HP, +28 Công, +30 Tốc.',
  },
  pa_t4_weapon: {
    id: 'pa_t4_weapon',
    name: 'Song Đao & Mặt Nạ U Linh',
    slot: 'weapon',
    classId: 'phong_anh',
    gearTier: 4,
    iconPath: '/assets/gear/pa_t4_weapon.png',
    tier: 'legendary',
    price: 460,
    bonusAtk: 76,
    bonusHp: 75,
    bonusSpeed: 20,
    color: '#74c0fc',
    tintHex: 0x74c0fc,
    description: '[Phong Ảnh – Cấp 4 Thần Thoại] Mặt nạ ma ảnh & song đao linh khí: +76 Công, +20 Tốc.',
  },

  // ================= HỎA LINH (4 CẤP ĐỘ: ÁO / QUẦN / PHÁP BẢO) =================
  hl_t1_armor: {
    id: 'hl_t1_armor',
    name: 'Áo Hỏa Đồ',
    slot: 'armor',
    classId: 'hoa_linh',
    gearTier: 1,
    iconPath: '/assets/gear/hl_t1_armor.png',
    tier: 'basic',
    price: 30,
    bonusAtk: 6,
    bonusHp: 36,
    bonusDef: 3,
    color: '#fd7e14',
    tintHex: 0xfd7e14,
    description: '[Hỏa Linh – Cấp 1] Áo cam không tay tu luyện hỏa công: +36 HP, +6 Công, +3 Giáp.',
  },
  hl_t1_pants: {
    id: 'hl_t1_pants',
    name: 'Quần Vải Hỏa Đồ',
    slot: 'pants',
    classId: 'hoa_linh',
    gearTier: 1,
    iconPath: '/assets/gear/hl_t1_pants.png',
    tier: 'basic',
    price: 25,
    bonusAtk: 4,
    bonusHp: 28,
    bonusDef: 2,
    bonusSpeed: 6,
    color: '#a67c52',
    tintHex: 0xa67c52,
    description: '[Hỏa Linh – Cấp 1] Quần vải nâu buộc dây thừng: +28 HP, +4 Công, +6 Tốc.',
  },
  hl_t1_weapon: {
    id: 'hl_t1_weapon',
    name: 'Tràng Hạt Mộc Hỏa',
    slot: 'weapon',
    classId: 'hoa_linh',
    gearTier: 1,
    iconPath: '/assets/gear/hl_t1_weapon.png',
    tier: 'basic',
    price: 35,
    bonusAtk: 14,
    bonusHp: 12,
    color: '#b07242',
    tintHex: 0xb07242,
    description: '[Hỏa Linh – Cấp 1] Chuỗi tràng hạt tụ hỏa linh khí: +14 Công, +12 HP.',
  },
  hl_t2_armor: {
    id: 'hl_t2_armor',
    name: 'Áo Xích Hỏa',
    slot: 'armor',
    classId: 'hoa_linh',
    gearTier: 2,
    iconPath: '/assets/gear/hl_t2_armor.png',
    tier: 'advanced',
    price: 90,
    bonusAtk: 15,
    bonusHp: 90,
    bonusDef: 7,
    color: '#e03131',
    tintHex: 0xe03131,
    description: '[Hỏa Linh – Cấp 2] Áo đỏ thêu hoa văn lửa: +90 HP, +15 Công, +7 Giáp.',
  },
  hl_t2_pants: {
    id: 'hl_t2_pants',
    name: 'Quần Diễm Văn',
    slot: 'pants',
    classId: 'hoa_linh',
    gearTier: 2,
    iconPath: '/assets/gear/hl_t2_pants.png',
    tier: 'advanced',
    price: 80,
    bonusAtk: 10,
    bonusHp: 70,
    bonusDef: 6,
    bonusSpeed: 10,
    color: '#f03e3e',
    tintHex: 0xf03e3e,
    description: '[Hỏa Linh – Cấp 2] Quần đen viền ngọn lửa đỏ rực: +70 HP, +10 Công, +10 Tốc.',
  },
  hl_t2_weapon: {
    id: 'hl_t2_weapon',
    name: 'Huyết Châu & Băng Tay Lửa',
    slot: 'weapon',
    classId: 'hoa_linh',
    gearTier: 2,
    iconPath: '/assets/gear/hl_t2_weapon.png',
    tier: 'advanced',
    price: 100,
    bonusAtk: 28,
    bonusHp: 22,
    color: '#ff6b6b',
    tintHex: 0xff6b6b,
    description: '[Hỏa Linh – Cấp 2] Tràng hạt huyết châu bộc phát hỏa diễm: +28 Công, +22 HP.',
  },
  hl_t3_armor: {
    id: 'hl_t3_armor',
    name: 'Trường Bào Hỏa Long',
    slot: 'armor',
    classId: 'hoa_linh',
    gearTier: 3,
    iconPath: '/assets/gear/hl_t3_armor.png',
    tier: 'epic',
    price: 210,
    bonusAtk: 28,
    bonusHp: 175,
    bonusDef: 13,
    color: '#ff922b',
    tintHex: 0xff922b,
    description: '[Hỏa Linh – Cấp 3] Trường bào đỏ vàng chạm đầu rồng vai: +175 HP, +28 Công, +13 Giáp.',
  },
  hl_t3_pants: {
    id: 'hl_t3_pants',
    name: 'Quần Hỏa Phượng',
    slot: 'pants',
    classId: 'hoa_linh',
    gearTier: 3,
    iconPath: '/assets/gear/hl_t3_pants.png',
    tier: 'epic',
    price: 185,
    bonusAtk: 18,
    bonusHp: 135,
    bonusDef: 10,
    bonusSpeed: 14,
    color: '#f76707',
    tintHex: 0xf76707,
    description: '[Hỏa Linh – Cấp 3] Chiến váy hỏa phượng viền vàng kim: +135 HP, +18 Công, +14 Tốc.',
  },
  hl_t3_weapon: {
    id: 'hl_t3_weapon',
    name: 'Ngọc Châu & Kim Quan Hỏa',
    slot: 'weapon',
    classId: 'hoa_linh',
    gearTier: 3,
    iconPath: '/assets/gear/hl_t3_weapon.png',
    tier: 'epic',
    price: 230,
    bonusAtk: 50,
    bonusHp: 45,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Hỏa Linh – Cấp 3] Chuỗi phỉ thúy ngọc & vương miện lửa: +50 Công, +45 HP.',
  },
  hl_t4_armor: {
    id: 'hl_t4_armor',
    name: 'Chiến Giáp Viêm Đế',
    slot: 'armor',
    classId: 'hoa_linh',
    gearTier: 4,
    iconPath: '/assets/gear/hl_t4_armor.png',
    tier: 'legendary',
    price: 420,
    bonusAtk: 50,
    bonusHp: 320,
    bonusDef: 22,
    color: '#ff4d1f',
    tintHex: 0xff4d1f,
    description: '[Hỏa Linh – Cấp 4 Thần Thoại] Thần giáp Viêm Đế song long rực cháy: +320 HP, +50 Công, +22 Giáp.',
  },
  hl_t4_pants: {
    id: 'hl_t4_pants',
    name: 'Quần Giáp Viêm Đế',
    slot: 'pants',
    classId: 'hoa_linh',
    gearTier: 4,
    iconPath: '/assets/gear/hl_t4_pants.png',
    tier: 'legendary',
    price: 360,
    bonusAtk: 32,
    bonusHp: 215,
    bonusDef: 16,
    bonusSpeed: 18,
    color: '#ff6b2b',
    tintHex: 0xff6b2b,
    description: '[Hỏa Linh – Cấp 4 Thần Thoại] Quần giáp vảy rồng lửa hoàng kim: +215 HP, +32 Công, +18 Tốc.',
  },
  hl_t4_weapon: {
    id: 'hl_t4_weapon',
    name: 'Hỏa Luân Thần Hồn',
    slot: 'weapon',
    classId: 'hoa_linh',
    gearTier: 4,
    iconPath: '/assets/gear/hl_t4_weapon.png',
    tier: 'legendary',
    price: 460,
    bonusAtk: 84,
    bonusHp: 75,
    color: '#ffe066',
    tintHex: 0xffe066,
    description: '[Hỏa Linh – Cấp 4 Thần Thoại] Vòng Hỏa Luân Thần Hồn sau lưng: +84 Công, +75 HP.',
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
  {
    id: 'q_ttd_may',
    title: '[Thần Tiên Đảo] Mây Nghịch Ngợm',
    description: 'Bay lên trời từ Làng Linh Thú → hạ 4 Tinh Linh Mây ở Đồng Cỏ Bồng Bềnh.',
    targetMonster: 'tinh_linh_may',
    targetCount: 4,
    rewardGold: 120,
    rewardExp: 180,
  },
  {
    id: 'q_ttd_ho_ly',
    title: '[Thần Tiên Đảo] Cáo Tinh Quái',
    description: 'Tiêu diệt 4 Hồ Ly Tiểu ở Đồng Cỏ Bồng Bềnh.',
    targetMonster: 'ho_ly_tieu',
    targetCount: 4,
    rewardGold: 150,
    rewardExp: 220,
  },
  {
    id: 'q_ttd_gau_truc',
    title: '[Thần Tiên Đảo] Đạo Tặc Cầu Tre',
    description: 'Hạ gục 4 Gấu Trúc Đạo Tặc tại Cầu Hoa Anh Đào.',
    targetMonster: 'gau_truc_dao_tac',
    targetCount: 4,
    rewardGold: 220,
    rewardExp: 320,
  },
  {
    id: 'q_ttd_tho_ngoc',
    title: '[Thần Tiên Đảo] Ánh Trăng Trên Đảo',
    description: 'Đánh bại 4 Thỏ Ngọc tại Cầu Hoa Anh Đào để thu Ngọc Trăng.',
    targetMonster: 'tho_ngoc',
    targetCount: 4,
    rewardGold: 250,
    rewardExp: 360,
  },
  {
    id: 'q_ttd_tien_nu',
    title: '[Thần Tiên Đảo] Hoa Đào Thức Tỉnh',
    description: 'Hạ 2 Tiên Nữ Hoa Đào (Tinh Anh) tại Đình Nguyệt Quế.',
    targetMonster: 'tien_nu_hoa_dao',
    targetCount: 2,
    rewardGold: 400,
    rewardExp: 580,
  },
  {
    id: 'q_ttd_cuu_vi',
    title: '[Thần Tiên Đảo] Phong Ấn Cửu Vĩ',
    description: 'Tiến vào Điện Cửu Vĩ và đánh bại Boss Cửu Vĩ Hồ Tiên!',
    targetMonster: 'cuu_vi_ho_tien',
    targetCount: 1,
    rewardGold: 1500,
    rewardExp: 2600,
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
  GROUND_Y: 498, // exact 0.83 * 600 for Map 3 stone floor alignment!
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
  dai_ma_vuong: {
    id: 'dai_ma_vuong',
    name: 'Đại Ma Vương',
    maxHp: 25000,
    damage: 42,
    exp: 2500,
    gold: 1200,
    speed: 78,
    aggroRange: 760,
    attackRange: 158,
    attackCooldownMs: 1750,
    width: 185,
    height: 280,
  },
  lang_ma_u_anh: {
    id: 'lang_ma_u_anh',
    name: 'Lang Ma U Ảnh',
    maxHp: 480,
    damage: 24,
    exp: 95,
    gold: 26,
    speed: 138,
    aggroRange: 380,
    attackRange: 84,
    attackCooldownMs: 1200,
    width: 108,
    height: 82,
  },
  cu_ma_nham_giap: {
    id: 'cu_ma_nham_giap',
    name: 'Cự Ma Nham Giáp',
    maxHp: 950,
    damage: 34,
    exp: 165,
    gold: 45,
    speed: 68,
    aggroRange: 360,
    attackRange: 108,
    attackCooldownMs: 1700,
    width: 122,
    height: 172,
  },
  huyet_anh_yeu: {
    id: 'huyet_anh_yeu',
    name: 'Huyết Ảnh Yêu',
    maxHp: 380,
    damage: 22,
    exp: 85,
    gold: 24,
    speed: 126,
    aggroRange: 430,
    attackRange: 96,
    attackCooldownMs: 1300,
    width: 84,
    height: 68,
  },
  ma_ton_van_cot: {
    id: 'ma_ton_van_cot',
    name: 'Ma Tôn Vạn Cốt',
    maxHp: 18000,
    damage: 46,
    exp: 2200,
    gold: 1000,
    speed: 84,
    aggroRange: 680,
    attackRange: 158,
    attackCooldownMs: 1650,
    width: 175,
    height: 295,
  },
  // === THẦN TIÊN ĐẢO (5 Quái AI riêng + Boss 3 Phase) ===
  tinh_linh_may: {
    id: 'tinh_linh_may',
    name: 'Tinh Linh Mây',
    maxHp: 180,
    damage: 14,
    exp: 42,
    gold: 14,
    speed: 88,
    aggroRange: 380,
    attackRange: 280,
    attackCooldownMs: 2200,
    width: 68,
    height: 58,
  },
  ho_ly_tieu: {
    id: 'ho_ly_tieu',
    name: 'Hồ Ly Tiểu',
    maxHp: 240,
    damage: 18,
    exp: 52,
    gold: 18,
    speed: 148,
    aggroRange: 340,
    attackRange: 76,
    attackCooldownMs: 1150,
    width: 74,
    height: 62,
  },
  gau_truc_dao_tac: {
    id: 'gau_truc_dao_tac',
    name: 'Gấu Trúc Đạo Tặc',
    maxHp: 540,
    damage: 26,
    exp: 98,
    gold: 30,
    speed: 78,
    aggroRange: 330,
    attackRange: 96,
    attackCooldownMs: 1650,
    width: 92,
    height: 112,
  },
  tho_ngoc: {
    id: 'tho_ngoc',
    name: 'Thỏ Ngọc',
    maxHp: 320,
    damage: 22,
    exp: 78,
    gold: 26,
    speed: 132,
    aggroRange: 390,
    attackRange: 270,
    attackCooldownMs: 1900,
    width: 66,
    height: 76,
  },
  tien_nu_hoa_dao: {
    id: 'tien_nu_hoa_dao',
    name: 'Tiên Nữ Hoa Đào (Tinh Anh)',
    maxHp: 1250,
    damage: 32,
    exp: 220,
    gold: 68,
    speed: 96,
    aggroRange: 440,
    attackRange: 330,
    attackCooldownMs: 2400,
    width: 96,
    height: 124,
  },
  cuu_vi_ho_tien: {
    id: 'cuu_vi_ho_tien',
    name: 'Cửu Vĩ Hồ Tiên',
    maxHp: 22000,
    damage: 44,
    exp: 2600,
    gold: 1400,
    speed: 108,
    aggroRange: 640,
    attackRange: 155,
    attackCooldownMs: 1600,
    width: 195,
    height: 265,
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
  equippedMount: string | null;
  unlockedMounts: string[];
  isMounted: boolean;
  mountState: MountAnimState;
  inventory: string[];
  chest: string[];
  quests: Record<string, PlayerQuestProgress>;
  alive: boolean;
  anim: 'idle' | 'run' | 'jump' | 'fly' | 'punch' | 'blast' | 'charge' | 'dash' | 'dead';
}

export interface MonsterState {
  id: string;
  mapId: MapId;
  type: MonsterTypeId;
  name: string;
  x: number;
  y: number;
  spawnX: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  alive: boolean;
  state: 'idle' | 'walk' | 'chase' | 'attack' | 'blast' | 'skill' | 'spin' | 'ma_vuc' | 'heal' | 'blossom_burst' | 'tail_sweep' | 'fox_clone' | 'hit' | 'dead';
  bossPhase?: 1 | 2 | 3;
  skillTargetX?: number;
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
  isBossProjectile?: boolean;
  projStyle?: 'boss_crimson' | 'van_yeu_purple' | 'huyet_slash' | 'nham_wave' | 'lang_claw' | 'wind_orb' | 'moon_orb' | 'petal_fan' | 'fox_fire';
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
  savedMount?: string | null;
  savedUnlockedMounts?: string[];
  savedSkillLevels?: PlayerSkillLevels;
}

export interface MovePayload {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  anim: 'idle' | 'run' | 'jump' | 'fly';
  isMounted?: boolean;
  mountState?: MountAnimState;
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
