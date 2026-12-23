// Crisp self-contained SVG icons for all 3 martial arts sets (9 pieces) + 5 weapons
// Guaranteed sharp at any DPI, zero broken links.

function svgToDataUrl(innerSvg: string, bg1 = '#1e2c3e', bg2 = '#0f1824', border = '#d4a34b'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="10" fill="url(#bg)" stroke="${border}" stroke-width="2.5"/>
    ${innerSvg}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const ICON_MAP: Record<string, string> = {
  // === BỘ 1: BỘ THANH PHONG (Xanh lá - Trắng) ===
  armor_thanh_phong: svgToDataUrl(
    `
    <path d="M18 18 L26 14 L32 21 L38 14 L46 18 L52 30 L45 34 L43 27 L43 50 L21 50 L21 27 L19 34 L12 30 Z"
          fill="#eef7f2" stroke="#1b4332" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M26 14 L36 33 L32 36 L22 18 Z" fill="#2ecc71" stroke="#1b4332" stroke-width="1.4"/>
    <path d="M38 14 L32 23 L35 27 L42 18 Z" fill="#2ecc71" stroke="#1b4332" stroke-width="1.4"/>
    <rect x="20" y="34" width="24" height="5.5" rx="2" fill="#1e8449" stroke="#1b4332" stroke-width="1.6"/>
    <circle cx="32" cy="36.8" r="3.5" fill="#63e6be" stroke="#1b4332" stroke-width="1.4"/>
    <path d="M29 40 L35 40 L33.5 51 L30.5 51 Z" fill="#2ecc71" stroke="#1b4332" stroke-width="1.2"/>
    `,
    '#143326',
    '#0a1c15',
    '#63e6be'
  ),
  pants_thanh_phong: svgToDataUrl(
    `
    <rect x="19" y="13" width="26" height="6" rx="2" fill="#2ecc71" stroke="#1b4332" stroke-width="2"/>
    <path d="M20 19 L44 19 L47 50 L36 50 L32 31 L28 50 L17 50 Z"
          fill="#eef7f2" stroke="#1b4332" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 44 L29 44 L28 50 L17 50 Z" fill="#1e8449"/>
    <path d="M35 44 L46 44 L47 50 L36 50 Z" fill="#1e8449"/>
    <circle cx="32" cy="16" r="2.5" fill="#a8f5d2"/>
    `,
    '#143326',
    '#0a1c15',
    '#63e6be'
  ),
  head_thanh_phong: svgToDataUrl(
    `
    <path d="M12 31 Q32 22 52 31 L50 38 Q32 30 14 38 Z" fill="#2ecc71" stroke="#1b4332" stroke-width="2.2"/>
    <path d="M46 34 Q55 40 50 52 Q45 47 43 38 Z" fill="#63e6be" stroke="#1b4332" stroke-width="1.8"/>
    <path d="M42 35 Q47 44 41 53 Q37 46 39 36 Z" fill="#2ecc71" stroke="#1b4332" stroke-width="1.8"/>
    <circle cx="32" cy="30" r="4.5" fill="#eef7f2" stroke="#1b4332" stroke-width="1.8"/>
    <circle cx="32" cy="30" r="2" fill="#2ecc71"/>
    `,
    '#143326',
    '#0a1c15',
    '#63e6be'
  ),

  // === BỘ 2: BỘ HỎA MA (Đen - Đỏ rực lửa) ===
  armor_hoa_ma: svgToDataUrl(
    `
    <path d="M15 20 L25 14 L32 19 L39 14 L49 20 L54 29 L46 34 L44 27 L44 50 L20 50 L20 27 L18 34 L10 29 Z"
          fill="#2d171c" stroke="#14080a" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 22 Q10 12 18 15 Q16 20 21 22 Z" fill="#ff591c"/>
    <path d="M52 22 Q54 12 46 15 Q48 20 43 22 Z" fill="#ff591c"/>
    <path d="M23 22 L41 22 L39 36 L25 36 Z" fill="#7a161e" stroke="#ff6b2b" stroke-width="1.4"/>
    <circle cx="32" cy="29" r="5" fill="#ff6b2b"/>
    <circle cx="32" cy="29" r="2.5" fill="#fff3bf"/>
    <rect x="20" y="38" width="24" height="5" rx="1.5" fill="#4a151b" stroke="#ff4d1f" stroke-width="1.4"/>
    `,
    '#361216',
    '#170709',
    '#ff595e'
  ),
  pants_hoa_ma: svgToDataUrl(
    `
    <rect x="19" y="13" width="26" height="6" rx="2" fill="#2d171c" stroke="#ff4d1f" stroke-width="1.8"/>
    <path d="M20 19 L44 19 L48 50 L36 50 L32 31 L28 50 L16 50 Z"
          fill="#7a161e" stroke="#1a090c" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M17 41 L29 41 L28 50 L16 50 Z" fill="#2d171c" stroke="#ff6b2b" stroke-width="1.3"/>
    <path d="M35 41 L47 41 L48 50 L36 50 Z" fill="#2d171c" stroke="#ff6b2b" stroke-width="1.3"/>
    <polygon points="32,20 36,30 32,37 28,30" fill="#2d171c" stroke="#ff6b2b" stroke-width="1.2"/>
    `,
    '#361216',
    '#170709',
    '#ff595e'
  ),
  head_hoa_ma: svgToDataUrl(
    `
    <path d="M16 44 Q32 36 48 44" fill="none" stroke="#2d171c" stroke-width="5" stroke-linecap="round"/>
    <path d="M22 41 Q10 28 16 12 Q25 22 28 38 Z" fill="#ff4d1f" stroke="#1a090c" stroke-width="2"/>
    <path d="M42 41 Q54 28 48 12 Q39 22 36 38 Z" fill="#ff4d1f" stroke="#1a090c" stroke-width="2"/>
    <path d="M18 18 Q15 26 21 34" fill="none" stroke="#ffd43b" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M46 18 Q49 26 43 34" fill="none" stroke="#ffd43b" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="32" cy="40" r="4" fill="#ff8c24" stroke="#1a090c" stroke-width="1.6"/>
    `,
    '#361216',
    '#170709',
    '#ff595e'
  ),

  // === BỘ 3: BỘ THẦN LONG (Vàng kim - Xanh dương) ===
  armor_than_long: svgToDataUrl(
    `
    <path d="M14 19 L25 13 L32 19 L39 13 L50 19 L55 29 L46 34 L44 26 L44 50 L20 50 L20 26 L18 34 L9 29 Z"
          fill="#f5b82e" stroke="#4a2e00" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M23 22 L41 22 L39 36 L25 36 Z" fill="#ffe066" stroke="#8a5a00" stroke-width="1.5"/>
    <rect x="20" y="36" width="24" height="5.5" rx="2" fill="#1e4794" stroke="#4a2e00" stroke-width="1.6"/>
    <circle cx="32" cy="38.8" r="3.8" fill="#38d9ff" stroke="#4a2e00" stroke-width="1.5"/>
    <polygon points="26,42 38,42 32,53" fill="#ffd43b" stroke="#4a2e00" stroke-width="1.6"/>
    `,
    '#2e240d',
    '#141006',
    '#ffd43b'
  ),
  pants_than_long: svgToDataUrl(
    `
    <rect x="19" y="13" width="26" height="6" rx="2" fill="#f5b82e" stroke="#4a2e00" stroke-width="2"/>
    <path d="M20 19 L44 19 L47 50 L36 50 L32 31 L28 50 L17 50 Z"
          fill="#1e4794" stroke="#0d1e42" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="23" cy="36" rx="4.5" ry="5.5" fill="#ffd43b" stroke="#4a2e00" stroke-width="1.6"/>
    <ellipse cx="41" cy="36" rx="4.5" ry="5.5" fill="#ffd43b" stroke="#4a2e00" stroke-width="1.6"/>
    <rect x="17" y="45" width="11" height="5" fill="#f5b82e"/>
    <rect x="36" y="45" width="11" height="5" fill="#f5b82e"/>
    `,
    '#2e240d',
    '#141006',
    '#ffd43b'
  ),
  head_than_long: svgToDataUrl(
    `
    <path d="M14 42 Q12 22 20 14 Q22 24 27 30 L32 18 L37 30 Q42 24 44 14 Q52 22 50 42 Q32 48 14 42 Z"
          fill="#f5b82e" stroke="#4a2e00" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 39 Q32 44 46 39" fill="none" stroke="#fff099" stroke-width="2.5"/>
    <ellipse cx="32" cy="35" rx="5" ry="6.5" fill="#38d9ff" stroke="#4a2e00" stroke-width="1.8"/>
    <circle cx="30.5" cy="33" r="1.8" fill="#ffffff"/>
    `,
    '#2e240d',
    '#141006',
    '#ffd43b'
  ),

  // === 5 VŨ KHÍ (KIẾM / ĐAO) ===
  sword_thanh_phong: svgToDataUrl(
    `
    <path d="M16 48 L48 12 L52 16 L22 50 Z" fill="#66f0ff" stroke="#0b4f5c" stroke-width="2"/>
    <line x1="22" y1="45" x2="49" y2="15" stroke="#ffffff" stroke-width="2"/>
    <line x1="14" y1="40" x2="26" y2="52" stroke="#ffd43b" stroke-width="4" stroke-linecap="round"/>
    <line x1="12" y1="54" x2="19" y2="47" stroke="#20c997" stroke-width="4.5" stroke-linecap="round"/>
    `,
    '#102c36',
    '#08181f',
    '#38d9ff'
  ),
  sword_huyet_long: svgToDataUrl(
    `
    <path d="M16 48 Q30 24 52 12 Q46 30 22 50 Z" fill="#ff4d4f" stroke="#5c0a0a" stroke-width="2"/>
    <path d="M22 45 Q34 28 49 16" fill="none" stroke="#ffd43b" stroke-width="2.2"/>
    <line x1="14" y1="40" x2="26" y2="52" stroke="#ffd43b" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="11" y1="54" x2="19" y2="47" stroke="#7a161e" stroke-width="5" stroke-linecap="round"/>
    `,
    '#331012',
    '#170607',
    '#ff4d4f'
  ),
  sword_thien_loi: svgToDataUrl(
    `
    <path d="M15 48 L49 11 L53 16 L22 50 Z" fill="#ffd43b" stroke="#664400" stroke-width="2"/>
    <polyline points="24,42 33,34 30,31 46,16" fill="none" stroke="#ffffff" stroke-width="2.5"/>
    <line x1="13" y1="39" x2="27" y2="53" stroke="#f08c00" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="11" y1="54" x2="19" y2="47" stroke="#1e4794" stroke-width="5" stroke-linecap="round"/>
    `,
    '#2e230c',
    '#140f05',
    '#ffd43b'
  ),
  sword_than_long: svgToDataUrl(
    `
    <path d="M15 49 L50 10 L55 15 L23 51 Z" fill="#ffe066" stroke="#5c3b00" stroke-width="2.2"/>
    <line x1="21" y1="45" x2="51" y2="13" stroke="#ffffff" stroke-width="2.5"/>
    <circle cx="20" cy="46" r="4.5" fill="#38d9ff" stroke="#5c3b00" stroke-width="1.6"/>
    <line x1="12" y1="38" x2="28" y2="54" stroke="#f5b82e" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="10" y1="55" x2="18" y2="48" stroke="#1e4794" stroke-width="5" stroke-linecap="round"/>
    `,
    '#2b220b',
    '#120e04',
    '#ffe066'
  ),
  sword_hoa_ma: svgToDataUrl(
    `
    <path d="M16 48 Q28 20 53 10 Q48 34 23 51 Z" fill="#ff3b1f" stroke="#2b0808" stroke-width="2.3"/>
    <path d="M22 45 Q34 25 49 14" fill="none" stroke="#ffe066" stroke-width="2.6"/>
    <line x1="13" y1="39" x2="27" y2="53" stroke="#ff8c24" stroke-width="5" stroke-linecap="round"/>
    <line x1="10" y1="55" x2="18" y2="48" stroke="#2d171c" stroke-width="5.5" stroke-linecap="round"/>
    `,
    '#361113',
    '#140607',
    '#ff595e'
  ),
};

// Icons for the 3 sets are cropped 1:1 from the user's own design sheet (public/assets/icons/*.png)
const SET_ICON_IDS = new Set([
  'armor_tien_phong', 'pants_tien_phong', 'head_tien_phong',
  'armor_hoa_ma', 'pants_hoa_ma', 'head_hoa_ma',
  'armor_than_long', 'pants_than_long', 'head_than_long',
]);

export function getEquipmentIconUrl(itemId: string): string {
  if (SET_ICON_IDS.has(itemId)) return `/assets/icons/${itemId}.png`;
  return ICON_MAP[itemId] || ICON_MAP.sword_thanh_phong;
}
