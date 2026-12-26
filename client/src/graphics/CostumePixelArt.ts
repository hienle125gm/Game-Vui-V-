import Phaser from 'phaser';
import { COSTUME_DEFINITIONS } from '@shared/types';

export type CostumePose = 'idle' | 'run1' | 'run2' | 'attack1' | 'attack2' | 'skill' | 'fly';

const BASE_POSES: CostumePose[] = ['idle', 'run1', 'run2', 'attack1', 'attack2', 'skill'];
const FLY_COSTUME_IDS = new Set(['ct_ton_ngo_khong', 'ct_bach_y_kiem_tien', 'ct_tu_la_ma_de']);

export function getCostumeTextureKey(costumeId: string, pose: CostumePose = 'idle'): string {
  return `costume_${costumeId}_${pose}`;
}

export function preloadCostumeAssets(scene: Phaser.Scene): void {
  for (const def of Object.values(COSTUME_DEFINITIONS)) {
    const poses = FLY_COSTUME_IDS.has(def.id) ? [...BASE_POSES, 'fly' as CostumePose] : BASE_POSES;
    for (const pose of poses) {
      const key = getCostumeTextureKey(def.id, pose);
      if (!scene.textures.exists(key)) {
        scene.load.image(key, `/assets/costumes/${def.id}_${pose}.png`);
      }
    }
  }
}

export function generateAllCostumeTextures(_scene: Phaser.Scene): void {
  // All 3 HD costumes (18 poses) are preloaded directly from transparent PNGs via preloadCostumeAssets!
}

export function getCostumePreviewDataUrl(costumeId: string, pose: CostumePose = 'idle'): string {
  const validId = COSTUME_DEFINITIONS[costumeId] ? costumeId : 'ct_kiem_khach';
  return `/assets/costumes/${validId}_${pose}.png`;
}
