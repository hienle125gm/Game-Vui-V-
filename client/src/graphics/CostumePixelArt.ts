import Phaser from 'phaser';
import { COSTUME_DEFINITIONS } from '@shared/types';

export type CostumePose = 'idle' | 'run1' | 'run2' | 'punch' | 'blast' | 'fly';

interface CostumePalette {
  hair: string;
  hairLight: string;
  skin: string;
  skinShade: string;
  tunic: string;
  tunicDark: string;
  undershirt: string;
  belt: string;
  pants: string;
  boots: string;
  aura: string;
  accessory: 'headband' | 'goku_spiky' | 'silver_long' | 'demon_horns' | 'ssj_crown';
}

const COSTUME_PALETTES: Record<string, CostumePalette> = {
  ct_tieu_hiep: {
    hair: '#1f2937',
    hairLight: '#4b5563',
    skin: '#ffd6b0',
    skinShade: '#e5a97c',
    tunic: '#2563eb',
    tunicDark: '#1d4ed8',
    undershirt: '#f8fafc',
    belt: '#69db7c',
    pants: '#1e293b',
    boots: '#0f172a',
    aura: '#69db7c',
    accessory: 'headband',
  },
  ct_ngo_khong: {
    // Inspired by Đào Quân's NRO video: spiky black hair, classic orange gi, blue undershirt/belt/boots, blue Kamehameha!
    hair: '#141418',
    hairLight: '#333645',
    skin: '#ffd2a6',
    skinShade: '#e3a273',
    tunic: '#f97316',
    tunicDark: '#c2410c',
    undershirt: '#1d4ed8',
    belt: '#1e40af',
    pants: '#ea580c',
    boots: '#1e3a8a',
    aura: '#38d9ff',
    accessory: 'goku_spiky',
  },
  ct_bach_kiem: {
    hair: '#f1f5f9',
    hairLight: '#ffffff',
    skin: '#ffe2c6',
    skinShade: '#e8b68c',
    tunic: '#e2e8f0',
    tunicDark: '#94a3b8',
    undershirt: '#0d9488',
    belt: '#2dd4bf',
    pants: '#cbd5e1',
    boots: '#0f766e',
    aura: '#63e6be',
    accessory: 'silver_long',
  },
  ct_huyet_ma: {
    hair: '#2a0f14',
    hairLight: '#ef4444',
    skin: '#f5c7a3',
    skinShade: '#d4946a',
    tunic: '#271216',
    tunicDark: '#14080a',
    undershirt: '#b91c1c',
    belt: '#f97316',
    pants: '#7f1d1d',
    boots: '#1c0b0e',
    aura: '#ff4d1f',
    accessory: 'demon_horns',
  },
  ct_hoang_kim_than: {
    hair: '#facc15',
    hairLight: '#fef08a',
    skin: '#ffd9b3',
    skinShade: '#e5a97c',
    tunic: '#eab308',
    tunicDark: '#a16207',
    undershirt: '#1d4ed8',
    belt: '#38d9ff',
    pants: '#1e40af',
    boots: '#ca8a04',
    aura: '#ffe066',
    accessory: 'ssj_crown',
  },
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawCostumeFrame(costumeId: string, pose: CostumePose): HTMLCanvasElement {
  const p = COSTUME_PALETTES[costumeId] || COSTUME_PALETTES.ct_ngo_khong;
  const base = document.createElement('canvas');
  base.width = 32;
  base.height = 38;
  const ctx = base.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const outline = '#121016';
  const bob = pose === 'run1' ? -1 : pose === 'fly' ? -3 : 0;
  const lean = pose === 'punch' || pose === 'blast' || pose === 'fly' ? 2 : pose === 'run1' || pose === 'run2' ? 1 : 0;

  // Outline silhouette helper & legs
  if (pose === 'run1') {
    px(ctx, 8, 27 + bob, 4, 6, p.pants);
    px(ctx, 7, 32 + bob, 5, 3, p.boots);
    px(ctx, 16, 25 + bob, 4, 6, p.pants);
    px(ctx, 17, 30 + bob, 5, 3, p.boots);
  } else if (pose === 'run2') {
    px(ctx, 11, 27 + bob, 4, 6, p.pants);
    px(ctx, 11, 32 + bob, 5, 3, p.boots);
    px(ctx, 14, 26 + bob, 4, 6, p.pants);
    px(ctx, 14, 31 + bob, 5, 3, p.boots);
  } else if (pose === 'fly') {
    px(ctx, 6, 25 + bob, 7, 4, p.pants);
    px(ctx, 3, 26 + bob, 4, 3, p.boots);
    px(ctx, 11, 27 + bob, 6, 4, p.pants);
    px(ctx, 8, 29 + bob, 4, 3, p.boots);
  } else {
    px(ctx, 10, 27 + bob, 4, 6, p.pants);
    px(ctx, 9, 32 + bob, 5, 3, p.boots);
    px(ctx, 16, 27 + bob, 4, 6, p.pants);
    px(ctx, 16, 32 + bob, 5, 3, p.boots);
  }

  // Flowing back ribbon / aura cape
  px(ctx, 4, 18 + bob, 6, 2, p.belt);
  px(ctx, 2, 20 + bob, 4, 2, p.aura);

  // Torso (Martial Arts Gi / Armor)
  px(ctx, 9 + lean, 17 + bob, 12, 11, outline);
  px(ctx, 10 + lean, 18 + bob, 10, 9, p.tunic);
  px(ctx, 10 + lean, 18 + bob, 3, 9, p.tunicDark);
  // Undershirt V-neck
  px(ctx, 13 + lean, 18 + bob, 4, 4, p.undershirt);
  // Belt / Sash
  px(ctx, 10 + lean, 24 + bob, 10, 2, p.belt);
  px(ctx, 13 + lean, 26 + bob, 3, 2, p.belt);

  // Back arm
  px(ctx, 7 + lean, 19 + bob, 3, 6, p.undershirt);
  px(ctx, 7 + lean, 24 + bob, 3, 2, p.skin);

  // Head
  px(ctx, 9 + lean, 7 + bob, 12, 11, outline);
  px(ctx, 10 + lean, 8 + bob, 10, 9, p.skin);
  px(ctx, 10 + lean, 15 + bob, 10, 2, p.skinShade);

  // Hair & Costume Accessories
  px(ctx, 9 + lean, 5 + bob, 12, 5, p.hair);
  px(ctx, 7 + lean, 7 + bob, 3, 5, p.hair);
  if (p.accessory === 'goku_spiky' || p.accessory === 'ssj_crown') {
    // Tall spiky hair
    px(ctx, 8 + lean, 2 + bob, 4, 4, p.hair);
    px(ctx, 13 + lean, 1 + bob, 4, 5, p.hair);
    px(ctx, 18 + lean, 3 + bob, 4, 4, p.hair);
    px(ctx, 14 + lean, 2 + bob, 2, 3, p.hairLight);
    if (p.accessory === 'ssj_crown') {
      px(ctx, 10 + lean, 7 + bob, 10, 2, '#f59f00');
      px(ctx, 14 + lean, 6 + bob, 2, 3, '#38d9ff');
    }
  } else if (p.accessory === 'demon_horns') {
    px(ctx, 8 + lean, 1 + bob, 3, 5, '#ff4d1f');
    px(ctx, 9 + lean, 1 + bob, 1, 2, '#ffd43b');
    px(ctx, 19 + lean, 1 + bob, 3, 5, '#ff4d1f');
    px(ctx, 20 + lean, 1 + bob, 1, 2, '#ffd43b');
  } else if (p.accessory === 'silver_long') {
    px(ctx, 6 + lean, 9 + bob, 4, 10, p.hair);
    px(ctx, 10 + lean, 7 + bob, 10, 2, '#2dd4bf');
    px(ctx, 12 + lean, 3 + bob, 6, 3, p.hairLight);
  } else {
    px(ctx, 10 + lean, 7 + bob, 10, 2, p.belt);
    px(ctx, 11 + lean, 4 + bob, 7, 2, p.hairLight);
  }

  // Expressive anime eyes (facing right)
  px(ctx, 13 + lean, 11 + bob, 2, 3, '#ffffff');
  px(ctx, 14 + lean, 12 + bob, 1, 2, '#111111');
  px(ctx, 17 + lean, 11 + bob, 2, 3, '#ffffff');
  px(ctx, 18 + lean, 12 + bob, 1, 2, '#111111');
  // Determined brows
  px(ctx, 12 + lean, 10 + bob, 3, 1, outline);
  px(ctx, 17 + lean, 10 + bob, 3, 1, outline);

  // Front arm & combat poses
  if (pose === 'punch') {
    px(ctx, 18 + lean, 19 + bob, 7, 4, p.skin);
    px(ctx, 18 + lean, 19 + bob, 3, 4, p.undershirt);
    px(ctx, 24 + lean, 18 + bob, 5, 6, p.aura);
    px(ctx, 25 + lean, 19 + bob, 3, 4, '#ffffff');
  } else if (pose === 'blast') {
    // Two-handed Kamehameha / energy sphere charge!
    px(ctx, 17 + lean, 19 + bob, 6, 4, p.skin);
    px(ctx, 21 + lean, 16 + bob, 8, 9, p.aura);
    px(ctx, 23 + lean, 18 + bob, 4, 5, '#ffffff');
  } else if (pose === 'fly') {
    px(ctx, 18 + lean, 18 + bob, 6, 3, p.undershirt);
    px(ctx, 23 + lean, 18 + bob, 3, 3, p.skin);
  } else {
    px(ctx, 18 + lean, 19 + bob, 4, 5, p.undershirt);
    px(ctx, 19 + lean, 23 + bob, 3, 3, p.skin);
  }

  // Scale 3x with crisp nearest-neighbor pixel art!
  const out = document.createElement('canvas');
  out.width = base.width * 3;
  out.height = base.height * 3;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(base, 0, 0, out.width, out.height);
  return out;
}

const POSES: CostumePose[] = ['idle', 'run1', 'run2', 'punch', 'blast', 'fly'];
const previewCache = new Map<string, string>();

export function generateAllCostumeTextures(scene: Phaser.Scene): void {
  for (const cid of Object.keys(COSTUME_DEFINITIONS)) {
    for (const pose of POSES) {
      const key = `${cid}_${pose}`;
      if (scene.textures.exists(key)) continue;
      scene.textures.addCanvas(key, drawCostumeFrame(cid, pose));
    }
  }
}

export function getCostumePreviewDataUrl(costumeId: string, pose: CostumePose = 'idle'): string {
  const key = `${costumeId}_${pose}`;
  const cached = previewCache.get(key);
  if (cached) return cached;
  const url = drawCostumeFrame(costumeId, pose).toDataURL();
  previewCache.set(key, url);
  return url;
}
