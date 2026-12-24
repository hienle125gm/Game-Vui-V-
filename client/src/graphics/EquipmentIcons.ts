import { EQUIPMENT_DEFINITIONS } from '@shared/types';

export function getEquipmentIconUrl(itemId: string): string {
  const def = EQUIPMENT_DEFINITIONS[itemId];
  if (def?.iconPath) {
    return def.iconPath;
  }
  return '/assets/gear/tq_t1_armor.png';
}
