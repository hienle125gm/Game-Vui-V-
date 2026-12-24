import Phaser from 'phaser';
import { MartialClassId, SkillType } from '@shared/types';

function createSmoothCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [canvas, ctx];
}

export function getPortraitDataUrl(classId: MartialClassId): string {
  return `/assets/char_${classId}.png`;
}

export function getSkillIconDataUrl(classId: MartialClassId, skill: SkillType): string {
  return `/assets/skill_${classId}_${skill}.png`;
}

export function preloadGameAssets(scene: Phaser.Scene): void {
  scene.load.image('bg_forest', '/assets/bg_forest.jpg');
  scene.load.image('bg_village', '/assets/bg_village.jpg');
  scene.load.image('bg_van_yeu', '/assets/maps/map_cam_dia_van_yeu.jpg');
  scene.load.image('bg_cam_dia_ma_thu', '/assets/maps/map_cam_dia_ma_thu.png');
  scene.load.image('bg_thien_tien_dao', '/assets/maps/map_thien_tien_dao.jpg');

  scene.load.image('mob_lang_ma_u_anh', '/assets/vanyeu/mob_lang_ma_u_anh.png');
  scene.load.image('mob_cu_ma_nham_giap', '/assets/vanyeu/mob_cu_ma_nham_giap.png');
  scene.load.image('boss_ma_ton_van_cot', '/assets/vanyeu/boss_ma_ton_van_cot.png');

  // Thần Tiên Đảo — 5 HD Monsters + Boss Cửu Vĩ Hồ Tiên (+ 4-Pose Living Wixel Sheets!)
  scene.load.image('mob_tinh_linh_may', '/assets/thantiendao/mob_tinh_linh_may.png');
  scene.load.image('mob_ho_ly_tieu', '/assets/thantiendao/mob_ho_ly_tieu.png');
  scene.load.image('mob_gau_truc_dao_tac', '/assets/thantiendao/mob_gau_truc_dao_tac.png');
  scene.load.image('mob_tho_ngoc', '/assets/thantiendao/mob_tho_ngoc.png');
  scene.load.image('mob_tien_nu_hoa_dao', '/assets/thantiendao/mob_tien_nu_hoa_dao.png');
  scene.load.image('boss_cuu_vi_ho_tien', '/assets/thantiendao/boss_cuu_vi_ho_tien.png');

  scene.load.spritesheet('wixel_sheet_ho_ly_tieu', '/assets/thantiendao/sheet_ho_ly_tieu.png', {
    frameWidth: 260,
    frameHeight: 220,
  });
  scene.load.spritesheet('wixel_sheet_gau_truc_dao_tac', '/assets/thantiendao/sheet_gau_truc_dao_tac.png', {
    frameWidth: 320,
    frameHeight: 260,
  });
  scene.load.spritesheet('wixel_sheet_tho_ngoc', '/assets/thantiendao/sheet_tho_ngoc.png', {
    frameWidth: 280,
    frameHeight: 220,
  });
  scene.load.spritesheet('wixel_sheet_cuu_vi_ho_tien', '/assets/thantiendao/sheet_cuu_vi_ho_tien.png', {
    frameWidth: 380,
    frameHeight: 340,
  });

  // Wixel AI Studio HD Combat, Hurt, Stun & Skill VFX Pack
  scene.load.image('vfx_hit_spark_hd', '/assets/vfx/vfx_hit_spark_hd.png');
  scene.load.image('vfx_player_hurt_hd', '/assets/vfx/vfx_player_hurt_hd.png');
  scene.load.image('vfx_crit_burst_hd', '/assets/vfx/vfx_crit_burst_hd.png');
  scene.load.image('vfx_stun_stars_hd', '/assets/vfx/vfx_stun_stars_hd.png');
  scene.load.image('vfx_fox_fire_hd', '/assets/vfx/vfx_fox_fire_hd.png');
  scene.load.image('vfx_moon_orb_hd', '/assets/vfx/vfx_moon_orb_hd.png');
  scene.load.image('vfx_heal_aura_hd', '/assets/vfx/vfx_heal_aura_hd.png');
  scene.load.image('vfx_wind_orb_hd', '/assets/vfx/vfx_wind_orb_hd.png');

  scene.load.spritesheet('boss_dai_ma_vuong_sheet', '/assets/boss/boss_dai_ma_vuong_sheet.png', {
    frameWidth: 640,
    frameHeight: 360,
  });
  scene.load.image('vfx_boss_demon_beam', '/assets/boss/vfx_boss_demon_beam.png');

  scene.load.image('char_thiet_quyen', '/assets/char_thiet_quyen.png');
  scene.load.image('char_phong_anh', '/assets/char_phong_anh.png');
  scene.load.image('char_hoa_linh', '/assets/char_hoa_linh.png');

  scene.load.image('outfit_than_long', '/assets/outfit_than_long.png');
  scene.load.image('outfit_hoa_ma', '/assets/outfit_hoa_ma.png');
  scene.load.image('outfit_tien_phong', '/assets/outfit_tien_phong.png');

  scene.load.image('mob_slime', '/assets/mob_slime.png');
  scene.load.image('mob_soi_rung', '/assets/mob_soi_rung.png');
  scene.load.image('mob_ma_thu', '/assets/mob_ma_thu.png');

  scene.load.image('npc_quest', '/assets/npc-quest.png');
  scene.load.image('npc_shop', '/assets/npc-shop.png');
  scene.load.image('npc_master', '/assets/npc-master.png');
  scene.load.image('prop_dummy', '/assets/dummy.png');
  scene.load.image('prop_chest', '/assets/chest.png');

  // 15 Exact Character Evolution Stages (Base Character Lock: Tier 0 shirtless -> Tier 1..4 gear!)
  const classes: MartialClassId[] = ['thiet_quyen', 'phong_anh', 'hoa_linh'];
  for (const cls of classes) {
    for (let t = 0; t <= 4; t++) {
      scene.load.image(`stage_${cls}_t${t}`, `/assets/stages/${cls}_t${t}.png`);
    }
  }

  // 30 Exact Class Skill VFX sprites (3 classes x 2 skills x Lv.1..5)
  const skills: SkillType[] = ['punch', 'blast'];
  for (const cls of classes) {
    for (const sk of skills) {
      for (let lv = 1; lv <= 5; lv++) {
        scene.load.image(`skillfx_${cls}_${sk}_lv${lv}`, `/assets/skills/${cls}_${sk}_lv${lv}.png`);
      }
    }
  }
}

export function generateAllGameTextures(scene: Phaser.Scene): void {
  // 1. Soft radial glow particle (for embers, wind wisps, sparks, light motes)
  if (!scene.textures.exists('spark_px')) {
    const [c, ctx] = createSmoothCanvas(32, 32);
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    scene.textures.addCanvas('spark_px', c);
  }

  // 2. Soft ground shadow ellipse
  if (!scene.textures.exists('shadow_ellipse')) {
    const [c, ctx] = createSmoothCanvas(96, 28);
    const g = ctx.createRadialGradient(48, 14, 4, 48, 14, 44);
    g.addColorStop(0, 'rgba(0,0,0,0.48)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(48, 14, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('shadow_ellipse', c);
  }

  // 3. Painted mossy wooden/grassy elevated platform
  if (!scene.textures.exists('platform_tile')) {
    const [c, ctx] = createSmoothCanvas(180, 36);
    // Stone/earth base with rounded edges
    const rockGrad = ctx.createLinearGradient(0, 10, 0, 34);
    rockGrad.addColorStop(0, '#6e5239');
    rockGrad.addColorStop(1, '#3b291c');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.roundRect(4, 10, 172, 22, 10);
    ctx.fill();
    ctx.strokeStyle = '#24170f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lush grass top cap
    const grassGrad = ctx.createLinearGradient(0, 2, 0, 16);
    grassGrad.addColorStop(0, '#74db57');
    grassGrad.addColorStop(0.55, '#37a83c');
    grassGrad.addColorStop(1, '#1f6f2c');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.roundRect(2, 3, 176, 13, 7);
    ctx.fill();

    // Highlights & grass tufts
    ctx.fillStyle = '#a8f07a';
    for (let x = 16; x < 166; x += 26) {
      ctx.beginPath();
      ctx.ellipse(x, 7, 8, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    scene.textures.addCanvas('platform_tile', c);
  }

  // 4. HD Punch Slash / Impact VFX (for J skill)
  if (!scene.textures.exists('vfx_punch_thiet_quyen')) {
    const [c, ctx] = createSmoothCanvas(128, 128);
    // Fiery crimson starburst impact
    const glow = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
    glow.addColorStop(0, 'rgba(255,255,230,1)');
    glow.addColorStop(0.35, 'rgba(255,110,40,0.9)');
    glow.addColorStop(0.7, 'rgba(220,30,20,0.45)');
    glow.addColorStop(1, 'rgba(220,30,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    // Sharp impact rays
    ctx.save();
    ctx.translate(64, 64);
    ctx.fillStyle = '#fff5d6';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(54, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    scene.textures.addCanvas('vfx_punch_thiet_quyen', c);
  }

  if (!scene.textures.exists('vfx_punch_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(128, 128);
    // Sweeping emerald-cyan wind crescent slash
    ctx.save();
    ctx.translate(44, 64);
    const grad = ctx.createLinearGradient(-10, -54, 56, 54);
    grad.addColorStop(0, 'rgba(40,240,180,0)');
    grad.addColorStop(0.45, 'rgba(60,255,200,0.95)');
    grad.addColorStop(0.75, 'rgba(210,255,250,1)');
    grad.addColorStop(1, 'rgba(40,210,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 48, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(4, 0, 46, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();
    ctx.restore();
    scene.textures.addCanvas('vfx_punch_phong_anh', c);
  }

  if (!scene.textures.exists('vfx_punch_hoa_linh')) {
    const [c, ctx] = createSmoothCanvas(128, 128);
    // Blazing flame arc
    ctx.save();
    ctx.translate(46, 64);
    const grad = ctx.createRadialGradient(20, 0, 8, 20, 0, 56);
    grad.addColorStop(0, 'rgba(255,250,190,1)');
    grad.addColorStop(0.45, 'rgba(255,150,20,0.9)');
    grad.addColorStop(1, 'rgba(220,40,0,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 44, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.restore();
    scene.textures.addCanvas('vfx_punch_hoa_linh', c);
  }

  // 5. HD Glowing Projectiles (for K skill)
  if (!scene.textures.exists('proj_thiet_quyen')) {
    // Liệt Địa Chưởng: Blazing crimson-gold meteor energy blast
    const [c, ctx] = createSmoothCanvas(144, 72);
    const trail = ctx.createLinearGradient(6, 36, 134, 36);
    trail.addColorStop(0, 'rgba(255,50,10,0)');
    trail.addColorStop(0.5, 'rgba(255,90,20,0.85)');
    trail.addColorStop(0.85, 'rgba(255,215,90,1)');
    trail.addColorStop(1, 'rgba(255,255,240,1)');

    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(8, 36);
    ctx.quadraticCurveTo(75, 4, 132, 36);
    ctx.quadraticCurveTo(75, 68, 8, 36);
    ctx.closePath();
    ctx.fill();

    // Bright core
    const core = ctx.createRadialGradient(108, 36, 3, 108, 36, 26);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, '#ffd43b');
    core.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(108, 36, 26, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('proj_thiet_quyen', c);
  }

  if (!scene.textures.exists('proj_phong_anh')) {
    // Thanh Phong Kiếm Khí: Glowing cyan-emerald crescent sword-wave
    const [c, ctx] = createSmoothCanvas(144, 88);
    // Outer wind aura
    const aura = ctx.createLinearGradient(10, 44, 134, 44);
    aura.addColorStop(0, 'rgba(20,220,160,0)');
    aura.addColorStop(0.55, 'rgba(40,240,210,0.85)');
    aura.addColorStop(1, 'rgba(220,255,255,1)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.moveTo(20, 44);
    ctx.quadraticCurveTo(96, 2, 132, 44);
    ctx.quadraticCurveTo(96, 86, 20, 44);
    ctx.closePath();
    ctx.fill();

    // Razor crescent blade edge
    ctx.strokeStyle = '#e6ffff';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 44, 38, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    // Speed lines
    ctx.strokeStyle = 'rgba(120,255,220,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, 28);
    ctx.lineTo(84, 28);
    ctx.moveTo(8, 44);
    ctx.lineTo(94, 44);
    ctx.moveTo(18, 60);
    ctx.lineTo(84, 60);
    ctx.stroke();
    scene.textures.addCanvas('proj_phong_anh', c);
  }

  if (!scene.textures.exists('proj_hoa_linh')) {
    // Hỏa Long Chưởng: Roaring golden-orange Fire Dragon wave!
    const [c, ctx] = createSmoothCanvas(180, 90);
    // Fiery sinuous dragon body trail
    const bodyGrad = ctx.createLinearGradient(6, 45, 168, 45);
    bodyGrad.addColorStop(0, 'rgba(255,60,0,0)');
    bodyGrad.addColorStop(0.4, 'rgba(255,110,10,0.85)');
    bodyGrad.addColorStop(0.8, 'rgba(255,205,50,1)');
    bodyGrad.addColorStop(1, 'rgba(255,255,220,1)');

    ctx.strokeStyle = bodyGrad;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 48);
    ctx.bezierCurveTo(50, 18, 86, 72, 136, 44);
    ctx.stroke();

    // Bright inner flame ribbon
    ctx.strokeStyle = 'rgba(255,250,190,0.9)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(32, 46);
    ctx.bezierCurveTo(60, 24, 92, 66, 144, 44);
    ctx.stroke();

    // Stylized Fire Dragon head at the front
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.moveTo(124, 26);
    ctx.lineTo(172, 34);
    ctx.lineTo(154, 48);
    ctx.lineTo(168, 62);
    ctx.lineTo(122, 60);
    ctx.closePath();
    ctx.fill();

    // Golden dragon horns & glowing eye
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(132, 30);
    ctx.lineTo(110, 12);
    ctx.moveTo(138, 30);
    ctx.lineTo(122, 16);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(146, 39, 4, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('proj_hoa_linh', c);
  }

  // 6. Swirling mystical map portal gate
  if (!scene.textures.exists('portal_vortex')) {
    const [c, ctx] = createSmoothCanvas(110, 150);
    // Stone arch frame
    ctx.strokeStyle = '#7c6a55';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(55, 82, 42, 58, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(97, 142);
    ctx.moveTo(13, 82);
    ctx.lineTo(13, 142);
    ctx.stroke();

    // Glowing golden-cyan vortex inside
    const grad = ctx.createRadialGradient(55, 84, 6, 55, 84, 48);
    grad.addColorStop(0, 'rgba(255,255,235,1)');
    grad.addColorStop(0.35, 'rgba(255,212,75,0.92)');
    grad.addColorStop(0.7, 'rgba(60,210,255,0.65)');
    grad.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(55, 86, 36, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('portal_vortex', c);
  }

  // 7. Equippable Swords (rendered directly inside CharacterRig's articulated hand!)
  const swordDefs = [
    { key: 'weapon_sword_thanh_phong', blade: '#66f0ff', edge: '#e6ffff', hilt: '#20c997', width: 5 },
    { key: 'weapon_sword_huyet_long', blade: '#ff4d4f', edge: '#ffd43b', hilt: '#8c1d18', width: 6 },
    { key: 'weapon_sword_thien_loi', blade: '#ffd43b', edge: '#ffffff', hilt: '#f08c00', width: 6 },
    { key: 'weapon_sword_than_long', blade: '#ffe066', edge: '#ffffff', hilt: '#1e4794', width: 7 },
    { key: 'weapon_sword_hoa_ma', blade: '#ff3b1f', edge: '#ffd43b', hilt: '#2f181c', width: 8 },
  ];
  for (const sw of swordDefs) {
    if (scene.textures.exists(sw.key)) continue;
    const [c, ctx] = createSmoothCanvas(84, 84);
    ctx.save();
    ctx.translate(18, 64);
    ctx.rotate(-Math.PI * 0.28);
    ctx.shadowColor = sw.blade;
    ctx.shadowBlur = 12;
    // Blade silhouette
    ctx.fillStyle = sw.blade;
    ctx.beginPath();
    ctx.moveTo(0, -sw.width);
    ctx.lineTo(54, -sw.width - 1);
    ctx.lineTo(68, 0);
    ctx.lineTo(54, sw.width + 1);
    ctx.lineTo(0, sw.width);
    ctx.closePath();
    ctx.fill();
    // Sharp inner glowing ridge
    ctx.fillStyle = sw.edge;
    ctx.fillRect(4, -2, 54, 4);
    // Ornate crossguard & pommel
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-4, -12, 7, 24);
    ctx.fillStyle = sw.hilt;
    ctx.fillRect(-16, -3.5, 13, 7);
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(-16, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    scene.textures.addCanvas(sw.key, c);
  }

  // 7b. Curved Sword Slash Arc VFX (when attacking while holding a weapon!)
  if (!scene.textures.exists('vfx_sword_slash')) {
    const [c, ctx] = createSmoothCanvas(140, 140);
    ctx.save();
    ctx.translate(46, 70);
    const grad = ctx.createLinearGradient(0, -60, 70, 60);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.85, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 56, -Math.PI * 0.48, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
    scene.textures.addCanvas('vfx_sword_slash', c);
  }

  // 8. Training yard wooden stage
  if (!scene.textures.exists('training_stage')) {
    const [c, ctx] = createSmoothCanvas(460, 40);
    const g = ctx.createLinearGradient(0, 0, 0, 40);
    g.addColorStop(0, '#9c6b3f');
    g.addColorStop(1, '#5e3c1f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(4, 6, 452, 30, 6);
    ctx.fill();
    ctx.strokeStyle = '#3b2410';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Plank lines
    ctx.strokeStyle = 'rgba(40,20,5,0.4)';
    ctx.lineWidth = 2;
    for (let x = 44; x < 450; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, 34);
      ctx.stroke();
    }
    scene.textures.addCanvas('training_stage', c);
  }

  // 9. LV.5 MAX GIANT BAGUA / DRAGON-RUNE SHOCKWAVE (Thiết Sơn Quyền Lv.5 - 5x scale!)
  if (!scene.textures.exists('vfx_punch_lv5_bagua')) {
    const [c, ctx] = createSmoothCanvas(320, 320);
    const cx = 160;
    const cy = 160;

    // Fiery outer radial glow
    const outer = ctx.createRadialGradient(cx, cy, 20, cx, cy, 154);
    outer.addColorStop(0, 'rgba(255,255,235,1)');
    outer.addColorStop(0.32, 'rgba(255,195,40,0.92)');
    outer.addColorStop(0.68, 'rgba(255,60,15,0.65)');
    outer.addColorStop(1, 'rgba(220,10,0,0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy, 154, 0, Math.PI * 2);
    ctx.fill();

    // Ancient Bagua double rings
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ff6b2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    // 8 Bagua trigram bars + golden dragon-rune spokes
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      // Trigram lines between ring 96 and 126
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(-14, -120, 28, 4.5);
      if (i % 2 === 0) {
        ctx.fillRect(-14, -112, 11, 4.5);
        ctx.fillRect(3, -112, 11, 4.5);
      } else {
        ctx.fillRect(-14, -112, 28, 4.5);
      }
      ctx.fillRect(-14, -104, 28, 4.5);

      // Fiery starburst rays
      ctx.fillStyle = 'rgba(255,245,200,0.92)';
      ctx.beginPath();
      ctx.moveTo(-5, -24);
      ctx.lineTo(0, -148);
      ctx.lineTo(5, -24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Blazing core
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.5, '#ffe066');
    core.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('vfx_punch_lv5_bagua', c);
  }

  // 10. LV.5 MAX GIANT SUPER FIREBALL (Liệt Địa Chưởng Lv.5 - 5x scale!)
  if (!scene.textures.exists('vfx_fireball_lv5')) {
    const [c, ctx] = createSmoothCanvas(320, 220);
    // Thick blazing energy tail
    const tailGrad = ctx.createLinearGradient(8, 110, 270, 110);
    tailGrad.addColorStop(0, 'rgba(255,40,0,0)');
    tailGrad.addColorStop(0.35, 'rgba(255,85,15,0.75)');
    tailGrad.addColorStop(0.75, 'rgba(255,195,40,0.95)');
    tailGrad.addColorStop(1, 'rgba(255,255,240,1)');

    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(8, 110);
    ctx.quadraticCurveTo(130, 8, 255, 62);
    ctx.quadraticCurveTo(308, 110, 255, 158);
    ctx.quadraticCurveTo(130, 212, 8, 110);
    ctx.closePath();
    ctx.fill();

    // Layer 1: Swirling crimson-orange outer flame ring
    const ring1 = ctx.createRadialGradient(224, 110, 22, 224, 110, 92);
    ring1.addColorStop(0, 'rgba(255,255,255,1)');
    ring1.addColorStop(0.35, 'rgba(255,210,60,0.95)');
    ring1.addColorStop(0.72, 'rgba(255,75,10,0.82)');
    ring1.addColorStop(1, 'rgba(200,15,0,0)');
    ctx.fillStyle = ring1;
    ctx.beginPath();
    ctx.arc(224, 110, 92, 0, Math.PI * 2);
    ctx.fill();

    // Layer 2: Golden inner swirling arcs
    ctx.strokeStyle = 'rgba(255,240,150,0.9)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(224, 110, 62, 0.2, Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,20,0.9)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(224, 110, 76, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();

    // Blinding white-hot core
    const core = ctx.createRadialGradient(228, 110, 6, 228, 110, 44);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.55, '#fff9db');
    core.addColorStop(1, 'rgba(255,200,50,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(228, 110, 44, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('vfx_fireball_lv5', c);
  }

  // 11. LV.5 MAX GIANT EXPLOSION SHOCKWAVE
  if (!scene.textures.exists('vfx_explosion_lv5')) {
    const [c, ctx] = createSmoothCanvas(340, 340);
    const cx = 170;
    const cy = 170;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 165);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,220,80,0.95)');
    g.addColorStop(0.62, 'rgba(255,70,10,0.75)');
    g.addColorStop(0.88, 'rgba(255,140,20,0.4)');
    g.addColorStop(1, 'rgba(200,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 165, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.stroke();

    scene.textures.addCanvas('vfx_explosion_lv5', c);
  }

  // 12. Shiny Gold Coin (Loot Drop)
  if (!scene.textures.exists('loot_coin')) {
    const [c, ctx] = createSmoothCanvas(28, 28);
    const g = ctx.createRadialGradient(11, 10, 2, 14, 14, 12);
    g.addColorStop(0, '#fff9db');
    g.addColorStop(0.5, '#ffd43b');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(14, 14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10.5, 10.5, 7, 7);
    scene.textures.addCanvas('loot_coin', c);
  }

  // 13. Scorched Ground Crater / Crack Decal (for Lv.5 impacts!)
  if (!scene.textures.exists('ground_crater')) {
    const [c, ctx] = createSmoothCanvas(180, 56);
    const g = ctx.createRadialGradient(90, 28, 8, 90, 28, 82);
    g.addColorStop(0, 'rgba(20, 10, 5, 0.82)');
    g.addColorStop(0.45, 'rgba(65, 25, 8, 0.55)');
    g.addColorStop(0.8, 'rgba(255, 95, 15, 0.25)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(90, 28, 84, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 160, 40, 0.72)';
    ctx.lineWidth = 2.2;
    const rays = [
      [90, 28, 22, 18],
      [90, 28, 42, 46],
      [90, 28, 158, 16],
      [90, 28, 146, 44],
      [90, 28, 86, 8],
      [90, 28, 96, 50],
    ];
    for (const [x1, y1, x2, y2] of rays) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) / 2 + 5, (y1 + y2) / 2 - 3);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    scene.textures.addCanvas('ground_crater', c);
  }

  // 14. Ki Charging Aura Cylinder (Dragon Ball style!)
  if (!scene.textures.exists('ki_charge_aura')) {
    const [c, ctx] = createSmoothCanvas(128, 160);
    const g = ctx.createRadialGradient(64, 110, 10, 64, 90, 62);
    g.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
    g.addColorStop(0.4, 'rgba(90, 225, 255, 0.65)');
    g.addColorStop(0.75, 'rgba(255, 212, 59, 0.4)');
    g.addColorStop(1, 'rgba(255, 212, 59, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(16, 154);
    ctx.quadraticCurveTo(10, 72, 64, 8);
    ctx.quadraticCurveTo(118, 72, 112, 154);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('ki_charge_aura', c);
  }

  // 15. Falling Leaf / Cherry Blossom Petal
  if (!scene.textures.exists('leaf_petal')) {
    const [c, ctx] = createSmoothCanvas(16, 12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(8, 6, 7, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('leaf_petal', c);
  }

  // 16. Extending Martial-Arts Punching Arm & Fist (smooth extend/retract on J!)
  if (!scene.textures.exists('vfx_punch_fist')) {
    const [c, ctx] = createSmoothCanvas(86, 44);
    // Motion-blur energy sleeve trail
    const trail = ctx.createLinearGradient(2, 22, 58, 22);
    trail.addColorStop(0, 'rgba(255, 215, 130, 0)');
    trail.addColorStop(0.55, 'rgba(255, 190, 90, 0.72)');
    trail.addColorStop(1, 'rgba(255, 225, 175, 0.95)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(4, 15);
    ctx.lineTo(56, 11);
    ctx.lineTo(56, 33);
    ctx.lineTo(4, 29);
    ctx.closePath();
    ctx.fill();

    // Bracer cuff
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#1f1414';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(42, 13, 14, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Cel-shaded clenched fist
    const fistGrad = ctx.createRadialGradient(64, 18, 2, 66, 22, 16);
    fistGrad.addColorStop(0, '#ffe8cc');
    fistGrad.addColorStop(0.7, '#f7c59f');
    fistGrad.addColorStop(1, '#d9986c');
    ctx.fillStyle = fistGrad;
    ctx.beginPath();
    ctx.roundRect(54, 10, 24, 24, 8);
    ctx.fill();
    ctx.stroke();

    // Knuckle lines
    ctx.strokeStyle = '#6b3e26';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(64, 11);
    ctx.lineTo(64, 18);
    ctx.moveTo(71, 11);
    ctx.lineTo(71, 18);
    ctx.stroke();

    scene.textures.addCanvas('vfx_punch_fist', c);
  }

  // 17. Soft Stylized Rolling Dust Cloud (for running, braking, landing!)
  if (!scene.textures.exists('dust_cloud')) {
    const [c, ctx] = createSmoothCanvas(48, 36);
    ctx.fillStyle = 'rgba(235, 226, 205, 0.85)';
    ctx.beginPath();
    ctx.arc(16, 22, 10, 0, Math.PI * 2);
    ctx.arc(26, 16, 12, 0, Math.PI * 2);
    ctx.arc(34, 23, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 252, 242, 0.7)';
    ctx.beginPath();
    ctx.arc(24, 14, 7, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('dust_cloud', c);
  }

  // 18. LV.5 PHONG ẢNH [J]: Tam Liên Trảm Bão Kiếm Khí (Emerald-Cyan Triple Crescent Cyclone!)
  if (!scene.textures.exists('vfx_punch_lv5_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(340, 340);
    const cx = 170;
    const cy = 170;

    // Outer jade wind cyclone aura
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 165);
    bg.addColorStop(0, 'rgba(230, 255, 252, 0.92)');
    bg.addColorStop(0.32, 'rgba(56, 217, 255, 0.72)');
    bg.addColorStop(0.68, 'rgba(32, 201, 151, 0.36)');
    bg.addColorStop(1, 'rgba(12, 133, 153, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 340, 340);

    // Swirling wind vortex rings
    for (let r = 0; r < 3; r++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(r * 1.05);
      ctx.strokeStyle = r === 0 ? '#e3fafc' : r === 1 ? '#38d9ff' : '#38d9a9';
      ctx.lineWidth = 5 - r;
      ctx.beginPath();
      ctx.arc(0, 0, 72 + r * 36, -0.9, 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // 3 Giant Crescent Sword-Qi Slashes (Tam Liên Trảm)
    const slashOffsets = [
      { ox: -16, oy: -42, rot: -0.35, rad: 108, col: '#63e6be' },
      { ox: 12, oy: 0, rot: 0, rad: 128, col: '#e3fafc' },
      { ox: -12, oy: 42, rot: 0.35, rad: 108, col: '#38d9ff' },
    ];
    for (const s of slashOffsets) {
      ctx.save();
      ctx.translate(cx + s.ox, cy + s.oy);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(0, 0, s.rad, -1.05, 1.05, false);
      ctx.arc(-26, 0, s.rad * 0.88, 1.05, -1.05, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    scene.textures.addCanvas('vfx_punch_lv5_phong_anh', c);
  }

  // 19. LV.5 PHONG ẢNH [K]: Siêu Trăng Khuyết Thanh Phong Kiếm Khí (Giant Wind-Blade Crescent!)
  if (!scene.textures.exists('vfx_blast_lv5_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(280, 260);
    // Streaming wind-blade tail
    const tail = ctx.createLinearGradient(0, 130, 230, 130);
    tail.addColorStop(0, 'rgba(32, 201, 151, 0)');
    tail.addColorStop(0.45, 'rgba(56, 217, 255, 0.55)');
    tail.addColorStop(1, 'rgba(230, 255, 252, 0.95)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(8, 130);
    ctx.quadraticCurveTo(130, 22, 226, 18);
    ctx.quadraticCurveTo(186, 130, 226, 242);
    ctx.quadraticCurveTo(130, 238, 8, 130);
    ctx.closePath();
    ctx.fill();

    // Giant glowing emerald-cyan crescent blade
    const bladeGrad = ctx.createLinearGradient(150, 130, 270, 130);
    bladeGrad.addColorStop(0, '#12b886');
    bladeGrad.addColorStop(0.55, '#38d9ff');
    bladeGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.arc(146, 130, 122, -1.25, 1.25, false);
    ctx.arc(110, 130, 108, 1.18, -1.18, true);
    ctx.closePath();
    ctx.fill();

    // Inner white-hot cutting edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(150, 130, 114, -1.05, 1.05);
    ctx.stroke();
    scene.textures.addCanvas('vfx_blast_lv5_phong_anh', c);
  }

  // 20. LV.5 PHONG ẢNH [K] Explosion: Bão Kiếm Khí Ngọc Bích
  if (!scene.textures.exists('vfx_boom_lv5_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(340, 340);
    const cx = 170;
    const cy = 170;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 165);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, '#66f0ff');
    g.addColorStop(0.62, 'rgba(32, 201, 151, 0.7)');
    g.addColorStop(1, 'rgba(12, 133, 153, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 340, 340);

    ctx.strokeStyle = '#e3fafc';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.stroke();

    // Crossed mega wind-blade slashes
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 3);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#63e6be';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(155, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-40, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    scene.textures.addCanvas('vfx_boom_lv5_phong_anh', c);
  }

  // 21. LV.5 HỎA LINH [J]: Phượng Hoàng Hỏa Vũ Ấn (Blazing Phoenix Wings & Flame Seal!)
  if (!scene.textures.exists('vfx_punch_lv5_hoa_linh')) {
    const [c, ctx] = createSmoothCanvas(360, 340);
    const cx = 180;
    const cy = 170;
    const g = ctx.createRadialGradient(cx, cy, 14, cx, cy, 170);
    g.addColorStop(0, '#fff9db');
    g.addColorStop(0.25, 'rgba(255, 146, 43, 0.9)');
    g.addColorStop(0.6, 'rgba(232, 50, 26, 0.55)');
    g.addColorStop(1, 'rgba(180, 20, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 340);

    // Sweeping Phoenix Flame Wings (upper & lower feathered arcs)
    for (const dir of [-1, 1]) {
      for (let f = 0; f < 5; f++) {
        ctx.save();
        ctx.translate(cx - 24, cy);
        ctx.rotate(dir * (0.28 + f * 0.22));
        const fg = ctx.createLinearGradient(0, 0, 170, 0);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.35, '#ffd43b');
        fg.addColorStop(0.75, '#ff4d1f');
        fg.addColorStop(1, 'rgba(201, 42, 42, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(86, dir * -26, 172 - f * 14, dir * -8);
        ctx.quadraticCurveTo(92, dir * 18, 0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Blazing core flame ring
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();
    scene.textures.addCanvas('vfx_punch_lv5_hoa_linh', c);
  }

  // 22. LV.5 HỎA LINH [K]: Hỏa Long Xuất Thế (Giant Blazing Fire Dragon Head & Body!)
  if (!scene.textures.exists('vfx_blast_lv5_hoa_linh')) {
    const [c, ctx] = createSmoothCanvas(340, 230);
    // Undulating dragon flame body
    const bodyGrad = ctx.createLinearGradient(0, 115, 320, 115);
    bodyGrad.addColorStop(0, 'rgba(232, 42, 20, 0)');
    bodyGrad.addColorStop(0.3, 'rgba(255, 77, 31, 0.85)');
    bodyGrad.addColorStop(0.75, '#ff922b');
    bodyGrad.addColorStop(1, '#fff3bf');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(6, 115);
    ctx.bezierCurveTo(75, 42, 145, 168, 225, 68);
    ctx.lineTo(316, 108);
    ctx.lineTo(232, 166);
    ctx.bezierCurveTo(148, 208, 72, 128, 6, 115);
    ctx.closePath();
    ctx.fill();

    // Dragon head silhouette (upper jaw, snout, horns, roaring mouth)
    ctx.fillStyle = '#ff6b1a';
    ctx.beginPath();
    ctx.moveTo(205, 80);
    ctx.lineTo(278, 56);
    ctx.lineTo(330, 88); // snout tip
    ctx.lineTo(298, 112); // upper jaw
    ctx.lineTo(254, 114);
    ctx.lineTo(312, 142); // lower jaw
    ctx.lineTo(266, 164);
    ctx.lineTo(208, 142);
    ctx.closePath();
    ctx.fill();

    // Golden dragon horns sweeping back
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(236, 70);
    ctx.quadraticCurveTo(205, 32, 168, 24);
    ctx.moveTo(254, 66);
    ctx.quadraticCurveTo(226, 36, 198, 34);
    ctx.stroke();

    // Glowing white-gold dragon eye & roaring fire core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(272, 86, 10, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    const roar = ctx.createRadialGradient(294, 122, 4, 294, 122, 34);
    roar.addColorStop(0, '#ffffff');
    roar.addColorStop(0.5, '#ffe066');
    roar.addColorStop(1, 'rgba(255, 77, 31, 0)');
    ctx.fillStyle = roar;
    ctx.beginPath();
    ctx.arc(294, 122, 34, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('vfx_blast_lv5_hoa_linh', c);
  }

  // 23. LV.5 HỎA LINH [K] Explosion: Cột Lửa Hỏa Long Bùng Cháy
  if (!scene.textures.exists('vfx_boom_lv5_hoa_linh')) {
    const [c, ctx] = createSmoothCanvas(340, 360);
    const cx = 170;
    const cy = 190;
    // Tall phoenix-dragon fire pillar
    const pillar = ctx.createLinearGradient(cx, 350, cx, 10);
    pillar.addColorStop(0, '#ff4d1f');
    pillar.addColorStop(0.45, '#ff922b');
    pillar.addColorStop(0.8, '#ffe066');
    pillar.addColorStop(1, 'rgba(255, 249, 219, 0)');
    ctx.fillStyle = pillar;
    ctx.beginPath();
    ctx.moveTo(75, 340);
    ctx.quadraticCurveTo(108, 160, cx, 12);
    ctx.quadraticCurveTo(232, 160, 265, 340);
    ctx.closePath();
    ctx.fill();

    // White-hot core burst
    const core = ctx.createRadialGradient(cx, cy, 10, cx, cy, 145);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.35, 'rgba(255, 224, 102, 0.85)');
    core.addColorStop(0.75, 'rgba(255, 77, 31, 0.45)');
    core.addColorStop(1, 'rgba(255, 77, 31, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, 340, 360);
    scene.textures.addCanvas('vfx_boom_lv5_hoa_linh', c);
  }

  // 24. Phong Ảnh Flight: Translucent Cyan-White Wind Wings (Ngự Phong Phi!)
  if (!scene.textures.exists('vfx_wings_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(220, 120);
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(110, 68);
      ctx.scale(dir, 1);
      for (let f = 0; f < 4; f++) {
        const g = ctx.createLinearGradient(8, 0, 104 - f * 12, -38 + f * 16);
        g.addColorStop(0, 'rgba(227, 250, 252, 0.92)');
        g.addColorStop(0.5, 'rgba(102, 240, 255, 0.65)');
        g.addColorStop(1, 'rgba(56, 217, 169, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(6, -4 + f * 5);
        ctx.quadraticCurveTo(54, -48 + f * 12, 106 - f * 14, -30 + f * 18);
        ctx.quadraticCurveTo(58, -6 + f * 12, 8, 12 + f * 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    scene.textures.addCanvas('vfx_wings_phong_anh', c);
  }

  // 25. Phong Ảnh Flight: Swirling Cloud-Wind Cyclone under feet!
  if (!scene.textures.exists('vfx_cyclone_phong_anh')) {
    const [c, ctx] = createSmoothCanvas(110, 70);
    for (let i = 0; i < 4; i++) {
      const y = 14 + i * 13;
      const rx = 44 - i * 8;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(227, 250, 252, 0.85)' : 'rgba(102, 240, 255, 0.65)';
      ctx.lineWidth = 4.5 - i * 0.6;
      ctx.beginPath();
      ctx.ellipse(55, y, rx, 9 - i * 1.2, 0, 0.15, Math.PI * 1.85);
      ctx.stroke();
    }
    scene.textures.addCanvas('vfx_cyclone_phong_anh', c);
  }

  // 26. Hỏa Linh Flight: Blazing Phoenix Fire Wings (Phi Thiên Hỏa!)
  if (!scene.textures.exists('vfx_wings_hoa_linh')) {
    const [c, ctx] = createSmoothCanvas(230, 130);
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(115, 72);
      ctx.scale(dir, 1);
      for (let f = 0; f < 5; f++) {
        const g = ctx.createLinearGradient(6, 0, 110 - f * 10, -45 + f * 16);
        g.addColorStop(0, 'rgba(255, 249, 219, 0.95)');
        g.addColorStop(0.35, 'rgba(255, 212, 59, 0.88)');
        g.addColorStop(0.75, 'rgba(255, 77, 31, 0.72)');
        g.addColorStop(1, 'rgba(201, 42, 42, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(6, -6 + f * 5);
        ctx.quadraticCurveTo(58, -56 + f * 12, 112 - f * 12, -34 + f * 18);
        ctx.quadraticCurveTo(60, -8 + f * 12, 8, 12 + f * 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    scene.textures.addCanvas('vfx_wings_hoa_linh', c);
  }

  // 27. Boss Đại Ma Vương Ranged Dark-Crimson Blast Orb
  if (!scene.textures.exists('vfx_boss_blast_orb')) {
    const [c, ctx] = createSmoothCanvas(180, 130);
    // Dark purple-crimson flame tail
    const tail = ctx.createLinearGradient(8, 65, 138, 65);
    tail.addColorStop(0, 'rgba(95, 16, 120, 0)');
    tail.addColorStop(0.45, 'rgba(170, 20, 90, 0.72)');
    tail.addColorStop(0.85, 'rgba(255, 45, 70, 0.92)');
    tail.addColorStop(1, '#fff0f6');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(6, 65);
    ctx.quadraticCurveTo(70, 14, 142, 24);
    ctx.quadraticCurveTo(170, 65, 142, 106);
    ctx.quadraticCurveTo(70, 116, 6, 65);
    ctx.closePath();
    ctx.fill();

    // Glowing crimson-white demon core
    const core = ctx.createRadialGradient(132, 65, 6, 132, 65, 42);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.35, '#ff8787');
    core.addColorStop(0.7, '#c92a2a');
    core.addColorStop(1, 'rgba(134, 46, 156, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(132, 65, 42, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('vfx_boss_blast_orb', c);
  }

  // 28. Live Spinning Demon Magic Ring (grows & spins at Boss's hand while charging blast!)
  if (!scene.textures.exists('vfx_boss_magic_ring')) {
    const [c, ctx] = createSmoothCanvas(160, 160);
    const cx = 80;
    const cy = 80;
    // Outer crimson-purple glow
    const g = ctx.createRadialGradient(cx, cy, 42, cx, cy, 76);
    g.addColorStop(0, 'rgba(255, 77, 109, 0)');
    g.addColorStop(0.55, 'rgba(201, 42, 42, 0.78)');
    g.addColorStop(0.82, 'rgba(134, 46, 156, 0.65)');
    g.addColorStop(1, 'rgba(95, 16, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);

    // Crisp dark-crimson ring
    ctx.strokeStyle = '#ff8787';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    // Jagged demonic spikes around the ring
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#5c0b1e' : '#ff4d6d';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    scene.textures.addCanvas('vfx_boss_magic_ring', c);
  }

  // 29. Crisp Claw / Bite Slash VFX for natural Monster Melee Attacks
  if (!scene.textures.exists('vfx_claw_slash')) {
    const [c, ctx] = createSmoothCanvas(96, 96);
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = i === 0 ? '#ffffff' : '#ff8787';
      ctx.lineWidth = i === 0 ? 5 : 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(36 + i * 9, 48, 34, -0.95, 0.95);
      ctx.stroke();
    }
    scene.textures.addCanvas('vfx_claw_slash', c);
  }

  // 30. Huyết Ảnh Yêu — 2-Frame Flapping Flying Demon Bat (wings UP vs wings DOWN)
  for (let frame = 0; frame < 2; frame++) {
    const key = `mob_huyet_anh_yeu_${frame}`;
    if (scene.textures.exists(key)) continue;
    const [c, ctx] = createSmoothCanvas(168, 128);
    const wingUp = frame === 0;

    // Subtle crimson-purple demon aura behind bat
    const aura = ctx.createRadialGradient(84, 68, 8, 84, 68, 56);
    aura.addColorStop(0, 'rgba(214, 51, 108, 0.36)');
    aura.addColorStop(0.65, 'rgba(134, 46, 156, 0.18)');
    aura.addColorStop(1, 'rgba(134, 46, 156, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 168, 128);

    // Draw articulated left & right bat wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(84, 66);
      ctx.scale(side, 1);

      const tipY = wingUp ? -46 : 26;
      const midY = wingUp ? -28 : 12;
      const lobeY = wingUp ? 4 : 38;

      // Crimson-purple wing membrane
      const wGrad = ctx.createLinearGradient(8, 0, 74, tipY);
      wGrad.addColorStop(0, '#5f1049');
      wGrad.addColorStop(0.55, '#a61e4d');
      wGrad.addColorStop(1, '#e64980');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.quadraticCurveTo(38, midY - 12, 74, tipY);
      ctx.quadraticCurveTo(64, lobeY - 6, 48, lobeY);
      ctx.quadraticCurveTo(36, lobeY - 10, 26, lobeY + 4);
      ctx.quadraticCurveTo(16, 12, 8, 12);
      ctx.closePath();
      ctx.fill();

      // Dark violet wing bone outline & ribs
      ctx.strokeStyle = '#1b0b26';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#3b154c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -2);
      ctx.lineTo(48, lobeY - 2);
      ctx.moveTo(10, 2);
      ctx.lineTo(26, lobeY + 2);
      ctx.stroke();
      ctx.restore();
    }

    // Demon bat torso & clawed feet
    const bodyGrad = ctx.createLinearGradient(84, 44, 84, 98);
    bodyGrad.addColorStop(0, '#491c5c');
    bodyGrad.addColorStop(1, '#1d0a29');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(84, 72, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14061d';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Pointed bat ears
    ctx.fillStyle = '#3b134d';
    ctx.beginPath();
    ctx.moveTo(72, 54);
    ctx.lineTo(66, 34);
    ctx.lineTo(80, 48);
    ctx.moveTo(96, 54);
    ctx.lineTo(102, 34);
    ctx.lineTo(88, 48);
    ctx.fill();
    ctx.stroke();

    // Bat head
    ctx.fillStyle = '#5c2373';
    ctx.beginPath();
    ctx.arc(84, 58, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing red demon eyes
    ctx.fillStyle = '#ff2a55';
    ctx.shadowColor = '#ff2a55';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(78, 56, 3.6, 2.4, 0.25, 0, Math.PI * 2);
    ctx.ellipse(90, 56, 3.6, 2.4, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // White glowing pupils + sharp fangs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(77, 55, 2, 2);
    ctx.fillRect(89, 55, 2, 2);
    ctx.beginPath();
    ctx.moveTo(78, 65);
    ctx.lineTo(80, 71);
    ctx.lineTo(82, 65);
    ctx.moveTo(86, 65);
    ctx.lineTo(88, 71);
    ctx.lineTo(90, 65);
    ctx.fill();

    scene.textures.addCanvas(key, c);
  }

  // 31. Cấm Địa Vạn Yêu Skill VFX Textures
  if (!scene.textures.exists('vfx_vanyeu_claw')) {
    const [c, ctx] = createSmoothCanvas(110, 110);
    const g = ctx.createRadialGradient(55, 55, 16, 55, 55, 50);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.5, 'rgba(204, 93, 232, 0.85)');
    g.addColorStop(1, 'rgba(112, 72, 232, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(42, 55, 40, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(46, 55, 39, -1.0, 1.0);
    ctx.stroke();
    scene.textures.addCanvas('vfx_vanyeu_claw', c);
  }

  if (!scene.textures.exists('vfx_vanyeu_wave')) {
    const [c, ctx] = createSmoothCanvas(140, 110);
    const g = ctx.createLinearGradient(0, 105, 0, 10);
    g.addColorStop(0, '#5f3dc4');
    g.addColorStop(0.55, '#cc5de8');
    g.addColorStop(1, '#f8f0fc');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(10, 104);
    ctx.lineTo(36, 48);
    ctx.lineTo(54, 72);
    ctx.lineTo(82, 16);
    ctx.lineTo(106, 58);
    ctx.lineTo(132, 34);
    ctx.lineTo(136, 104);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('vfx_vanyeu_wave', c);
  }

  if (!scene.textures.exists('vfx_huyet_slash')) {
    const [c, ctx] = createSmoothCanvas(110, 110);
    ctx.strokeStyle = '#ff2a55';
    ctx.shadowColor = '#f06595';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(44, 55, 38, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#fff0f6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(47, 55, 38, -0.95, 0.95);
    ctx.stroke();
    scene.textures.addCanvas('vfx_huyet_slash', c);
  }

  if (!scene.textures.exists('vfx_vanyeu_orb')) {
    const [c, ctx] = createSmoothCanvas(150, 120);
    const tail = ctx.createLinearGradient(8, 60, 122, 60);
    tail.addColorStop(0, 'rgba(95, 61, 196, 0)');
    tail.addColorStop(0.5, 'rgba(174, 62, 201, 0.72)');
    tail.addColorStop(1, '#f3d9fa');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(8, 60);
    ctx.quadraticCurveTo(66, 16, 118, 28);
    ctx.quadraticCurveTo(142, 60, 118, 92);
    ctx.quadraticCurveTo(66, 104, 8, 60);
    ctx.fill();

    const core = ctx.createRadialGradient(108, 60, 4, 108, 60, 34);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.4, '#e599f7');
    core.addColorStop(0.75, '#862e9c');
    core.addColorStop(1, 'rgba(95, 61, 196, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(108, 60, 34, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('vfx_vanyeu_orb', c);
  }

  if (!scene.textures.exists('vfx_van_cot_spin')) {
    const [c, ctx] = createSmoothCanvas(280, 280);
    const cx = 140;
    const cy = 140;
    const g = ctx.createRadialGradient(cx, cy, 46, cx, cy, 134);
    g.addColorStop(0, 'rgba(134, 46, 156, 0)');
    g.addColorStop(0.62, 'rgba(204, 93, 232, 0.82)');
    g.addColorStop(0.84, 'rgba(243, 217, 250, 0.92)');
    g.addColorStop(1, 'rgba(95, 61, 196, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 134, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0.2, 2.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 3.3, 5.8);
    ctx.stroke();
    scene.textures.addCanvas('vfx_van_cot_spin', c);
  }

  if (!scene.textures.exists('vfx_ma_vuc_rune')) {
    const [c, ctx] = createSmoothCanvas(140, 48);
    ctx.strokeStyle = '#e599f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(70, 24, 62, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(174, 62, 201, 0.34)';
    ctx.fill();
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(70, 24, 40, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    scene.textures.addCanvas('vfx_ma_vuc_rune', c);
  }

  if (!scene.textures.exists('vfx_ma_vuc_pillar')) {
    const [c, ctx] = createSmoothCanvas(110, 320);
    const g = ctx.createLinearGradient(0, 0, 110, 0);
    g.addColorStop(0, 'rgba(112, 72, 232, 0)');
    g.addColorStop(0.25, 'rgba(174, 62, 201, 0.78)');
    g.addColorStop(0.5, 'rgba(255, 240, 255, 0.96)');
    g.addColorStop(0.75, 'rgba(174, 62, 201, 0.78)');
    g.addColorStop(1, 'rgba(112, 72, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(4, 0, 102, 320);
    scene.textures.addCanvas('vfx_ma_vuc_pillar', c);
  }

  // 32. Crisp HD Ancient Stone Road Tile for Cấm Địa Vạn Yêu (with glowing purple rune cracks!)
  if (!scene.textures.exists('vanyeu_stone_road')) {
    const [c, ctx] = createSmoothCanvas(256, 118);
    // Deep cliff dark base
    const baseG = ctx.createLinearGradient(0, 0, 0, 118);
    baseG.addColorStop(0, '#3a3254');
    baseG.addColorStop(0.22, '#28223d');
    baseG.addColorStop(0.65, '#191429');
    baseG.addColorStop(1, '#0e0b1a');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, 256, 118);

    // Top moonlight stone rim highlight
    ctx.fillStyle = 'rgba(190, 175, 245, 0.36)';
    ctx.fillRect(0, 0, 256, 4);

    // Individual carved stone slabs
    const slabs = [
      [2, 4, 62, 24], [66, 4, 58, 24], [126, 4, 68, 24], [196, 4, 58, 24],
      [0, 30, 44, 26], [46, 30, 72, 26], [120, 30, 64, 26], [186, 30, 70, 26],
      [8, 58, 78, 28], [88, 58, 74, 28], [164, 58, 86, 28],
    ];
    for (const [x, y, w, h] of slabs) {
      const sg = ctx.createLinearGradient(x, y, x, y + h);
      sg.addColorStop(0, '#4c426b');
      sg.addColorStop(1, '#2a2342');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.strokeStyle = '#120d21';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Glowing violet demon energy seeping through stone cracks
    ctx.strokeStyle = '#cc5de8';
    ctx.shadowColor = '#be4bdb';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(44, 28);
    ctx.lineTo(66, 28);
    ctx.lineTo(74, 44);
    ctx.moveTo(182, 28);
    ctx.lineTo(196, 28);
    ctx.lineTo(188, 56);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Small glowing purple spirit flowers & moss along edge
    const flowers = [22, 92, 152, 224];
    for (const fx of flowers) {
      ctx.fillStyle = '#2b8a3e';
      ctx.fillRect(fx - 3, 2, 6, 4);
      ctx.fillStyle = '#e599f7';
      ctx.beginPath();
      ctx.arc(fx, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    scene.textures.addCanvas('vanyeu_stone_road', c);
  }

  // === 33. THẦN TIÊN ĐẢO — LAYERED PARALLAX ENVIRONMENT & SKILL VFX ===
  if (!scene.textures.exists('ttd_far_island')) {
    const [c, ctx] = createSmoothCanvas(220, 180);
    // Floating rock cone
    const rock = ctx.createLinearGradient(110, 80, 110, 175);
    rock.addColorStop(0, '#6a8ba8');
    rock.addColorStop(1, '#3d5a73');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(35, 84);
    ctx.lineTo(185, 84);
    ctx.lineTo(145, 148);
    ctx.lineTo(110, 174);
    ctx.lineTo(74, 142);
    ctx.closePath();
    ctx.fill();
    // Mossy green cap
    ctx.fillStyle = '#69db7c';
    ctx.beginPath();
    ctx.ellipse(110, 84, 78, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny celestial pagoda silhouette on island
    ctx.fillStyle = '#3b5bdb';
    ctx.fillRect(92, 46, 36, 36);
    ctx.fillStyle = '#e64980';
    ctx.beginPath();
    ctx.moveTo(74, 52);
    ctx.lineTo(110, 22);
    ctx.lineTo(146, 52);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('ttd_far_island', c);
  }

  if (!scene.textures.exists('ttd_cloud_bank')) {
    const [c, ctx] = createSmoothCanvas(260, 96);
    const g = ctx.createLinearGradient(0, 14, 0, 90);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.7, 'rgba(218,240,255,0.88)');
    g.addColorStop(1, 'rgba(180,220,255,0)');
    ctx.fillStyle = g;
    const puffs = [
      [56, 56, 38], [102, 44, 46], [156, 46, 42], [204, 58, 34], [128, 62, 52],
    ];
    for (const [x, y, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    scene.textures.addCanvas('ttd_cloud_bank', c);
  }

  if (!scene.textures.exists('ttd_waterfall_strip')) {
    const [c, ctx] = createSmoothCanvas(72, 128);
    const g = ctx.createLinearGradient(0, 0, 72, 0);
    g.addColorStop(0, 'rgba(116, 192, 252, 0.25)');
    g.addColorStop(0.3, 'rgba(165, 216, 255, 0.85)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.7, 'rgba(165, 216, 255, 0.85)');
    g.addColorStop(1, 'rgba(116, 192, 252, 0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 72, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let y = 8; y < 128; y += 26) {
      ctx.fillRect(14, y, 8, 16);
      ctx.fillRect(46, y + 10, 7, 14);
    }
    scene.textures.addCanvas('ttd_waterfall_strip', c);
  }

  if (!scene.textures.exists('ttd_lucky_cat')) {
    const [c, ctx] = createSmoothCanvas(190, 210);
    // Stone pedestal
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath();
    ctx.roundRect(22, 178, 146, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#495057';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Plump white lucky cat body
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.ellipse(95, 132, 62, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a241c';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Ears
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.moveTo(46, 66); ctx.lineTo(38, 22); ctx.lineTo(74, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(144, 66); ctx.lineTo(152, 22); ctx.lineTo(116, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff8787';
    ctx.beginPath(); ctx.moveTo(48, 58); ctx.lineTo(44, 34); ctx.lineTo(66, 48); ctx.fill();
    ctx.beginPath(); ctx.moveTo(142, 58); ctx.lineTo(146, 34); ctx.lineTo(124, 48); ctx.fill();
    // Head
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.ellipse(95, 76, 54, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Happy curved eyes & rosy cheeks
    ctx.strokeStyle = '#2b1b14';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(74, 74, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(116, 74, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 135, 135, 0.55)';
    ctx.beginPath(); ctx.ellipse(58, 86, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(132, 86, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Red collar + golden bell
    ctx.fillStyle = '#e03131';
    ctx.fillRect(54, 110, 82, 12);
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(95, 120, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Giant golden coin (福)
    ctx.fillStyle = '#fcc419';
    ctx.beginPath();
    ctx.arc(124, 150, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c5a00';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7a2e00';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 124, 152);
    scene.textures.addCanvas('ttd_lucky_cat', c);
  }

  if (!scene.textures.exists('ttd_cherry_tree')) {
    const [c, ctx] = createSmoothCanvas(210, 240);
    // Trunk
    ctx.fillStyle = '#5c3b28';
    ctx.beginPath();
    ctx.moveTo(86, 236); ctx.lineTo(96, 122); ctx.lineTo(114, 122); ctx.lineTo(126, 236); ctx.closePath(); ctx.fill();
    // Lush pink sakura canopy
    const puffs = [
      [105, 86, 62, '#faa2c1'], [62, 106, 46, '#f783ac'], [148, 104, 48, '#f783ac'],
      [84, 62, 44, '#ffdeeb'], [130, 66, 42, '#ffc9de'], [105, 108, 48, '#faa2c1'],
    ] as const;
    for (const [x, y, r, col] of puffs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    scene.textures.addCanvas('ttd_cherry_tree', c);
  }

  if (!scene.textures.exists('ttd_lantern')) {
    const [c, ctx] = createSmoothCanvas(48, 72);
    const glow = ctx.createRadialGradient(24, 38, 4, 24, 38, 22);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.9)');
    glow.addColorStop(1, 'rgba(255, 146, 43, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 10, 48, 56);
    ctx.strokeStyle = '#5c3b28';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(24, 18); ctx.stroke();
    ctx.fillStyle = '#ff922b';
    ctx.beginPath(); ctx.ellipse(24, 36, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9c3600'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(18, 18, 12, 5);
    ctx.fillRect(18, 51, 12, 5);
    scene.textures.addCanvas('ttd_lantern', c);
  }

  if (!scene.textures.exists('ttd_ground_grass')) {
    const [c, ctx] = createSmoothCanvas(256, 118);
    // Warm sunlit cliff stone underneath
    const g = ctx.createLinearGradient(0, 16, 0, 118);
    g.addColorStop(0, '#8d6e53');
    g.addColorStop(0.5, '#664d3b');
    g.addColorStop(1, '#3d2c22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 16, 256, 102);
    // Lush emerald top grass cap
    const gg = ctx.createLinearGradient(0, 0, 0, 26);
    gg.addColorStop(0, '#8ce99a');
    gg.addColorStop(0.6, '#40c057');
    gg.addColorStop(1, '#2b8a3e');
    ctx.fillStyle = gg;
    ctx.fillRect(0, 0, 256, 24);
    // Sunlit cobblestone path inlays & tiny pink petals
    ctx.fillStyle = '#e9d8a6';
    for (let x = 10; x < 246; x += 48) {
      ctx.beginPath(); ctx.roundRect(x, 6, 36, 10, 4); ctx.fill();
    }
    scene.textures.addCanvas('ttd_ground_grass', c);
  }

  if (!scene.textures.exists('ttd_ground_bridge')) {
    const [c, ctx] = createSmoothCanvas(256, 118);
    // Crimson-wood cherry bridge planks
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#c2410c' : '#9a3412';
      ctx.fillRect(x + 1, 2, 30, 24);
    }
    // Red-gold bridge support beams
    ctx.fillStyle = '#5c1d0c';
    ctx.fillRect(24, 30, 18, 88);
    ctx.fillRect(210, 30, 18, 88);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(0, 0, 256, 3);
    scene.textures.addCanvas('ttd_ground_bridge', c);
  }

  if (!scene.textures.exists('ttd_ground_shrine')) {
    const [c, ctx] = createSmoothCanvas(256, 118);
    // Celestial white-gold marble courtyard for Đình Nguyệt Quế & Điện Cửu Vĩ
    const g = ctx.createLinearGradient(0, 0, 0, 118);
    g.addColorStop(0, '#fff4e6');
    g.addColorStop(0.25, '#e6d5c3');
    g.addColorStop(1, '#8c7264');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 118);
    ctx.fillStyle = '#fcc419';
    ctx.fillRect(0, 0, 256, 5);
    ctx.strokeStyle = '#c9a27e';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 64) {
      ctx.strokeRect(x, 6, 64, 28);
    }
    scene.textures.addCanvas('ttd_ground_shrine', c);
  }

  // Thần Tiên Đảo Skill Projectiles & Telegraphs
  if (!scene.textures.exists('vfx_wind_orb')) {
    const [c, ctx] = createSmoothCanvas(72, 72);
    const g = ctx.createRadialGradient(36, 36, 4, 36, 36, 30);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#74c0fc');
    g.addColorStop(1, 'rgba(51, 154, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(36, 36, 30, 0, Math.PI * 2); ctx.fill();
    scene.textures.addCanvas('vfx_wind_orb', c);
  }

  if (!scene.textures.exists('vfx_moon_orb')) {
    const [c, ctx] = createSmoothCanvas(78, 78);
    const g = ctx.createRadialGradient(39, 39, 5, 39, 39, 34);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#ffe066');
    g.addColorStop(0.8, '#fcc419');
    g.addColorStop(1, 'rgba(252, 196, 25, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(39, 39, 34, 0, Math.PI * 2); ctx.fill();
    scene.textures.addCanvas('vfx_moon_orb', c);
  }

  if (!scene.textures.exists('vfx_petal_fan')) {
    const [c, ctx] = createSmoothCanvas(72, 52);
    const g = ctx.createRadialGradient(42, 26, 3, 42, 26, 24);
    g.addColorStop(0, '#fff0f6');
    g.addColorStop(0.55, '#f783ac');
    g.addColorStop(1, 'rgba(230, 73, 128, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(38, 26, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
    scene.textures.addCanvas('vfx_petal_fan', c);
  }

  if (!scene.textures.exists('vfx_fox_fire')) {
    const [c, ctx] = createSmoothCanvas(110, 88);
    const g = ctx.createRadialGradient(68, 44, 6, 68, 44, 38);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.38, '#ffdeeb');
    g.addColorStop(0.7, '#f06595');
    g.addColorStop(1, 'rgba(255, 107, 157, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(58, 44, 48, 30, 0, 0, Math.PI * 2); ctx.fill();
    scene.textures.addCanvas('vfx_fox_fire', c);
  }

  if (!scene.textures.exists('vfx_blossom_rune')) {
    const [c, ctx] = createSmoothCanvas(140, 48);
    ctx.strokeStyle = '#ff8787';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(70, 24, 62, 18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(247, 131, 172, 0.36)';
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(70, 24, 38, 11, 0, 0, Math.PI * 2); ctx.stroke();
    scene.textures.addCanvas('vfx_blossom_rune', c);
  }

  if (!scene.textures.exists('vfx_blossom_burst')) {
    const [c, ctx] = createSmoothCanvas(140, 240);
    const g = ctx.createLinearGradient(0, 0, 140, 0);
    g.addColorStop(0, 'rgba(247, 131, 172, 0)');
    g.addColorStop(0.3, 'rgba(255, 135, 180, 0.85)');
    g.addColorStop(0.5, 'rgba(255, 245, 250, 0.96)');
    g.addColorStop(0.7, 'rgba(255, 135, 180, 0.85)');
    g.addColorStop(1, 'rgba(247, 131, 172, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(6, 0, 128, 240);
    scene.textures.addCanvas('vfx_blossom_burst', c);
  }
}
