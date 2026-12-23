import Phaser from 'phaser';
import { COSTUME_DEFINITIONS } from '@shared/types';

export type CostumePose = 'idle' | 'run1' | 'run2' | 'attack1' | 'attack2' | 'skill';

const ALL_POSES: CostumePose[] = ['idle', 'run1', 'run2', 'attack1', 'attack2', 'skill'];

export function getCostumeTextureKey(costumeId: string, pose: CostumePose = 'idle'): string {
  return `costume_${costumeId}_${pose}`;
}

export function preloadCostumeAssets(scene: Phaser.Scene): void {
  for (const def of Object.values(COSTUME_DEFINITIONS)) {
    for (const pose of ALL_POSES) {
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
