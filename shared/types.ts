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
  | 'cuu_vi_ho_tien'
  | 'dt_linh_giap'
  | 'dt_cung_thu'
  | 'dt_boss_thiet_khoi'
  | 'dt_kiem_si'
  | 'dt_phap_su'
  | 'dt_boss_thanh_phong'
  | 'dt_thich_khach'
  | 'dt_boss_anh_sat'
  | 'dt_phan_than'
  | 'dt_ve_binh'
  | 'dt_boss_chien_than'
  | 'hac_sat_ma_ton';

export type SkillType = 'punch' | 'blast' | 'tactical' | 'ultimate' | 'finisher';

export type StatUpgradeType = 'hp' | 'punch' | 'blast' | 'speed';

export type MapId =
  | 'lang_linh_thu'
  | 'vo_anh_ma_coc'
  | 'rung_linh_thu'
  | 'cam_dia_van_yeu'
  | 'cam_dia_ma_thu'
  | 'map_thien_tien_dao'
  | 'dt_map1'
  | 'dt_map2'
  | 'dt_map3'
  | 'dt_map4';

export type DiscipleMode = 'follow' | 'attack' | 'protect' | 'rest';
export type DiscipleAnimState = 'idle' | 'run' | 'jump' | 'punch' | 'blast' | 'protect';

export interface DiscipleState {
  classId: MartialClassId;
  name: string;
  level: number;
  exp: number;
  maxExp: number;
  mode: DiscipleMode;
  x: number;
  y: number;
  facing: 1 | -1;
  anim: DiscipleAnimState;
  hp: number;
  maxHp: number;
  atk: number;
}

export function getDiscipleExpRequired(level: number): number {
  return Math.round(120 + level * level * 35);
}

export function getDiscipleRankTitle(level: number): string {
  if (level >= 60) return 'Tuyệt Thế Kiếm Đồng';
  if (level >= 35) return 'Đại Sư Đệ';
  if (level >= 15) return 'Chân Truyền Đệ Tử';
  return 'Võ Đồng Sơ Nhập';
}

export type EquipSlot = 'weapon' | 'armor' | 'pants' | 'head';

export type EnhanceMaterialId = 'stone_basic' | 'stone_epic' | 'stone_mythic' | 'charm_protect';

export interface EnhanceMaterialDef {
  id: EnhanceMaterialId;
  name: string;
  iconPath: string;
  color: string;
  shopPrice?: number;
  description: string;
}

export const ENHANCE_MATERIALS: Record<EnhanceMaterialId, EnhanceMaterialDef> = {
  stone_basic: {
    id: 'stone_basic',
    name: 'Đá Cường Hóa Sơ Cấp',
    iconPath: '/assets/enhance/stone_basic.png',
    color: '#66f0ff',
    shopPrice: 300,
    description: 'Dùng cường hóa trang bị từ +0 lên +4 (rơi từ mọi quái hoặc mua tại Thợ Rèn).',
  },
  stone_epic: {
    id: 'stone_epic',
    name: 'Huyền Thiết Linh Thạch',
    iconPath: '/assets/enhance/stone_epic.png',
    color: '#cc5de8',
    shopPrice: 900,
    description: 'Dùng cường hóa trang bị từ +4 lên +7 (rơi từ quái Map 2–4 & Doanh Trại).',
  },
  stone_mythic: {
    id: 'stone_mythic',
    name: 'Thần Long Nguyên Thạch',
    iconPath: '/assets/enhance/stone_mythic.png',
    color: '#ffd43b',
    description: 'Đá Thần Khí dùng cường hóa từ +7 lên +10 MAX (rơi từ Boss & Doanh Trại).',
  },
  charm_protect: {
    id: 'charm_protect',
    name: 'Bùa Bảo Hộ Cường Hóa',
    iconPath: '/assets/enhance/charm_protect.png',
    color: '#ff6b6b',
    shopPrice: 1800,
    description: 'Dùng kèm khi đập +7 → +10 để bảo vệ trang bị KHÔNG bị tụt cấp nếu thất bại.',
  },
};

export interface EnhanceLevelConfig {
  targetLevel: number;
  materialId: EnhanceMaterialId;
  materialQty: number;
  goldCost: number;
  successRate: number; // 0..1
  statBonusMult: number; // e.g., 0.10 = +10%, 2.00 = +200%
  canDemote: boolean;
}

export const ENHANCE_LEVEL_CONFIGS: Record<number, EnhanceLevelConfig> = {
  1: { targetLevel: 1, materialId: 'stone_basic', materialQty: 1, goldCost: 150, successRate: 1.0, statBonusMult: 0.1, canDemote: false },
  2: { targetLevel: 2, materialId: 'stone_basic', materialQty: 1, goldCost: 250, successRate: 1.0, statBonusMult: 0.2, canDemote: false },
  3: { targetLevel: 3, materialId: 'stone_basic', materialQty: 1, goldCost: 350, successRate: 1.0, statBonusMult: 0.3, canDemote: false },
  4: { targetLevel: 4, materialId: 'stone_basic', materialQty: 2, goldCost: 600, successRate: 0.8, statBonusMult: 0.45, canDemote: false },
  5: { targetLevel: 5, materialId: 'stone_epic', materialQty: 1, goldCost: 900, successRate: 0.7, statBonusMult: 0.6, canDemote: false },
  6: { targetLevel: 6, materialId: 'stone_epic', materialQty: 2, goldCost: 1200, successRate: 0.6, statBonusMult: 0.75, canDemote: false },
  7: { targetLevel: 7, materialId: 'stone_epic', materialQty: 2, goldCost: 2000, successRate: 0.45, statBonusMult: 0.95, canDemote: true },
  8: { targetLevel: 8, materialId: 'stone_mythic', materialQty: 2, goldCost: 3500, successRate: 0.32, statBonusMult: 1.2, canDemote: true },
  9: { targetLevel: 9, materialId: 'stone_mythic', materialQty: 3, goldCost: 6000, successRate: 0.2, statBonusMult: 1.55, canDemote: true },
  10: { targetLevel: 10, materialId: 'stone_mythic', materialQty: 4, goldCost: 10000, successRate: 0.12, statBonusMult: 2.0, canDemote: true },
};

export function getEnhanceBonusMultiplier(level: number): number {
  if (!level || level <= 0) return 1.0;
  const clamped = Math.min(10, Math.max(1, Math.floor(level)));
  return 1 + (ENHANCE_LEVEL_CONFIGS[clamped]?.statBonusMult || 0);
}

export function getEnhanceFramePath(level: number): string | null {
  if (!level || level <= 0) return null;
  if (level >= 10) return '/assets/enhance/frame_t10.png';
  if (level === 9) return '/assets/enhance/frame_t9.png';
  if (level === 8) return '/assets/enhance/frame_t8.png';
  if (level === 7) return '/assets/enhance/frame_t7.png';
  if (level >= 4) return '/assets/enhance/frame_t2.png';
  return '/assets/enhance/frame_t1.png';
}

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
  | 'teleport_vo_anh'
  | 'grant_disciple'
  | 'switch_class_thiet_quyen'
  | 'switch_class_phong_anh'
  | 'switch_class_hoa_linh';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  classId?: MartialClassId;
  gearTier?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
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
  order: number;
  chapter: 1 | 2 | 3 | 4;
  mapId: MapId;
  requiredQuestId?: string;
  unlocksMapId?: MapId;
  title: string;
  description: string;
  introDialogue: string;
  completeDialogue: string;
  targetMonster: MonsterTypeId;
  targetCount: number;
  rewardGold: number;
  rewardExp: number;
}

export interface StoryChapterDefinition {
  chapter: 1 | 2 | 3 | 4;
  mapId: MapId;
  title: string;
  subtitle: string;
  bossName: string;
  questIds: string[];
  requiredQuestId?: string;
  summary: string;
  elderAdvice: string;
}

export const STORY_PROLOGUE = {
  title: 'THIÊN MA PHÁ ẤN',
  subtitle: 'Sử Ký Võ Hiệp Online — Hành Trình Vượt Tứ Giới',
  paragraphs: [
    'Ngàn năm trước, Đại Ma Vương dẫn theo vạn yêu xâm chiếm trung nguyên. Tam đại tổ sư của Thiết Quyền, Phong Ảnh và Hỏa Linh đã hợp lực dùng Tứ Đại Linh Bảo (Đào Tiên Ngàn Năm, Long Huyết Đan, Ngọc Bội Tụ Linh, Hồ Hỏa Linh Châu) phong ấn hắn sâu trong Cấm Địa Ma Thú.',
    'Gần đây, phong ấn ngàn năm bỗng rạn nứt. Ma khí rò rỉ ra ngoài khiến linh thú quanh Làng Linh Thú hóa điên, còn mảnh vỡ Tứ Đại Linh Bảo rơi rải rác trên người yêu quái khắp tứ giới.',
    'Ngươi là đệ tử trẻ vừa xuất sơn trở về Làng Linh Thú. Hãy gặp Trưởng Làng, rèn thần binh ở Thợ Rèn, lĩnh ngộ Bí Kíp Lv.5 tại Đại Sư Võ Quán và cưỡi Hạc Tiên vượt tứ giới để tái phong ấn Đại Ma Vương!',
  ],
} as const;

export const STORY_CHAPTERS: StoryChapterDefinition[] = [
  {
    chapter: 1,
    mapId: 'rung_linh_thu',
    title: 'Chương 1: Điềm Báo Ngoại Ô',
    subtitle: 'Rừng Linh Thú • Nhiệm vụ 1 – 3',
    bossName: 'Đầu Đàn Ma Thú',
    questIds: ['q1_slime', 'q2_soi', 'q3_mathu'],
    summary:
      'Slime, Sói Rừng và Ma Thú vốn hiền hòa nay bỗng phát cuồng vì luồng ma khí rò rỉ từ lòng đất. Khi đánh bại bầy Ma Thú, một mảnh phù văn cổ bay vút lên tầng mây — chỉ dẫn về hòn đảo trên trời: Thần Tiên Đảo.',
    elderAdvice:
      '“Con mới xuất sơn, hãy bắt đầu từ Rừng Linh Thú bên phải làng. Đừng quên mua trang bị ở Thợ Rèn và luyện chiêu tại Đại Sư Võ Quán!”',
  },
  {
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    title: 'Chương 2: Tiên Giới Nhiễu Loạn',
    subtitle: 'Thần Tiên Đảo • Nhiệm vụ 4 – 9',
    bossName: 'Cửu Vĩ Hồ Tiên',
    questIds: ['q4_tinh_linh', 'q5_ho_ly', 'q6_gau_truc', 'q7_tho_ngoc', 'q8_tien_nu', 'q9_cuu_vi'],
    requiredQuestId: 'q3_mathu',
    summary:
      'Cưỡi Hạc Tiên bay thẳng lên bầu trời Làng Linh Thú để tới Thần Tiên Đảo! Ma khí đã lan lên tầng mây, khiến các tiên thú và cả Cửu Vĩ Hồ Tiên rơi vào ảo ảnh. Hãy đánh thức Cửu Vĩ khỏi ma tâm để nhận dấu ấn mở đường xuống Cấm Địa Vạn Yêu.',
    elderAdvice:
      '“Bấm [M] triệu hồi Hạc Tiên rồi giữ Space/W bay vút lên bầu trời ngay tại Làng Linh Thú để lên Thần Tiên Đảo! Cửu Vĩ Hồ Tiên vốn là tiên thú hộ mạch, hãy giúp nàng tỉnh lại!”',
  },
  {
    chapter: 3,
    mapId: 'cam_dia_van_yeu',
    title: 'Chương 3: Cánh Cổng U Minh',
    subtitle: 'Cấm Địa Vạn Yêu • Nhiệm vụ 10 – 13',
    bossName: 'Ma Tôn Vạn Cốt',
    questIds: ['q10_lang_ma', 'q11_cu_ma', 'q12_huyet_anh', 'q13_ma_ton'],
    requiredQuestId: 'q9_cuu_vi',
    summary:
      'Dưới ánh trăng tím u ám, đội quân tiên phong của ma giới đã thức tỉnh: Lang Ma U Ảnh, Cự Ma Nham Giáp và Huyết Ảnh Yêu. Trấn giữ cửa ải cuối là đại tướng Ma Tôn Vạn Cốt — vượt qua hắn mới phá được kết giới vào sào huyệt Ma Vương.',
    elderAdvice:
      '“Cấm Địa Vạn Yêu vô cùng hiểm ác! Hãy nâng chiêu lên Đột Phá Lv.5, tích lũy Đào Tiên & Long Huyết Đan trong Túi Đồ [B] trước khi đối đầu Ma Tôn Vạn Cốt!”',
  },
  {
    chapter: 4,
    mapId: 'cam_dia_ma_thu',
    title: 'Chương 4: Quyết Chiến Đại Ma Vương',
    subtitle: 'Cấm Địa Ma Thú • Nhiệm vụ 14 (Trận Chiến Cuối)',
    bossName: 'ĐẠI MA VƯƠNG',
    questIds: ['q14_dai_ma_vuong'],
    requiredQuestId: 'q13_ma_ton',
    summary:
      'Sâu trong hang cổ giữa hai cánh cổng xanh – đỏ, Đại Ma Vương đã bẻ gãy một nửa xiềng xích ngàn năm. Hãy triệu tập đồng đạo hoặc dùng toàn bộ công lực Tứ Đại Linh Bảo để trảm Ma Vương, khôi phục thái bình cho võ lâm!',
    elderAdvice:
      '“Đây là trận chiến quyết định vận mệnh trung nguyên! Hãy dùng Ngọc Bội Tụ Linh nhân đôi công lực và cùng các cao thủ khác hội đồng Đại Ma Vương!”',
  },
];

export interface EventItemDefinition {
  id: string;
  name: string;
  rarityLabel: string;
  rarityColor: string;
  iconPath: string;
  description: string;
  bonusHpPerm?: number;
  bonusAtkPerm?: number;
  buffDurationMs?: number;
  dropChance: number;
  minMapTier: 1 | 2 | 3 | 4;
}

export const EVENT_ITEM_DEFINITIONS: Record<string, EventItemDefinition> = {
  evt_dao_tien: {
    id: 'evt_dao_tien',
    name: 'Đào Tiên Ngàn Năm',
    rarityLabel: 'Sự Kiện • Hiếm',
    rarityColor: '#faa2c1',
    iconPath: '/assets/events/evt_dao_tien.png',
    description: 'Dùng ngay: +150 HP tối đa VĨNH VIỄN và hồi đầy 100% HP/KI.',
    bonusHpPerm: 150,
    dropChance: 0.16,
    minMapTier: 1,
  },
  evt_long_huyet: {
    id: 'evt_long_huyet',
    name: 'Long Huyết Đan',
    rarityLabel: 'Sự Kiện • Sử Thi',
    rarityColor: '#ff6b6b',
    iconPath: '/assets/events/evt_long_huyet.png',
    description: 'Dùng ngay: +35 Sát thương (Công) VĨNH VIỄN cho mọi chiêu thức.',
    bonusAtkPerm: 35,
    dropChance: 0.12,
    minMapTier: 2,
  },
  evt_ngoc_tu_linh: {
    id: 'evt_ngoc_tu_linh',
    name: 'Ngọc Bội Tụ Linh',
    rarityLabel: 'Sự Kiện • Cuồng Nộ',
    rarityColor: '#63e6be',
    iconPath: '/assets/events/evt_ngoc_tu_linh.png',
    description: 'Kích hoạt Cuồng Nộ 60 giây: +100% Sát thương (x2 Công) & +25% Tốc chạy!',
    buffDurationMs: 60000,
    dropChance: 0.18,
    minMapTier: 1,
  },
  evt_ho_hoa_chau: {
    id: 'evt_ho_hoa_chau',
    name: 'Hồ Hỏa Linh Châu',
    rarityLabel: 'Sự Kiện • Thần Thoại',
    rarityColor: '#ffd43b',
    iconPath: '/assets/events/evt_ho_hoa_chau.png',
    description: 'Báu vật Boss: +250 HP tối đa & +55 Công VĨNH VIỄN!',
    bonusHpPerm: 250,
    bonusAtkPerm: 55,
    dropChance: 0.85,
    minMapTier: 2,
  },
};

export const MAP_UNLOCK_REQUIREMENTS: Record<
  MapId,
  { tier: number; tierLabel: string; requiredQuestId?: string; requiredQuestTitle?: string }
> = {
  lang_linh_thu: { tier: 0, tierLabel: 'Khu An Toàn' },
  rung_linh_thu: { tier: 1, tierLabel: 'Map 1 – Dễ (Cấp 1–10)' },
  map_thien_tien_dao: {
    tier: 2,
    tierLabel: 'Map 2 – Trung Bình (Cấp 10–25)',
    requiredQuestId: 'q3_mathu',
    requiredQuestTitle: 'Nhiệm vụ 3: Chinh Phục Ma Thú',
  },
  cam_dia_van_yeu: {
    tier: 3,
    tierLabel: 'Map 3 – Khó (Cấp 25–45)',
    requiredQuestId: 'q9_cuu_vi',
    requiredQuestTitle: 'Nhiệm vụ 9: Phong Ấn Cửu Vĩ Hồ Tiên',
  },
  cam_dia_ma_thu: {
    tier: 4,
    tierLabel: 'Map 4 – Siêu Khó (Cấp 45+)',
    requiredQuestId: 'q13_ma_ton',
    requiredQuestTitle: 'Nhiệm vụ 13: Diệt Trừ Ma Tôn Vạn Cốt',
  },
  dt_map1: { tier: 5, tierLabel: 'Doanh Trại – Ải 1: Tiền Đồn Thiết Giáp' },
  dt_map2: { tier: 5, tierLabel: 'Doanh Trại – Ải 2: Doanh Trại Luyện Binh' },
  dt_map3: { tier: 5, tierLabel: 'Doanh Trại – Ải 3: Mật Đạo Ảnh Sát' },
  dt_map4: { tier: 5, tierLabel: 'Doanh Trại – Ải 4: Đại Điện Chiến Thần' },
  vo_anh_ma_coc: { tier: 5, tierLabel: 'Cấm Cốc – Siêu Boss Nhận Tiểu Sư Đệ' },
};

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
  vo_anh_ma_coc: {
    id: 'vo_anh_ma_coc',
    name: 'Vô Ảnh Ma Cốc (Boss Đệ Tử)',
    width: 2000,
    safeZone: false,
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
  dt_map1: {
    id: 'dt_map1',
    name: 'Ải 1: Tiền Đồn Thiết Giáp',
    width: 2000,
    safeZone: false,
  },
  dt_map2: {
    id: 'dt_map2',
    name: 'Ải 2: Doanh Trại Luyện Binh',
    width: 2000,
    safeZone: false,
  },
  dt_map3: {
    id: 'dt_map3',
    name: 'Ải 3: Mật Đạo Ảnh Sát',
    width: 2000,
    safeZone: false,
  },
  dt_map4: {
    id: 'dt_map4',
    name: 'Ải 4: Đại Điện Chiến Thần',
    width: 2000,
    safeZone: false,
  },
};

export const VILLAGE_NPCS = {
  QUEST_X: 240,
  TOWER_X: 400,
  SHOP_X: 560,
  CHEST_X: 820,
  MASTER_X: 985,
  PORTAL_TO_VO_ANH_X: 72,
  VO_ANH_PORTAL_TO_VILLAGE_X: 1895,
  PORTAL_TO_FOREST_X: 1710,
  FOREST_PORTAL_TO_VILLAGE_X: 70,
  FOREST_PORTAL_TO_BOSS_X: 2330,
  VANYEU_PORTAL_TO_FOREST_X: 95,
  VANYEU_PORTAL_TO_BOSS_X: 2115,
  BOSS_PORTAL_TO_FOREST_X: 198,
  DT_PORTAL_EXIT_X: 100,
  DT_PORTAL_NEXT_X: 1890,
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
  // ================= BẬC 9 CHÍ TÔN: BỘ BÁ VƯƠNG KIM LONG (THIẾT QUYỀN) =================
  tq_t9_weapon: {
    id: 'tq_t9_weapon',
    name: 'Găng Long Trảo Hoàng Kim',
    slot: 'weapon',
    classId: 'thiet_quyen',
    gearTier: 9,
    iconPath: '/assets/gear/tq_t9_weapon.png',
    tier: 'legendary',
    price: 9800,
    bonusAtk: 240,
    bonusHp: 280,
    bonusDef: 25,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Thiết Quyền – Bậc 9 CHÍ TÔN] Đôi Găng Long Trảo phóng sét vàng kim: +240 Công, +280 HP, +25 Giáp. Mặc biến hình Bá Vương Kim Long!',
  },
  tq_t9_armor: {
    id: 'tq_t9_armor',
    name: 'Chiến Giáp Long Lân Kim Quang',
    slot: 'armor',
    classId: 'thiet_quyen',
    gearTier: 9,
    iconPath: '/assets/gear/tq_t9_armor.png',
    tier: 'legendary',
    price: 11200,
    bonusAtk: 95,
    bonusHp: 950,
    bonusDef: 85,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Thiết Quyền – Bậc 9 CHÍ TÔN] Chiến giáp vảy rồng hắc kim: +950 HP, +85 Giáp, +95 Công. Mặc biến hình Bá Vương Kim Long!',
  },
  tq_t9_pants: {
    id: 'tq_t9_pants',
    name: 'Chiến Khố Long Hổ Đai Đỏ',
    slot: 'pants',
    classId: 'thiet_quyen',
    gearTier: 9,
    iconPath: '/assets/gear/tq_t9_pants.png',
    tier: 'legendary',
    price: 8900,
    bonusAtk: 60,
    bonusHp: 680,
    bonusDef: 65,
    bonusSpeed: 30,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Thiết Quyền – Bậc 9 CHÍ TÔN] Chiến khố bọc giáp vàng kim đai đỏ: +680 HP, +65 Giáp, +30 Tốc, +60 Công.',
  },
  tq_t9_head: {
    id: 'tq_t9_head',
    name: 'Vương Miện Long Vương',
    slot: 'head',
    classId: 'thiet_quyen',
    gearTier: 9,
    iconPath: '/assets/gear/tq_t9_head.png',
    tier: 'legendary',
    price: 9200,
    bonusAtk: 110,
    bonusHp: 520,
    bonusDef: 45,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Thiết Quyền – Bậc 9 CHÍ TÔN] Vương miện sừng rồng khảm hồng ngọc: +520 HP, +110 Công, +45 Giáp.',
  },

  // ================= BẬC 9 CHÍ TÔN: BỘ THANH LONG KIẾM THÁNH (PHONG ẢNH) =================
  pa_t9_weapon: {
    id: 'pa_t9_weapon',
    name: 'Thanh Long Thần Kiếm',
    slot: 'weapon',
    classId: 'phong_anh',
    gearTier: 9,
    iconPath: '/assets/gear/pa_t9_weapon.png',
    tier: 'legendary',
    price: 9800,
    bonusAtk: 265,
    bonusHp: 220,
    bonusSpeed: 24,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: '[Phong Ảnh – Bậc 9 CHÍ TÔN] Thần kiếm ngọc bích phóng thanh lôi: +265 Công, +220 HP, +24 Tốc. Mặc biến hình Thanh Long Kiếm Thánh!',
  },
  pa_t9_armor: {
    id: 'pa_t9_armor',
    name: 'Trường Bào Bạch Long Thanh Phong',
    slot: 'armor',
    classId: 'phong_anh',
    gearTier: 9,
    iconPath: '/assets/gear/pa_t9_armor.png',
    tier: 'legendary',
    price: 11200,
    bonusAtk: 105,
    bonusHp: 820,
    bonusDef: 72,
    bonusSpeed: 18,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: '[Phong Ảnh – Bậc 9 CHÍ TÔN] Trường bào vân mây bạch lam: +820 HP, +72 Giáp, +105 Công, +18 Tốc. Mặc biến hình Thanh Long Kiếm Thánh!',
  },
  pa_t9_pants: {
    id: 'pa_t9_pants',
    name: 'Chiến Khố Lưu Vân Lam Bạch',
    slot: 'pants',
    classId: 'phong_anh',
    gearTier: 9,
    iconPath: '/assets/gear/pa_t9_pants.png',
    tier: 'legendary',
    price: 8900,
    bonusAtk: 68,
    bonusHp: 600,
    bonusDef: 55,
    bonusSpeed: 42,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: '[Phong Ảnh – Bậc 9 CHÍ TÔN] Quần lụa lam huyền cùng ủng vân bạc: +600 HP, +55 Giáp, +42 Tốc, +68 Công.',
  },
  pa_t9_head: {
    id: 'pa_t9_head',
    name: 'Trâm Ngọc Bạch Long',
    slot: 'head',
    classId: 'phong_anh',
    gearTier: 9,
    iconPath: '/assets/gear/pa_t9_head.png',
    tier: 'legendary',
    price: 9200,
    bonusAtk: 125,
    bonusHp: 460,
    bonusDef: 38,
    bonusSpeed: 20,
    color: '#38d9ff',
    tintHex: 0x38d9ff,
    description: '[Phong Ảnh – Bậc 9 CHÍ TÔN] Quan miện bạch long khảm ngọc bích: +460 HP, +125 Công, +20 Tốc.',
  },

  // ================= BẬC 9 CHÍ TÔN: BỘ CHU TƯỚC PHƯỢNG HOÀNG (HỎA LINH) =================
  hl_t9_weapon: {
    id: 'hl_t9_weapon',
    name: 'Phượng Hỏa Quyền Sáo',
    slot: 'weapon',
    classId: 'hoa_linh',
    gearTier: 9,
    iconPath: '/assets/gear/hl_t9_weapon.png',
    tier: 'legendary',
    price: 9800,
    bonusAtk: 285,
    bonusHp: 240,
    bonusDef: 22,
    color: '#ff5722',
    tintHex: 0xff5722,
    description: '[Hỏa Linh – Bậc 9 CHÍ TÔN] Đôi quyền sáo bùng cháy lửa Chu Tước: +285 Công, +240 HP. Mặc biến hình Chu Tước Phượng Hoàng!',
  },
  hl_t9_armor: {
    id: 'hl_t9_armor',
    name: 'Hỏa Vũ Phượng Hoàng Chiến Bào',
    slot: 'armor',
    classId: 'hoa_linh',
    gearTier: 9,
    iconPath: '/assets/gear/hl_t9_armor.png',
    tier: 'legendary',
    price: 11200,
    bonusAtk: 120,
    bonusHp: 860,
    bonusDef: 75,
    color: '#ff5722',
    tintHex: 0xff5722,
    description: '[Hỏa Linh – Bậc 9 CHÍ TÔN] Chiến bào đỏ son thêu phượng cánh lửa: +860 HP, +75 Giáp, +120 Công. Mặc biến hình Chu Tước Phượng Hoàng!',
  },
  hl_t9_pants: {
    id: 'hl_t9_pants',
    name: 'Hỏa Diệm Chiến Khố',
    slot: 'pants',
    classId: 'hoa_linh',
    gearTier: 9,
    iconPath: '/assets/gear/hl_t9_pants.png',
    tier: 'legendary',
    price: 8900,
    bonusAtk: 75,
    bonusHp: 620,
    bonusDef: 58,
    bonusSpeed: 28,
    color: '#ff5722',
    tintHex: 0xff5722,
    description: '[Hỏa Linh – Bậc 9 CHÍ TÔN] Quần chiến họa tiết lửa bọc giáp vàng: +620 HP, +58 Giáp, +28 Tốc, +75 Công.',
  },
  hl_t9_head: {
    id: 'hl_t9_head',
    name: 'Mão Lông Phượng Hoàng Lửa',
    slot: 'head',
    classId: 'hoa_linh',
    gearTier: 9,
    iconPath: '/assets/gear/hl_t9_head.png',
    tier: 'legendary',
    price: 9200,
    bonusAtk: 135,
    bonusHp: 490,
    bonusDef: 40,
    color: '#ff5722',
    tintHex: 0xff5722,
    description: '[Hỏa Linh – Bậc 9 CHÍ TÔN] Vương miện lông vũ Chu Tước rực cháy: +490 HP, +135 Công, +40 Giáp.',
  },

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

  // ================= BỘ 5: BẠCH HỔ CHIẾN THẦN (CẤP 5 – THẦN BINH, DÙNG CHUNG) =================
  set_bh_head: {
    id: 'set_bh_head',
    name: 'Mũ Chiến Khôi Bạch Hổ',
    slot: 'head',
    gearTier: 5,
    iconPath: '/assets/gear/set_bh_head.png',
    tier: 'epic',
    price: 900,
    bonusAtk: 35,
    bonusHp: 260,
    bonusDef: 22,
    color: '#a5d8ff',
    tintHex: 0x74c0fc,
    description: '[Cấp 5 – Bộ Bạch Hổ] Chiến khôi bạch kim chạm đầu hổ băng: +260 HP, +35 Công, +22 Giáp.',
  },
  set_bh_armor: {
    id: 'set_bh_armor',
    name: 'Chiến Giáp Bạch Hổ',
    slot: 'armor',
    gearTier: 5,
    iconPath: '/assets/gear/set_bh_armor.png',
    tier: 'epic',
    price: 1200,
    bonusAtk: 48,
    bonusHp: 420,
    bonusDef: 32,
    color: '#a5d8ff',
    tintHex: 0x74c0fc,
    description: '[Cấp 5 – Bộ Bạch Hổ] Chiến giáp bạch hổ tinh luyện băng thiết: +420 HP, +48 Công, +32 Giáp.',
  },
  set_bh_pants: {
    id: 'set_bh_pants',
    name: 'Chiến Khố Bạch Hổ',
    slot: 'pants',
    gearTier: 5,
    iconPath: '/assets/gear/set_bh_pants.png',
    tier: 'epic',
    price: 1000,
    bonusAtk: 38,
    bonusHp: 310,
    bonusDef: 24,
    bonusSpeed: 22,
    color: '#a5d8ff',
    tintHex: 0x74c0fc,
    description: '[Cấp 5 – Bộ Bạch Hổ] Chiến khố bọc thép trắng linh hoạt: +310 HP, +38 Công, +22 Tốc.',
  },
  set_bh_weapon: {
    id: 'set_bh_weapon',
    name: 'Hổ Trảo Thần Binh',
    slot: 'weapon',
    gearTier: 5,
    iconPath: '/assets/gear/set_bh_weapon.png',
    tier: 'epic',
    price: 1400,
    bonusAtk: 125,
    bonusHp: 160,
    color: '#74c0fc',
    tintHex: 0x74c0fc,
    description: '[Cấp 5 – Bộ Bạch Hổ] Thần binh mang hàn khí Bạch Hổ: +125 Công, +160 HP.',
  },

  // ================= BỘ 6: THANH LONG TIÊN ĐẾ (CẤP 6 – TIÊN GIỚI, DÙNG CHUNG) =================
  set_tl_head: {
    id: 'set_tl_head',
    name: 'Vương Miện Thanh Long',
    slot: 'head',
    gearTier: 6,
    iconPath: '/assets/gear/set_tl_head.png',
    tier: 'legendary',
    price: 1800,
    bonusAtk: 65,
    bonusHp: 420,
    bonusDef: 34,
    bonusSpeed: 24,
    color: '#69db7c',
    tintHex: 0x51cf66,
    description: '[Cấp 6 – Bộ Thanh Long] Kim quan long giác tỏa tiên khí ngọc bích: +420 HP, +65 Công, +24 Tốc.',
  },
  set_tl_armor: {
    id: 'set_tl_armor',
    name: 'Long Bào Tiên Đế',
    slot: 'armor',
    gearTier: 6,
    iconPath: '/assets/gear/set_tl_armor.png',
    tier: 'legendary',
    price: 2400,
    bonusAtk: 88,
    bonusHp: 680,
    bonusDef: 48,
    bonusSpeed: 26,
    color: '#69db7c',
    tintHex: 0x51cf66,
    description: '[Cấp 6 – Bộ Thanh Long] Long bào dệt từ vảy Thanh Long cổ đại: +680 HP, +88 Công, +48 Giáp.',
  },
  set_tl_pants: {
    id: 'set_tl_pants',
    name: 'Long Lân Chiến Khố',
    slot: 'pants',
    gearTier: 6,
    iconPath: '/assets/gear/set_tl_pants.png',
    tier: 'legendary',
    price: 2000,
    bonusAtk: 70,
    bonusHp: 520,
    bonusDef: 38,
    bonusSpeed: 28,
    color: '#69db7c',
    tintHex: 0x51cf66,
    description: '[Cấp 6 – Bộ Thanh Long] Chiến khố vảy rồng đạp gió cưỡi mây: +520 HP, +70 Công, +28 Tốc.',
  },
  set_tl_weapon: {
    id: 'set_tl_weapon',
    name: 'Thanh Long Thần Kiếm',
    slot: 'weapon',
    gearTier: 6,
    iconPath: '/assets/gear/set_tl_weapon.png',
    tier: 'legendary',
    price: 2800,
    bonusAtk: 195,
    bonusHp: 240,
    bonusSpeed: 30,
    color: '#51cf66',
    tintHex: 0x51cf66,
    description: '[Cấp 6 – Bộ Thanh Long] Bảo kiếm chém gió rạch mây Thần Tiên Đảo: +195 Công, +240 HP, +30 Tốc.',
  },

  // ================= BỘ 7: CHU TƯỚC PHƯỢNG HOÀNG (CẤP 6 – HỎA THẦN, DÙNG CHUNG) =================
  set_ct_head: {
    id: 'set_ct_head',
    name: 'Phượng Quan Hỏa Thần',
    slot: 'head',
    gearTier: 6,
    iconPath: '/assets/gear/set_ct_head.png',
    tier: 'legendary',
    price: 1900,
    bonusAtk: 78,
    bonusHp: 400,
    bonusDef: 32,
    color: '#ff922b',
    tintHex: 0xff6b2b,
    description: '[Cấp 6 – Bộ Chu Tước] Vương miện lông phượng rực cháy bất diệt: +400 HP, +78 Công, +32 Giáp.',
  },
  set_ct_armor: {
    id: 'set_ct_armor',
    name: 'Vũ Y Chu Tước',
    slot: 'armor',
    gearTier: 6,
    iconPath: '/assets/gear/set_ct_armor.png',
    tier: 'legendary',
    price: 2500,
    bonusAtk: 105,
    bonusHp: 640,
    bonusDef: 45,
    color: '#ff922b',
    tintHex: 0xff6b2b,
    description: '[Cấp 6 – Bộ Chu Tước] Chiến giáp cánh lửa Chu Tước bùng nổ sát thương: +640 HP, +105 Công.',
  },
  set_ct_pants: {
    id: 'set_ct_pants',
    name: 'Hỏa Vũ Chiến Khố',
    slot: 'pants',
    gearTier: 6,
    iconPath: '/assets/gear/set_ct_pants.png',
    tier: 'legendary',
    price: 2100,
    bonusAtk: 82,
    bonusHp: 480,
    bonusDef: 36,
    bonusSpeed: 24,
    color: '#ff922b',
    tintHex: 0xff6b2b,
    description: '[Cấp 6 – Bộ Chu Tước] Chiến khố diễm hỏa tăng công lực cực đại: +480 HP, +82 Công, +24 Tốc.',
  },
  set_ct_weapon: {
    id: 'set_ct_weapon',
    name: 'Chu Tước Phần Thiên Kiếm',
    slot: 'weapon',
    gearTier: 6,
    iconPath: '/assets/gear/set_ct_weapon.png',
    tier: 'legendary',
    price: 2900,
    bonusAtk: 225,
    bonusHp: 220,
    color: '#ff6b2b',
    tintHex: 0xff6b2b,
    description: '[Cấp 6 – Bộ Chu Tước] Thần binh rực lửa thiêu đốt vạn yêu: +225 Công, +220 HP.',
  },

  // ================= BỘ 8: U MINH MA TÔN (CẤP 7 – MA GIỚI, DÙNG CHUNG) =================
  set_um_head: {
    id: 'set_um_head',
    name: 'Ma Giác Vương Quan',
    slot: 'head',
    gearTier: 7,
    iconPath: '/assets/gear/set_um_head.png',
    tier: 'legendary',
    price: 4200,
    bonusAtk: 125,
    bonusHp: 780,
    bonusDef: 58,
    bonusSpeed: 28,
    color: '#da77f2',
    tintHex: 0xcc5de8,
    description: '[Cấp 7 – Bộ U Minh Ma Tôn] Vương miện sừng ma tỏa hắc khí tím: +780 HP, +125 Công, +58 Giáp.',
  },
  set_um_armor: {
    id: 'set_um_armor',
    name: 'Hắc Cốt Ma Giáp',
    slot: 'armor',
    gearTier: 7,
    iconPath: '/assets/gear/set_um_armor.png',
    tier: 'legendary',
    price: 5400,
    bonusAtk: 165,
    bonusHp: 1250,
    bonusDef: 82,
    color: '#da77f2',
    tintHex: 0xcc5de8,
    description: '[Cấp 7 – Bộ U Minh Ma Tôn] Trọng giáp luyện từ ma cốt Cấm Địa Vạn Yêu: +1.250 HP, +165 Công.',
  },
  set_um_pants: {
    id: 'set_um_pants',
    name: 'U Minh Chiến Khố',
    slot: 'pants',
    gearTier: 7,
    iconPath: '/assets/gear/set_um_pants.png',
    tier: 'legendary',
    price: 4600,
    bonusAtk: 135,
    bonusHp: 940,
    bonusDef: 64,
    bonusSpeed: 32,
    color: '#da77f2',
    tintHex: 0xcc5de8,
    description: '[Cấp 7 – Bộ U Minh Ma Tôn] Chiến khố u ảnh tăng tốc độ lướt cực mạnh: +940 HP, +135 Công, +32 Tốc.',
  },
  set_um_weapon: {
    id: 'set_um_weapon',
    name: 'Vạn Cốt Ma Đao',
    slot: 'weapon',
    gearTier: 7,
    iconPath: '/assets/gear/set_um_weapon.png',
    tier: 'legendary',
    price: 6200,
    bonusAtk: 340,
    bonusHp: 420,
    color: '#cc5de8',
    tintHex: 0xcc5de8,
    description: '[Cấp 7 – Bộ U Minh Ma Tôn] Ma đao rèn từ tinh hoa Ma Tôn Vạn Cốt: +340 Công, +420 HP.',
  },

  // ================= BỘ 9: HỖN ĐỘN CHÍ TÔN (CẤP 8 – TỐI THƯỢNG ENDGAME, DÙNG CHUNG) =================
  set_hd_head: {
    id: 'set_hd_head',
    name: 'Thiên Đế Kim Quan',
    slot: 'head',
    gearTier: 8,
    iconPath: '/assets/gear/set_hd_head.png',
    tier: 'legendary',
    price: 8500,
    bonusAtk: 220,
    bonusHp: 1450,
    bonusDef: 95,
    bonusSpeed: 35,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Cấp 8 – Tối Thượng] Kim quan Thiên Đế sáng rực cửu trùng thiên: +1.450 HP, +220 Công, +95 Giáp.',
  },
  set_hd_armor: {
    id: 'set_hd_armor',
    name: 'Hỗn Độn Thần Giáp',
    slot: 'armor',
    gearTier: 8,
    iconPath: '/assets/gear/set_hd_armor.png',
    tier: 'legendary',
    price: 11000,
    bonusAtk: 290,
    bonusHp: 2200,
    bonusDef: 135,
    bonusSpeed: 35,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Cấp 8 – Tối Thượng] Thần giáp bất hoại đủ sức solo Đại Ma Vương: +2.200 HP, +290 Công, +135 Giáp.',
  },
  set_hd_pants: {
    id: 'set_hd_pants',
    name: 'Hỗn Độn Thiên Khố',
    slot: 'pants',
    gearTier: 8,
    iconPath: '/assets/gear/set_hd_pants.png',
    tier: 'legendary',
    price: 9500,
    bonusAtk: 240,
    bonusHp: 1700,
    bonusDef: 110,
    bonusSpeed: 40,
    color: '#ffd43b',
    tintHex: 0xffd43b,
    description: '[Cấp 8 – Tối Thượng] Thiên khố hoàng kim thân pháp như thần: +1.700 HP, +240 Công, +40 Tốc.',
  },
  set_hd_weapon: {
    id: 'set_hd_weapon',
    name: 'Hỗn Độn Khai Thiên Kiếm',
    slot: 'weapon',
    gearTier: 8,
    iconPath: '/assets/gear/set_hd_weapon.png',
    tier: 'legendary',
    price: 13500,
    bonusAtk: 560,
    bonusHp: 750,
    bonusSpeed: 42,
    color: '#ffe066',
    tintHex: 0xffd43b,
    description: '[Cấp 8 – Tối Thượng] Đệ nhất thần binh khai thiên lập địa: +560 Công, +750 HP, +42 Tốc!',
  },
};

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  // === CHƯƠNG 1: RỪNG LINH THÚ (DỄ — Cấp 1–10) ===
  {
    id: 'q1_slime',
    order: 1,
    chapter: 1,
    mapId: 'rung_linh_thu',
    title: 'NV 1: Dọn Sạch Bãi Slime (Rừng Linh Thú)',
    description: '[Chương 1] Ma khí rò rỉ làm đám Slime ngoài cổng làng hóa hung dữ. Tiêu diệt 25 Slime (~5 phút) để rèn căn cơ.',
    introDialogue: 'Trưởng Làng: “Ma khí đang tràn vào bìa rừng! Con hãy ra Rừng Linh Thú dọn 25 con Slime trước để thử sức.”',
    completeDialogue: 'Trưởng Làng: “Khá lắm! Nhưng lũ Sói Rừng phía sâu trong rừng còn hung tợn hơn nhiều…”',
    targetMonster: 'slime',
    targetCount: 25,
    rewardGold: 150,
    rewardExp: 240,
  },
  {
    id: 'q2_soi',
    order: 2,
    chapter: 1,
    mapId: 'rung_linh_thu',
    requiredQuestId: 'q1_slime',
    title: 'NV 2: Đánh Đuổi Sói Rừng (Rừng Linh Thú)',
    description: '[Chương 1] Đàn Sói Rừng bị ma khí kích động đang chặn đường vào rừng sâu. Hạ 25 Sói Rừng (~6 phút).',
    introDialogue: 'Trưởng Làng: “Bầy Sói Rừng mắt đỏ ngầu cả rồi! Con hãy dẹp 25 con để mở đường tiến vào Hang Ổ Ma Thú.”',
    completeDialogue: 'Trưởng Làng: “Đường vào rừng sâu đã thông, nhưng luồng yêu khí mạnh nhất đang phát ra từ lũ Ma Thú!”',
    targetMonster: 'soi_rung',
    targetCount: 25,
    rewardGold: 280,
    rewardExp: 420,
  },
  {
    id: 'q3_mathu',
    order: 3,
    chapter: 1,
    mapId: 'rung_linh_thu',
    requiredQuestId: 'q2_soi',
    unlocksMapId: 'map_thien_tien_dao',
    title: 'NV 3: Chinh Phục Ma Thú [Mở Map 2: Thần Tiên Đảo]',
    description: '[Chương 1 – Kết] Tiêu diệt 18 Ma Thú để đoạt mảnh phù văn cổ chỉ đường bay lên Thần Tiên Đảo (~7 phút)!',
    introDialogue: 'Trưởng Làng: “Đám Ma Thú đang nuốt giữ mảnh phù văn phong ấn! Hạ 18 con để tìm manh mối về Tiên Giới!”',
    completeDialogue: 'Trưởng Làng: “Phù văn đã phát sáng hướng lên bầu trời! Con hãy bấm [M] cưỡi Hạc Tiên bay thẳng lên trời tại Làng để tới Thần Tiên Đảo!”',
    targetMonster: 'ma_thu',
    targetCount: 18,
    rewardGold: 520,
    rewardExp: 780,
  },

  // === CHƯƠNG 2: THẦN TIÊN ĐẢO (TRUNG BÌNH — Cấp 10–25) ===
  {
    id: 'q4_tinh_linh',
    order: 4,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q3_mathu',
    title: 'NV 4: Mây Nghịch Ngợm (Thần Tiên Đảo)',
    description: '[Chương 2] Ma khí đã lan lên đảo tiên! Cưỡi Hạc bay lên Thần Tiên Đảo, đánh tan 25 Tinh Linh Mây đang bị nhiễu loạn (~6 phút).',
    introDialogue: 'Trưởng Làng: “Tới Thần Tiên Đảo rồi ư? Tinh Linh Mây ở Đồng Cỏ Bồng Bềnh đang mất kiểm soát, hãy hóa giải 25 linh thể!”',
    completeDialogue: 'Trưởng Làng: “Tốt lắm! Tiếp theo hãy cẩn thận bầy Hồ Ly Tiểu đang ẩn nấp trên đồng cỏ.”',
    targetMonster: 'tinh_linh_may',
    targetCount: 25,
    rewardGold: 680,
    rewardExp: 1050,
  },
  {
    id: 'q5_ho_ly',
    order: 5,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q4_tinh_linh',
    title: 'NV 5: Cáo Tinh Quái (Thần Tiên Đảo)',
    description: '[Chương 2] Đám Hồ Ly Tiểu bị ảo ảnh ma khí mê hoặc, tấn công mọi khách lạ. Tiêu diệt 25 Hồ Ly Tiểu (~6–7 phút).',
    introDialogue: 'Trưởng Làng: “Bầy Hồ Ly Tiểu vốn là thị vệ của Cửu Vĩ, nay đã trúng ảo thuật! Hãy chế ngự 25 con.”',
    completeDialogue: 'Trưởng Làng: “Linh khí vùng đồng cỏ đã dịu bớt. Giờ hãy tiến sang Cầu Hoa Anh Đào!”',
    targetMonster: 'ho_ly_tieu',
    targetCount: 25,
    rewardGold: 820,
    rewardExp: 1300,
  },
  {
    id: 'q6_gau_truc',
    order: 6,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q5_ho_ly',
    title: 'NV 6: Đạo Tặc Cầu Tre (Thần Tiên Đảo)',
    description: '[Chương 2] Lũ Gấu Trúc Đạo Tặc nhân lúc đảo tiên hỗn loạn đã chiếm Cầu Hoa Anh Đào. Hạ 20 con (~7–8 phút).',
    introDialogue: 'Trưởng Làng: “Bọn Gấu Trúc Đạo Tặc đang cướp linh thảo trên Cầu Hoa Anh Đào! Hãy dạy cho 20 tên một bài học!”',
    completeDialogue: 'Trưởng Làng: “Cầu Hoa Anh Đào đã an toàn hơn, nhưng Thỏ Ngọc hộ nguyệt vẫn đang nổi loạn!”',
    targetMonster: 'gau_truc_dao_tac',
    targetCount: 20,
    rewardGold: 1050,
    rewardExp: 1650,
  },
  {
    id: 'q7_tho_ngoc',
    order: 7,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q6_gau_truc',
    title: 'NV 7: Ánh Trăng Trên Đảo (Thần Tiên Đảo)',
    description: '[Chương 2] Đánh bại 20 Thỏ Ngọc nhanh nhẹn tại Cầu Hoa Anh Đào để thu hồi mảnh ánh trăng thanh tẩy (~7 phút).',
    introDialogue: 'Trưởng Làng: “Thỏ Ngọc giữ ánh trăng thanh tẩy ma khí. Hãy đánh thức 20 con đang bị ma tâm khống chế!”',
    completeDialogue: 'Trưởng Làng: “Ánh trăng đã tụ lại! Phía trước là Đình Nguyệt Quế do Tiên Nữ Hoa Đào trấn giữ.”',
    targetMonster: 'tho_ngoc',
    targetCount: 20,
    rewardGold: 1200,
    rewardExp: 1900,
  },
  {
    id: 'q8_tien_nu',
    order: 8,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q7_tho_ngoc',
    title: 'NV 8: Hoa Đào Thức Tỉnh (Thần Tiên Đảo)',
    description: '[Chương 2] Hạ gục 12 Tiên Nữ Hoa Đào (Tinh Anh) tại Đình Nguyệt Quế để mở lối vào Điện Cửu Vĩ (~8 phút).',
    introDialogue: 'Trưởng Làng: “Tiên Nữ Hoa Đào rất mạnh, phép thuật hoa rơi gây sát thương cao. Hãy cẩn trọng khi đánh bại 12 vị!”',
    completeDialogue: 'Trưởng Làng: “Cánh cửa Điện Cửu Vĩ đã mở! Hãy chuẩn bị tinh thần đối diện Cửu Vĩ Hồ Tiên!”',
    targetMonster: 'tien_nu_hoa_dao',
    targetCount: 12,
    rewardGold: 1650,
    rewardExp: 2500,
  },
  {
    id: 'q9_cuu_vi',
    order: 9,
    chapter: 2,
    mapId: 'map_thien_tien_dao',
    requiredQuestId: 'q8_tien_nu',
    unlocksMapId: 'cam_dia_van_yeu',
    title: 'NV 9: Thức Tỉnh Cửu Vĩ Hồ Tiên [Mở Map 3: Cấm Địa Vạn Yêu]',
    description: '[Chương 2 – Kết] Đánh bại Boss Cửu Vĩ Hồ Tiên tại Điện Cửu Vĩ để giải trừ ma tâm và nhận dấu ấn mở Cấm Địa Vạn Yêu!',
    introDialogue: 'Trưởng Làng: “Cửu Vĩ Hồ Tiên đang tự giam mình chống lại ma khí! Hãy dùng võ công đánh thức nàng tại Điện Cửu Vĩ!”',
    completeDialogue: 'Cửu Vĩ Hồ Tiên: “Đa tạ tiểu hiệp đã giúp ta tỉnh lại! Ta trao dấu ấn mở Cấm Địa Vạn Yêu — Ma Tôn Vạn Cốt đang tập kết dưới đó!”',
    targetMonster: 'cuu_vi_ho_tien',
    targetCount: 1,
    rewardGold: 2800,
    rewardExp: 4500,
  },

  // === CHƯƠNG 3: CẤM ĐỊA VẠN YÊU (KHÓ — Cấp 25–45) ===
  {
    id: 'q10_lang_ma',
    order: 10,
    chapter: 3,
    mapId: 'cam_dia_van_yeu',
    requiredQuestId: 'q9_cuu_vi',
    title: 'NV 10: Diệt Sói U Ảnh (Cấm Địa Vạn Yêu)',
    description: '[Chương 3] Dưới ánh trăng tím ma giới, tiêu diệt 20 Lang Ma U Ảnh — đội trinh sát hung bạo của Ma Tôn (~7 phút).',
    introDialogue: 'Trưởng Làng: “Bước vào Cấm Địa Vạn Yêu là bước vào cửa tử! Hãy quét sạch 20 Lang Ma U Ảnh trước tiên.”',
    completeDialogue: 'Trưởng Làng: “Tốt lắm! Nhưng phía trước là đội quân đá khổng lồ Cự Ma Nham Giáp.”',
    targetMonster: 'lang_ma_u_anh',
    targetCount: 20,
    rewardGold: 2400,
    rewardExp: 3800,
  },
  {
    id: 'q11_cu_ma',
    order: 11,
    chapter: 3,
    mapId: 'cam_dia_van_yeu',
    requiredQuestId: 'q10_lang_ma',
    title: 'NV 11: Phá Giáp Cự Ma (Cấm Địa Vạn Yêu)',
    description: '[Chương 3] Đập tan 18 Cự Ma Nham Giáp khổng lồ — bức tường sống bảo vệ trận địa ma giới (~8 phút).',
    introDialogue: 'Trưởng Làng: “Cự Ma Nham Giáp máu cực dày và đánh rung chuyển mặt đất! Hãy nâng chiêu Lv.5 rồi đập tan 18 tên!”',
    completeDialogue: 'Trưởng Làng: “Giáp đá đã vỡ! Chỉ còn bầy dơi yêu trên không là tới trước mặt Ma Tôn!”',
    targetMonster: 'cu_ma_nham_giap',
    targetCount: 18,
    rewardGold: 3000,
    rewardExp: 4800,
  },
  {
    id: 'q12_huyet_anh',
    order: 12,
    chapter: 3,
    mapId: 'cam_dia_van_yeu',
    requiredQuestId: 'q11_cu_ma',
    title: 'NV 12: Săn Huyết Ảnh Yêu (Cấm Địa Vạn Yêu)',
    description: '[Chương 3] Tiêu diệt 20 Huyết Ảnh Yêu đang tuần tra trên bầu trời Cấm Địa Vạn Yêu (~7 phút).',
    introDialogue: 'Trưởng Làng: “Huyết Ảnh Yêu bay lượn rất khó chịu, hãy kết hợp chưởng tầm xa [K] và Khinh Công để hạ 20 con!”',
    completeDialogue: 'Trưởng Làng: “Đường tới điện của Ma Tôn Vạn Cốt đã rộng mở! Hãy chuẩn bị cho trận chiến sinh tử!”',
    targetMonster: 'huyet_anh_yeu',
    targetCount: 20,
    rewardGold: 3400,
    rewardExp: 5400,
  },
  {
    id: 'q13_ma_ton',
    order: 13,
    chapter: 3,
    mapId: 'cam_dia_van_yeu',
    requiredQuestId: 'q12_huyet_anh',
    unlocksMapId: 'cam_dia_ma_thu',
    title: 'NV 13: Diệt Trừ Ma Tôn Vạn Cốt [Mở Map 4: Cấm Địa Ma Thú]',
    description: '[Chương 3 – Kết] Hạ gục Boss Ma Tôn Vạn Cốt — đại tướng của Ma Vương — để phá kết giới vào Cấm Địa Ma Thú!',
    introDialogue: 'Trưởng Làng: “Ma Tôn Vạn Cốt cầm lưỡi hái tử thần và có 3 giai đoạn cuồng nộ! Hãy hạ hắn để mở Cấm Địa Ma Thú!”',
    completeDialogue: 'Trưởng Làng: “Không ngờ con đã trảm được Ma Tôn Vạn Cốt! Cánh cổng cuối vào Cấm Địa Ma Thú đã mở — Đại Ma Vương đang chờ!”',
    targetMonster: 'ma_ton_van_cot',
    targetCount: 1,
    rewardGold: 5500,
    rewardExp: 8800,
  },

  // === CHƯƠNG 4: CẤM ĐỊA MA THÚ (SIÊU KHÓ — Cấp 45+) ===
  {
    id: 'q14_dai_ma_vuong',
    order: 14,
    chapter: 4,
    mapId: 'cam_dia_ma_thu',
    requiredQuestId: 'q13_ma_ton',
    title: 'NV 14: Trảm ĐẠI MA VƯƠNG (Chương Cuối: Thiên Ma Phá Ấn)',
    description: '[Chương 4 – Trận Chiến Cuối] Khiêu chiến World Boss ĐẠI MA VƯƠNG trong Cấm Địa Ma Thú để tái lập phong ấn ngàn năm!',
    introDialogue: 'Trưởng Làng: “Vận mệnh toàn võ lâm đặt cả lên vai con! Hãy dùng Tứ Đại Linh Bảo, kích hoạt Ngọc Bội Tụ Linh và tiêu diệt Đại Ma Vương!”',
    completeDialogue: 'Trưởng Làng: “Huyền thoại đã ra đời! Đại Ma Vương đã bị tái phong ấn, danh tiếng của con sẽ lưu truyền thiên cổ trong Võ Hiệp Online!”',
    targetMonster: 'dai_ma_vuong',
    targetCount: 1,
    rewardGold: 12000,
    rewardExp: 20000,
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
  key: 'J' | 'K' | 'U' | 'I' | 'O';
  name: string;
  damage: number;
  cooldownMs: number;
  chargeMs?: number;
  mpCost?: number;
  iconPath?: string;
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
    tactical: SkillDefinition;
    ultimate: SkillDefinition;
    finisher: SkillDefinition;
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
  MONSTER_RESPAWN_MS: 4000,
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
      tactical: {
        id: 'tactical',
        key: 'U',
        name: 'Kim Cang Hộ Thể',
        damage: 28,
        cooldownMs: 7000,
        mpCost: 24,
        iconPath: '/assets/skills_v2/icon_tq_u.png',
        range: 160,
        color: '#ffd43b',
      },
      ultimate: {
        id: 'ultimate',
        key: 'I',
        name: 'Địa Liệt Sư Tử Hống',
        damage: 115,
        cooldownMs: 12000,
        mpCost: 42,
        iconPath: '/assets/skills_v2/icon_tq_i.png',
        range: 340,
        color: '#ff922b',
      },
      finisher: {
        id: 'finisher',
        key: 'O',
        name: 'Vạn Vật Quy Nguyên',
        damage: 260,
        cooldownMs: 45000,
        chargeMs: 1800,
        mpCost: 80,
        range: 340,
        color: '#ffd43b',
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
      tactical: {
        id: 'tactical',
        key: 'U',
        name: 'Thuấn Bộ Ảo Ảnh',
        damage: 78,
        cooldownMs: 6500,
        mpCost: 22,
        iconPath: '/assets/skills_v2/icon_pa_u.png',
        range: 460,
        color: '#38d9ff',
      },
      ultimate: {
        id: 'ultimate',
        key: 'I',
        name: 'Vạn Kiếm Quy Tông',
        damage: 44,
        cooldownMs: 12000,
        mpCost: 40,
        iconPath: '/assets/skills_v2/icon_pa_i.png',
        range: 300,
        color: '#51cf66',
      },
      finisher: {
        id: 'finisher',
        key: 'O',
        name: 'Phá Thiên Cực Quang',
        damage: 235,
        cooldownMs: 40000,
        chargeMs: 1100,
        mpCost: 75,
        range: 920,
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
      tactical: {
        id: 'tactical',
        key: 'U',
        name: 'Hỏa Liên Bộc Phát',
        damage: 64,
        cooldownMs: 7000,
        mpCost: 24,
        iconPath: '/assets/skills_v2/icon_hl_u.png',
        range: 230,
        color: '#ff6b2b',
      },
      ultimate: {
        id: 'ultimate',
        key: 'I',
        name: 'Phần Thiên Hỏa Vũ',
        damage: 58,
        cooldownMs: 12000,
        mpCost: 45,
        iconPath: '/assets/skills_v2/icon_hl_i.png',
        range: 360,
        color: '#ff3b5c',
      },
      finisher: {
        id: 'finisher',
        key: 'O',
        name: 'Phần Tâm Tự Bạo',
        damage: 340,
        cooldownMs: 55000,
        chargeMs: 1500,
        mpCost: 60,
        range: 420,
        color: '#ff5722',
      },
    },
  },
};

export const MONSTER_DEFINITIONS: Record<MonsterTypeId, MonsterDefinition> = {
  // === MAP 1: RỪNG LINH THÚ (Dễ — Cấp 1–10) ===
  slime: {
    id: 'slime',
    name: 'Slime (Lv.1)',
    maxHp: 180,
    damage: 6,
    exp: 16,
    gold: 5,
    speed: 48,
    aggroRange: 210,
    attackRange: 56,
    attackCooldownMs: 1400,
    width: 44,
    height: 36,
  },
  soi_rung: {
    id: 'soi_rung',
    name: 'Sói Rừng (Lv.5)',
    maxHp: 420,
    damage: 14,
    exp: 36,
    gold: 12,
    speed: 98,
    aggroRange: 290,
    attackRange: 64,
    attackCooldownMs: 1200,
    width: 64,
    height: 44,
  },
  ma_thu: {
    id: 'ma_thu',
    name: 'Ma Thú (Lv.9)',
    maxHp: 1100,
    damage: 24,
    exp: 85,
    gold: 26,
    speed: 68,
    aggroRange: 340,
    attackRange: 78,
    attackCooldownMs: 1550,
    width: 78,
    height: 82,
  },

  // === MAP 2: THẦN TIÊN ĐẢO (Trung Bình — Cấp 10–25) ===
  tinh_linh_may: {
    id: 'tinh_linh_may',
    name: 'Tinh Linh Mây (Lv.12)',
    maxHp: 1800,
    damage: 34,
    exp: 130,
    gold: 38,
    speed: 88,
    aggroRange: 380,
    attackRange: 280,
    attackCooldownMs: 2200,
    width: 68,
    height: 58,
  },
  ho_ly_tieu: {
    id: 'ho_ly_tieu',
    name: 'Hồ Ly Tiểu (Lv.15)',
    maxHp: 2400,
    damage: 42,
    exp: 165,
    gold: 48,
    speed: 148,
    aggroRange: 340,
    attackRange: 76,
    attackCooldownMs: 1150,
    width: 74,
    height: 62,
  },
  tho_ngoc: {
    id: 'tho_ngoc',
    name: 'Thỏ Ngọc (Lv.18)',
    maxHp: 3200,
    damage: 52,
    exp: 220,
    gold: 62,
    speed: 132,
    aggroRange: 390,
    attackRange: 270,
    attackCooldownMs: 1900,
    width: 66,
    height: 76,
  },
  gau_truc_dao_tac: {
    id: 'gau_truc_dao_tac',
    name: 'Gấu Trúc Đạo Tặc (Lv.20)',
    maxHp: 4200,
    damage: 58,
    exp: 275,
    gold: 78,
    speed: 78,
    aggroRange: 330,
    attackRange: 96,
    attackCooldownMs: 1650,
    width: 92,
    height: 112,
  },
  tien_nu_hoa_dao: {
    id: 'tien_nu_hoa_dao',
    name: 'Tiên Nữ Hoa Đào (Tinh Anh Lv.23)',
    maxHp: 7500,
    damage: 76,
    exp: 480,
    gold: 135,
    speed: 96,
    aggroRange: 440,
    attackRange: 330,
    attackCooldownMs: 2400,
    width: 96,
    height: 124,
  },
  cuu_vi_ho_tien: {
    id: 'cuu_vi_ho_tien',
    name: 'Cửu Vĩ Hồ Tiên (BOSS Lv.25)',
    maxHp: 45000,
    damage: 98,
    exp: 3600,
    gold: 1800,
    speed: 108,
    aggroRange: 640,
    attackRange: 155,
    attackCooldownMs: 1600,
    width: 195,
    height: 265,
  },

  // === MAP 3: CẤM ĐỊA VẠN YÊU (Khó — Cấp 25–45) ===
  huyet_anh_yeu: {
    id: 'huyet_anh_yeu',
    name: 'Huyết Ảnh Yêu (Lv.30)',
    maxHp: 8200,
    damage: 110,
    exp: 540,
    gold: 150,
    speed: 126,
    aggroRange: 430,
    attackRange: 96,
    attackCooldownMs: 1300,
    width: 84,
    height: 68,
  },
  lang_ma_u_anh: {
    id: 'lang_ma_u_anh',
    name: 'Lang Ma U Ảnh (Lv.34)',
    maxHp: 9500,
    damage: 115,
    exp: 640,
    gold: 180,
    speed: 138,
    aggroRange: 380,
    attackRange: 84,
    attackCooldownMs: 1200,
    width: 108,
    height: 82,
  },
  cu_ma_nham_giap: {
    id: 'cu_ma_nham_giap',
    name: 'Cự Ma Nham Giáp (Lv.38)',
    maxHp: 16000,
    damage: 145,
    exp: 980,
    gold: 260,
    speed: 68,
    aggroRange: 360,
    attackRange: 108,
    attackCooldownMs: 1700,
    width: 122,
    height: 172,
  },
  ma_ton_van_cot: {
    id: 'ma_ton_van_cot',
    name: 'Ma Tôn Vạn Cốt (BOSS Lv.45)',
    maxHp: 110000,
    damage: 195,
    exp: 8500,
    gold: 4200,
    speed: 84,
    aggroRange: 680,
    attackRange: 158,
    attackCooldownMs: 1650,
    width: 175,
    height: 295,
  },

  // === MAP 4: CẤM ĐỊA MA THÚ (Siêu Khó — Cấp 45+) ===
  dai_ma_vuong: {
    id: 'dai_ma_vuong',
    name: 'Đại Ma Vương (WORLD BOSS Lv.60)',
    maxHp: 250000,
    damage: 260,
    exp: 18000,
    gold: 9500,
    speed: 78,
    aggroRange: 760,
    attackRange: 158,
    attackCooldownMs: 1750,
    width: 185,
    height: 280,
  },
  hac_sat_ma_ton: {
    id: 'hac_sat_ma_ton',
    name: 'Hắc Sát Ma Tôn (BOSS ĐỆ TỬ Lv.70)',
    maxHp: 380000,
    damage: 310,
    exp: 12000,
    gold: 2500,
    speed: 96,
    aggroRange: 900,
    attackRange: 165,
    attackCooldownMs: 1600,
    width: 175,
    height: 265,
  },

  // === DOANH TRẠI THÍ LUYỆN (4 ẢI KIỂU NGỌC RỒNG ONLINE) ===
  dt_linh_giap: {
    id: 'dt_linh_giap',
    name: 'Lính Gác Thiết Giáp',
    maxHp: 2400,
    damage: 38,
    exp: 220,
    gold: 75,
    speed: 108,
    aggroRange: 440,
    attackRange: 84,
    attackCooldownMs: 1250,
    width: 82,
    height: 112,
  },
  dt_cung_thu: {
    id: 'dt_cung_thu',
    name: 'Cung Thủ Ma Giáo',
    maxHp: 1900,
    damage: 44,
    exp: 240,
    gold: 80,
    speed: 96,
    aggroRange: 540,
    attackRange: 340,
    attackCooldownMs: 1750,
    width: 78,
    height: 108,
  },
  dt_boss_thiet_khoi: {
    id: 'dt_boss_thiet_khoi',
    name: 'Hộ Vệ Thiết Khôi (BOSS Ải 1)',
    maxHp: 26000,
    damage: 85,
    exp: 2200,
    gold: 900,
    speed: 112,
    aggroRange: 680,
    attackRange: 122,
    attackCooldownMs: 1450,
    width: 148,
    height: 188,
  },
  dt_kiem_si: {
    id: 'dt_kiem_si',
    name: 'Kiếm Sĩ Tuần Tra',
    maxHp: 4200,
    damage: 62,
    exp: 360,
    gold: 115,
    speed: 138,
    aggroRange: 460,
    attackRange: 88,
    attackCooldownMs: 1100,
    width: 84,
    height: 114,
  },
  dt_phap_su: {
    id: 'dt_phap_su',
    name: 'Pháp Sư Phù Chú',
    maxHp: 3500,
    damage: 72,
    exp: 390,
    gold: 125,
    speed: 92,
    aggroRange: 560,
    attackRange: 360,
    attackCooldownMs: 1650,
    width: 82,
    height: 118,
  },
  dt_boss_thanh_phong: {
    id: 'dt_boss_thanh_phong',
    name: 'Thống Lĩnh Thanh Phong (BOSS Ải 2)',
    maxHp: 42000,
    damage: 115,
    exp: 3600,
    gold: 1500,
    speed: 152,
    aggroRange: 720,
    attackRange: 136,
    attackCooldownMs: 1300,
    width: 146,
    height: 188,
  },
  dt_thich_khach: {
    id: 'dt_thich_khach',
    name: 'Thích Khách Áo Đen',
    maxHp: 6200,
    damage: 94,
    exp: 520,
    gold: 165,
    speed: 168,
    aggroRange: 500,
    attackRange: 86,
    attackCooldownMs: 950,
    width: 78,
    height: 108,
  },
  dt_boss_anh_sat: {
    id: 'dt_boss_anh_sat',
    name: 'Ảnh Sát Ma Đao (BOSS Ải 3)',
    maxHp: 62000,
    damage: 148,
    exp: 5400,
    gold: 2300,
    speed: 172,
    aggroRange: 740,
    attackRange: 128,
    attackCooldownMs: 1150,
    width: 144,
    height: 186,
  },
  dt_phan_than: {
    id: 'dt_phan_than',
    name: 'Phân Thân Ảnh Sát',
    maxHp: 8500,
    damage: 92,
    exp: 420,
    gold: 120,
    speed: 164,
    aggroRange: 720,
    attackRange: 110,
    attackCooldownMs: 1100,
    width: 120,
    height: 156,
  },
  dt_ve_binh: {
    id: 'dt_ve_binh',
    name: 'Vệ Binh Khổng Lồ',
    maxHp: 11000,
    damage: 125,
    exp: 820,
    gold: 240,
    speed: 88,
    aggroRange: 480,
    attackRange: 116,
    attackCooldownMs: 1550,
    width: 112,
    height: 152,
  },
  dt_boss_chien_than: {
    id: 'dt_boss_chien_than',
    name: 'Chiến Thần Thiết Ma (BOSS CUỐI Ải 4)',
    maxHp: 125000,
    damage: 195,
    exp: 12500,
    gold: 6500,
    speed: 102,
    aggroRange: 820,
    attackRange: 156,
    attackCooldownMs: 1500,
    width: 176,
    height: 232,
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
  eventItems: Record<string, number>;
  bonusEventHp: number;
  bonusEventAtk: number;
  buffAtkUntil?: number;
  shieldUntil?: number;
  lastDoanhTraiDate?: string;
  bestDoanhTraiSec?: number;
  doanhTraiClears?: number;
  combatPower?: number;
  friends?: string[];
  duelOpponentId?: string | null;
  disciple?: DiscipleState | null;
  enhanceLevels?: Partial<Record<EquipSlot, number>>;
  enhanceMaterials?: Partial<Record<EnhanceMaterialId, number>>;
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
  state:
    | 'idle'
    | 'walk'
    | 'chase'
    | 'attack'
    | 'blast'
    | 'skill'
    | 'spin'
    | 'ma_vuc'
    | 'heal'
    | 'blossom_burst'
    | 'tail_sweep'
    | 'fox_clone'
    | 'windup'
    | 'dash_rush'
    | 'jump_slam'
    | 'teleport_strike'
    | 'guard'
    | 'hit'
    | 'dead';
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

export interface DoanhTraiLobbyInfo {
  leaderId: string | null;
  leaderName: string | null;
  members: Array<{ id: string; name: string; classId: MartialClassId; level: number }>;
  activeRun: boolean;
  currentStage: 1 | 2 | 3 | 4;
  stageUnlocked: Record<'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4', boolean>;
  remainingMobs: Record<'dt_map1' | 'dt_map2' | 'dt_map3' | 'dt_map4', number>;
  endsAt: number;
  todayDate: string;
}

export interface LeaderboardEntry {
  name: string;
  classId: MartialClassId;
  level: number;
  bestDoanhTraiSec?: number;
  doanhTraiClears: number;
  combatPower: number;
}

export interface LeaderboardPayload {
  topSpeedrun: LeaderboardEntry[];
  topPower: LeaderboardEntry[];
  todayDate: string;
}

export interface SocialInvitePayload {
  type: 'friend' | 'duel' | 'trade';
  fromId: string;
  fromName: string;
  fromLevel: number;
  fromClass: MartialClassId;
}

export interface TradeSessionView {
  tradeId: string;
  partnerId: string;
  partnerName: string;
  myGold: number;
  myItems: string[];
  myItemIndices: number[];
  myConfirmed: boolean;
  theirGold: number;
  theirItems: string[];
  theirConfirmed: boolean;
}

export interface WorldSnapshot {
  players: PlayerState[];
  monsters: MonsterState[];
  dummies: DummyState[];
  projectiles: ProjectileState[];
  doanhTrai?: DoanhTraiLobbyInfo;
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
  finisherPhase?: 'cast' | 'release';
  allyBonusPct?: number;
  executeBonus?: boolean;
  x: number;
  y: number;
  fromX?: number;
  targetX?: number;
  targetY?: number;
  facing: 1 | -1;
}
