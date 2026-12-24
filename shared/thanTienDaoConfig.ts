import { MonsterTypeId, QUEST_DEFINITIONS } from './types';

export interface ThanTienDaoZone {
  id: 'ben_may' | 'dong_co' | 'cau_anh_dao' | 'dinh_nguyet_que' | 'dien_cuu_vi';
  name: string;
  startX: number;
  endX: number;
  safeZone: boolean;
}

export interface ThanTienDaoDropEntry {
  itemId: string;
  itemName: string;
  chance: number; // 0..1
  goldValue: number;
}

export interface ThanTienDaoSpawnPoint {
  type: MonsterTypeId;
  x: number;
  y?: number;
  zone: ThanTienDaoZone['id'];
}

export const THAN_TIEN_DAO_CONFIG = {
  MAP_ID: 'map_thien_tien_dao' as const,
  MAP_NAME: 'Thần Tiên Đảo',
  WIDTH: 5200,
  SAFE_ZONE_MAX_X: 680,
  BOSS_ARENA_START_X: 3960,
  SPAWN_X: 220,
  PORTAL_TO_VILLAGE_X: 110,
  VILLAGE_SKY_PORTAL_Y: 185,

  ZONES: [
    { id: 'ben_may', name: 'Bến Mây (An Toàn)', startX: 0, endX: 680, safeZone: true },
    { id: 'dong_co', name: 'Đồng Cỏ Bồng Bềnh', startX: 680, endX: 1760, safeZone: false },
    { id: 'cau_anh_dao', name: 'Cầu Hoa Anh Đào', startX: 1760, endX: 2920, safeZone: false },
    { id: 'dinh_nguyet_que', name: 'Đình Nguyệt Quế', startX: 2920, endX: 3960, safeZone: false },
    { id: 'dien_cuu_vi', name: 'Điện Cửu Vĩ (Boss)', startX: 3960, endX: 5200, safeZone: false },
  ] as ThanTienDaoZone[],

  NPCS: {
    TIEN_DONG_X: 270,
    LUCKY_CAT_X: 385,
    THO_REN_MAY_X: 500,
    CHEST_MAY_X: 595,
    BA_CHU_DAO_VIEN_X: 3060,
    DAO_SI_TRONG_DEN_X: 3840,
  },

  PLATFORMS: [
    { x: 960, y: 382, width: 190 },
    { x: 1470, y: 342, width: 180 },
    { x: 2260, y: 368, width: 200 },
    { x: 2660, y: 332, width: 170 },
    { x: 3420, y: 360, width: 190 },
  ],

  SPAWNS: [
    // Khu B — Đồng Cỏ Bồng Bềnh (3 Tinh Linh Mây + 3 Hồ Ly Tiểu)
    { type: 'tinh_linh_may', x: 890, y: 348, zone: 'dong_co' },
    { type: 'tinh_linh_may', x: 1240, y: 332, zone: 'dong_co' },
    { type: 'tinh_linh_may', x: 1580, y: 345, zone: 'dong_co' },
    { type: 'ho_ly_tieu', x: 980, zone: 'dong_co' },
    { type: 'ho_ly_tieu', x: 1340, zone: 'dong_co' },
    { type: 'ho_ly_tieu', x: 1640, zone: 'dong_co' },

    // Khu C — Cầu Hoa Anh Đào (3 Gấu Trúc Đạo Tặc + 3 Thỏ Ngọc)
    { type: 'gau_truc_dao_tac', x: 1960, zone: 'cau_anh_dao' },
    { type: 'gau_truc_dao_tac', x: 2340, zone: 'cau_anh_dao' },
    { type: 'gau_truc_dao_tac', x: 2720, zone: 'cau_anh_dao' },
    { type: 'tho_ngoc', x: 2120, zone: 'cau_anh_dao' },
    { type: 'tho_ngoc', x: 2510, zone: 'cau_anh_dao' },
    { type: 'tho_ngoc', x: 2830, zone: 'cau_anh_dao' },

    // Khu D — Đình Nguyệt Quế (2 Tiên Nữ Hoa Đào Elite + 2 hỗ trợ)
    { type: 'tien_nu_hoa_dao', x: 3320, y: 336, zone: 'dinh_nguyet_que' },
    { type: 'tien_nu_hoa_dao', x: 3640, y: 330, zone: 'dinh_nguyet_que' },
    { type: 'ho_ly_tieu', x: 3460, zone: 'dinh_nguyet_que' },
    { type: 'tho_ngoc', x: 3740, zone: 'dinh_nguyet_que' },

    // Khu E — Điện Cửu Vĩ (Boss Cửu Vĩ Hồ Tiên)
    { type: 'cuu_vi_ho_tien', x: 4680, zone: 'dien_cuu_vi' },
  ] as ThanTienDaoSpawnPoint[],

  DROPS: {
    tinh_linh_may: { itemId: 'mat_long_may', itemName: 'Lông Mây', chance: 0.48, goldValue: 22 },
    ho_ly_tieu: { itemId: 'mat_duoi_ho_ly', itemName: 'Đuôi Hồ Ly', chance: 0.45, goldValue: 28 },
    gau_truc_dao_tac: { itemId: 'mat_tre_linh', itemName: 'Tre Linh', chance: 0.42, goldValue: 35 },
    tho_ngoc: { itemId: 'mat_ngoc_trang', itemName: 'Ngọc Trăng', chance: 0.4, goldValue: 40 },
    tien_nu_hoa_dao: { itemId: 'mat_canh_dao_tien', itemName: 'Cánh Đào Tiên', chance: 0.55, goldValue: 75 },
    cuu_vi_ho_tien: { itemId: 'mat_ho_hoa_tinh_thach', itemName: 'Hồ Hỏa Tinh Thạch', chance: 1.0, goldValue: 450 },
  } as Partial<Record<MonsterTypeId, ThanTienDaoDropEntry>>,

  BOSS_PHASES: {
    PHASE_2_HP_RATIO: 0.65,
    PHASE_3_HP_RATIO: 0.3,
    BLOSSOM_WARNING_MS: 850,
    BLOSSOM_DAMAGE: 62,
    TAIL_SWEEP_DAMAGE: 54,
    FOX_FIRE_DAMAGE: 46,
    CLONE_BURST_DAMAGE: 72,
  },
};

export const THAN_TIEN_DAO_QUESTS = QUEST_DEFINITIONS.filter((q) => q.mapId === 'map_thien_tien_dao');
