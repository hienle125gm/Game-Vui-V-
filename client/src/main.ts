import './style.css';
import Phaser from 'phaser';
import {
  AdminActionType,
  ChatMessage,
  CLASS_DEFINITIONS,
  COSTUME_DEFINITIONS,
  DiscipleMode,
  DoanhTraiLobbyInfo,
  ENHANCE_LEVEL_CONFIGS,
  ENHANCE_MATERIALS,
  EnhanceMaterialId,
  EQUIPMENT_DEFINITIONS,
  EquipSlot,
  EVENT_ITEM_DEFINITIONS,
  getDiscipleRankTitle,
  getEnhanceBonusMultiplier,
  getEnhanceFramePath,
  getLevelBreakthroughCost,
  getUpgradeCost,
  LeaderboardPayload,
  MAP_CONFIGS,
  MAP_UNLOCK_REQUIREMENTS,
  MapId,
  MartialClassId,
  MOUNT_DEFINITIONS,
  PlayerState,
  QUEST_DEFINITIONS,
  SKILL_BOOK_COSTS,
  SKILL_MAX_LEVEL,
  SkillType,
  SocialInvitePayload,
  STAT_UPGRADE_CONFIGS,
  StatUpgradeType,
  STORY_CHAPTERS,
  STORY_PROLOGUE,
  TradeSessionView,
  VILLAGE_NPCS,
  WorldSnapshot,
} from '@shared/types';
import { getPortraitDataUrl, getSkillIconDataUrl } from './graphics/PixelArtGenerator';
import { getFinisherIconDataUrl } from './graphics/BossFinisherSprites';
import { getEquipmentIconUrl } from './graphics/EquipmentIcons';
import { CostumePose, getCostumePreviewDataUrl } from './graphics/CostumePixelArt';
import { gameSocket } from './network/socket';
import { GameScene, HudBridge, VillageInteractTarget } from './scenes/GameScene';
import { soundFX } from './audio/SoundFX';
import { DialogueManager } from './dialogue/DialogueManager';
import { DialogueEvent, NpcId } from './dialogue/dialogueTypes';

let selectedClass: MartialClassId = 'thiet_quyen';
let phaserGame: Phaser.Game | null = null;
let activeScene: GameScene | null = null;

let isMenuOpen = false;
let isUpgradeOpen = false;
let isQuestOpen = false;
let isShopOpen = false;
let isChestOpen = false;
let isMasterOpen = false;
let isCostumeOpen = false;
let isAdminOpen = false;
let isMountOpen = false;
let isStoryOpen = false;
let isStoryIntroOpen = false;
let isTowerOpen = false;
let isTradeOpen = false;
let isDiscipleOpen = false;
let isDialogueOpen = false;
let dialogueToastTimer: number | null = null;

function showDialogueToast(msg: string): void {
  const el = document.getElementById('dialogue-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  if (dialogueToastTimer !== null) clearTimeout(dialogueToastTimer);
  dialogueToastTimer = window.setTimeout(() => {
    el.classList.add('hidden');
  }, 2600);
}

const dialogueManager = new DialogueManager({
  onStateChange: (open) => {
    isDialogueOpen = open;
  },
  onEvent: (ev: DialogueEvent) => {
    if (ev.type === 'accept_quest') {
      gameSocket.acceptQuest(ev.questId);
      soundFX.playLevelUp();
      const q = QUEST_DEFINITIONS.find((x) => x.id === ev.questId);
      showDialogueToast(`📜 Đã nhận nhiệm vụ: ${q ? q.title.split(' [')[0] : ev.questId}!`);
    } else if (ev.type === 'claim_quest') {
      gameSocket.claimQuest(ev.questId);
      soundFX.playCoin();
      const q = QUEST_DEFINITIONS.find((x) => x.id === ev.questId);
      showDialogueToast(
        q ? `🎁 Nhận thưởng: +${q.rewardGold} Vàng 🪙 • +${q.rewardExp} EXP ⭐` : '🎁 Đã nhận thưởng nhiệm vụ!'
      );
    } else if (ev.type === 'open_quest_modal') {
      openQuestModal();
    } else if (ev.type === 'open_shop_modal') {
      openShopModal(ev.tab);
    } else if (ev.type === 'open_master_modal') {
      openMasterModal();
    } else if (ev.type === 'open_tower_modal') {
      openTowerModal();
    } else if (ev.type === 'open_story_modal') {
      openStoryModal();
    } else if (ev.type === 'chat_lore') {
      appendChatMessage({
        id: `lore_${Date.now()}`,
        channel: 'Hệ Thống',
        sender: 'Cốt Truyện',
        text: ev.text,
        timestamp: Date.now(),
      });
    }
  },
});
let lbTab: 'speed' | 'power' = 'speed';
let latestDoanhTraiInfo: DoanhTraiLobbyInfo | null = null;
let latestLeaderboard: LeaderboardPayload | null = null;
let contextTargetPlayer: PlayerState | null = null;
let contextMenuOpenedAt = 0;
let pendingInvite: SocialInvitePayload | null = null;
let activeTradeView: TradeSessionView | null = null;
let selectedTradeItemIndices = new Set<number>();
let selectedCostumeId = 'ct_kiem_khach';
let previewPoseMode: 'idle' | 'run' | 'punch' | 'blast' | 'fly' = 'idle';
let previewAnimTimer: number | null = null;
let shopActiveTab: 'shop' | 'bag' | 'enhance' = 'shop';
let selectedEnhanceSlot: EquipSlot = 'weapon';
let enhanceUseCharm = false;
let isForgingAnim = false;
let isChatFocused = false;

let currentClassId: MartialClassId | null = null;
let latestSelfPlayer: PlayerState | null = null;
let lastUpgradeRenderKey = '';
let lastQuestRenderKey = '';
let lastShopRenderKey = '';
let lastChestRenderKey = '';
let lastMasterRenderKey = '';
let lastCostumeRenderKey = '';
let lastMountRenderKey = '';
let lastStoryRenderKey = '';

// DOM references
const lobbyOverlay = document.getElementById('lobby-overlay')!;
const classGrid = document.getElementById('class-grid')!;
const nameInput = document.getElementById('player-name-input') as HTMLInputElement;
const btnStart = document.getElementById('btn-start-game')!;
const btnGuestPlay = document.getElementById('btn-guest-play')!;
const authTabLogin = document.getElementById('auth-tab-login')!;
const authTabRegister = document.getElementById('auth-tab-register')!;
const authUsernameInput = document.getElementById('auth-username') as HTMLInputElement;
const authPasswordInput = document.getElementById('auth-password') as HTMLInputElement;
const registerNameWrap = document.getElementById('register-name-wrap')!;
const registerClassSection = document.getElementById('register-class-section')!;
const authErrorEl = document.getElementById('auth-error')!;

let authMode: 'login' | 'register' = 'login';
let loggedInUsername: string | undefined = undefined;

const hudLayer = document.getElementById('hud-layer')!;
const hudPlayerCard = document.getElementById('hud-player-card')!;
const hudUpgradePill = document.getElementById('hud-upgrade-pill') as HTMLButtonElement;
const hudAvatar = document.getElementById('hud-avatar') as HTMLImageElement;
const hudName = document.getElementById('hud-player-name')!;
const hudLevel = document.getElementById('hud-player-level')!;
const hudHpFill = document.getElementById('hud-hp-fill')!;
const hudHpText = document.getElementById('hud-hp-text')!;
const hudMpFill = document.getElementById('hud-mp-fill')!;
const hudMpText = document.getElementById('hud-mp-text')!;
const hudClassBadge = document.getElementById('hud-class-badge')!;
const hudExpText = document.getElementById('hud-exp-text')!;
const hudExpFill = document.getElementById('hud-exp-fill')!;
const hudGoldText = document.getElementById('hud-gold-text')!;
const hudGemsText = document.getElementById('hud-gems-text')!;
const respawnBanner = document.getElementById('respawn-banner')!;
const questTracker = document.getElementById('quest-tracker')!;
const btnOpenBag = document.getElementById('btn-open-bag')!;
const btnOpenCostume = document.getElementById('btn-open-costume')!;
const btnOpenMount = document.getElementById('btn-open-mount')!;
const btnOpenStory = document.getElementById('btn-open-story')!;
const btnToggleTouch = document.getElementById('btn-toggle-touch')!;
const btnToggleMenuDrawer = document.getElementById('btn-toggle-menu-drawer')!;
const hudMenuDrawer = document.getElementById('hud-menu-drawer')!;
const menuChatDot = document.getElementById('menu-chat-dot')!;
const btnToggleChat = document.getElementById('btn-toggle-chat')!;
const chatPanel = document.getElementById('chat-panel')!;
const btnCloseChat = document.getElementById('btn-close-chat')!;
const mobileControls = document.getElementById('mobile-controls')!;
const btnOpenAdmin = document.getElementById('btn-open-admin')!;
const btnQuickMute = document.getElementById('btn-quick-mute')!;

const bossHpPanel = document.getElementById('boss-hp-panel')!;
const bossHpName = document.getElementById('boss-hp-name')!;
const bossHpNumbers = document.getElementById('boss-hp-numbers')!;
const bossHpFill = document.getElementById('boss-hp-fill')!;

const comboCounter = document.getElementById('combo-counter')!;
const comboCountNum = document.getElementById('combo-count-num')!;

const minimapTitle = document.getElementById('minimap-title')!;
const minimapLegend = document.getElementById('minimap-legend')!;
const minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
const minimapCtx = minimapCanvas.getContext('2d')!;

const skillIconPunch = document.getElementById('skill-icon-punch') as HTMLImageElement;
const skillIconBlast = document.getElementById('skill-icon-blast') as HTMLImageElement;
const skillIconTactical = document.getElementById('skill-icon-tactical') as HTMLImageElement;
const skillIconUltimate = document.getElementById('skill-icon-ultimate') as HTMLImageElement;
const skillIconFinisher = document.getElementById('skill-icon-finisher') as HTMLImageElement;
const skillNamePunch = document.getElementById('skill-name-punch')!;
const skillNameBlast = document.getElementById('skill-name-blast')!;
const skillNameTactical = document.getElementById('skill-name-tactical')!;
const skillNameUltimate = document.getElementById('skill-name-ultimate')!;
const skillNameFinisher = document.getElementById('skill-name-finisher')!;
const skillCdPunch = document.getElementById('skill-cd-punch')!;
const skillCdBlast = document.getElementById('skill-cd-blast')!;
const skillCdTactical = document.getElementById('skill-cd-tactical')!;
const skillCdUltimate = document.getElementById('skill-cd-ultimate')!;
const skillCdFinisher = document.getElementById('skill-cd-finisher')!;
const skillCdDash = document.getElementById('skill-cd-dash')!;
const skillSlotPunch = document.getElementById('skill-slot-punch')!;
const skillSlotBlast = document.getElementById('skill-slot-blast')!;
const skillSlotTactical = document.getElementById('skill-slot-tactical')!;
const skillSlotUltimate = document.getElementById('skill-slot-ultimate')!;
const skillSlotFinisher = document.getElementById('skill-slot-finisher')!;
const skillSlotDash = document.getElementById('skill-slot-dash')!;
const skillLvPunch = document.getElementById('skill-lv-punch')!;
const skillLvBlast = document.getElementById('skill-lv-blast')!;

const chatMessages = document.getElementById('chat-messages')!;
const chatInput = document.getElementById('chat-input') as HTMLInputElement;
const btnChatSend = document.getElementById('btn-chat-send')!;

// Modals
const upgradeModal = document.getElementById('upgrade-modal')!;
const upgradeAvatar = document.getElementById('upgrade-avatar') as HTMLImageElement;
const upgradeSubtitle = document.getElementById('upgrade-subtitle')!;
const upgradeAvailableExp = document.getElementById('upgrade-available-exp')!;
const upgradeCurrentSummary = document.getElementById('upgrade-current-summary')!;
const upgradeList = document.getElementById('upgrade-list')!;
const upgradeFeedback = document.getElementById('upgrade-feedback')!;
const btnCloseUpgrade = document.getElementById('btn-close-upgrade')!;
const btnBreakthrough = document.getElementById('btn-breakthrough-level') as HTMLButtonElement;

const questModal = document.getElementById('quest-modal')!;
const questList = document.getElementById('quest-list')!;
const questFeedback = document.getElementById('quest-feedback')!;
const btnCloseQuest = document.getElementById('btn-close-quest')!;

const shopModal = document.getElementById('shop-modal')!;
const shopGoldSubtitle = document.getElementById('shop-gold-subtitle')!;
const tabShop = document.getElementById('tab-shop')!;
const tabBag = document.getElementById('tab-bag')!;
const tabEnhance = document.getElementById('tab-enhance')!;
const shopContent = document.getElementById('shop-content')!;
const bagContent = document.getElementById('bag-content')!;
const enhanceContent = document.getElementById('enhance-content')!;
const shopFeedback = document.getElementById('shop-feedback')!;
const btnCloseShop = document.getElementById('btn-close-shop')!;

const chestModal = document.getElementById('chest-modal')!;
const chestBagGrid = document.getElementById('chest-bag-grid')!;
const chestStorageGrid = document.getElementById('chest-storage-grid')!;
const chestFeedback = document.getElementById('chest-feedback')!;
const btnCloseChest = document.getElementById('btn-close-chest')!;

const masterModal = document.getElementById('master-modal')!;
const masterGoldSubtitle = document.getElementById('master-gold-subtitle')!;
const masterBookList = document.getElementById('master-book-list')!;
const masterFeedback = document.getElementById('master-feedback')!;
const btnCloseMaster = document.getElementById('btn-close-master')!;

const costumeModal = document.getElementById('costume-modal')!;
const costumeListEl = document.getElementById('costume-list')!;
const costumePreviewRarity = document.getElementById('costume-preview-rarity')!;
const costumePreviewImg = document.getElementById('costume-preview-img') as HTMLImageElement;
const costumePreviewName = document.getElementById('costume-preview-name')!;
const costumePreviewStats = document.getElementById('costume-preview-stats')!;
const costumePreviewDesc = document.getElementById('costume-preview-desc')!;
const costumePreviewActions = document.getElementById('costume-preview-actions')!;
const costumeFeedback = document.getElementById('costume-feedback')!;
const btnCloseCostume = document.getElementById('btn-close-costume')!;

const adminModal = document.getElementById('admin-modal')!;
const btnAdminGodMode = document.getElementById('btn-admin-godmode')!;
const adminFeedback = document.getElementById('admin-feedback')!;
const btnCloseAdmin = document.getElementById('btn-close-admin')!;

const mountModal = document.getElementById('mount-modal')!;
const mountListEl = document.getElementById('mount-list')!;
const mountFeedback = document.getElementById('mount-feedback')!;
const btnCloseMount = document.getElementById('btn-close-mount')!;

const escMenu = document.getElementById('esc-menu')!;
const btnResume = document.getElementById('btn-resume-game')!;
const btnToggleSound = document.getElementById('btn-toggle-sound')!;

function saveStorageState(p: PlayerState): void {
  try {
    const key = `vohiep_save_${p.name}`;
    localStorage.setItem(
      key,
      JSON.stringify({
        chest: p.chest || [],
        inventory: p.inventory || [],
        weapon: p.equippedWeapon || null,
        armor: p.equippedArmor || null,
        pants: p.equippedPants || null,
        head: p.equippedHead || null,
        costume: p.equippedCostume || null,
        unlockedCostumes: p.unlockedCostumes || [],
        skillLevels: p.skillLevels || { punch: 1, blast: 1 },
      })
    );
  } catch {
    // ignore storage errors
  }
}

function loadStorageState(name: string): {
  chest: string[];
  inventory: string[];
  weapon: string | null;
  armor: string | null;
  pants: string | null;
  head: string | null;
  costume: string | null;
  unlockedCostumes: string[];
  skillLevels: { punch: number; blast: number };
} {
  try {
    const raw = localStorage.getItem(`vohiep_save_${name}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        chest: parsed.chest || [],
        inventory: parsed.inventory || [],
        weapon: parsed.weapon || null,
        armor: parsed.armor || null,
        pants: parsed.pants || null,
        head: parsed.head || null,
        costume: parsed.costume || null,
        unlockedCostumes: parsed.unlockedCostumes || [],
        skillLevels: parsed.skillLevels || { punch: 1, blast: 1 },
      };
    }
  } catch {
    // ignore
  }
  return {
    chest: [],
    inventory: [],
    weapon: null,
    armor: null,
    pants: null,
    head: null,
    costume: null,
    unlockedCostumes: [],
    skillLevels: { punch: 1, blast: 1 },
  };
}

function closeAllModals(): void {
  isMenuOpen = false;
  isUpgradeOpen = false;
  isQuestOpen = false;
  isShopOpen = false;
  isChestOpen = false;
  isMasterOpen = false;
  isCostumeOpen = false;
  isAdminOpen = false;
  isMountOpen = false;
  isStoryOpen = false;
  isStoryIntroOpen = false;
  isTowerOpen = false;
  isTradeOpen = false;
  isDiscipleOpen = false;
  dialogueManager.close();
  if (previewAnimTimer !== null) {
    clearInterval(previewAnimTimer);
    previewAnimTimer = null;
  }
  escMenu.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  questModal.classList.add('hidden');
  shopModal.classList.add('hidden');
  chestModal.classList.add('hidden');
  masterModal.classList.add('hidden');
  costumeModal.classList.add('hidden');
  adminModal.classList.add('hidden');
  mountModal.classList.add('hidden');
  storyModal.classList.add('hidden');
  storyIntroModal.classList.add('hidden');
  towerModal.classList.add('hidden');
  tradeModal.classList.add('hidden');
  discipleModal.classList.add('hidden');
  hidePlayerContextMenu();
}

const discipleModal = document.getElementById('disciple-modal')!;
const btnCloseDisciple = document.getElementById('btn-close-disciple')!;
const btnOpenDisciple = document.getElementById('btn-open-disciple')!;
const discipleBody = document.getElementById('disciple-body')!;
const discipleFeedback = document.getElementById('disciple-feedback')!;

function renderDiscipleModal(): void {
  if (!latestSelfPlayer) return;
  const d = latestSelfPlayer.disciple;
  if (!d) {
    discipleBody.innerHTML = `
      <div style="text-align:center;padding:18px 10px;background:rgba(12,18,30,0.85);border:1px solid #3c5470;border-radius:10px;">
        <div style="font-size:36px;margin-bottom:6px;">🥋</div>
        <div style="font-size:15px;font-weight:800;color:#ffe066;margin-bottom:6px;">Bạn chưa thu phục Tiểu Sư Đệ!</div>
        <div style="font-size:12.5px;color:#ced4da;line-height:1.5;">
          Hãy đi về <b>mép trái Làng Linh Thú</b> qua cổng vào <b>Vô Ảnh Ma Cốc</b>,<br/>
          đánh bại Siêu Boss <b style="color:#ff8787;">Hắc Sát Ma Tôn (380.000 HP)</b> để nhận ngẫu nhiên 1 Tiểu Sư Đệ (Thiết Quyền / Phong Ảnh / Hỏa Linh)!
        </div>
      </div>
    `;
    return;
  }

  const clsDef = CLASS_DEFINITIONS[d.classId];
  const rank = getDiscipleRankTitle(d.level);
  const expPct = Math.min(100, Math.round((d.exp / Math.max(1, d.maxExp)) * 100));
  const modes: Array<{ id: DiscipleMode; icon: string; label: string; desc: string }> = [
    { id: 'attack', icon: '⚔️', label: 'Tấn Công', desc: 'Tự lao vào đánh quái/Boss & cày EXP' },
    { id: 'protect', icon: '🛡️', label: 'Bảo Vệ & Bơm Khí', desc: 'Chặn địch & hồi +15% HP / +25 KI mỗi 12s' },
    { id: 'follow', icon: '👣', label: 'Đi Theo', desc: 'Chạy theo sau lưng Sư Phụ, không đánh quái' },
    { id: 'rest', icon: '💤', label: 'Nghỉ Ngơi', desc: 'Thu đệ tử về tông môn (ẩn khỏi màn hình)' },
  ];

  discipleBody.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;padding:12px;background:rgba(14,22,36,0.92);border:1.5px solid #d4a34b;border-radius:10px;">
      <div style="width:74px;height:74px;border-radius:10px;border:2px solid #ffd43b;background:#0c1422;overflow:hidden;display:flex;align-items:center;justify-content:center;">
        <div style="width:70px;height:70px;background:url('/assets/disciple/sheet8_disciple_${d.classId}.png') 0 0 / 560px 70px no-repeat;"></div>
      </div>
      <div style="flex:1;">
        <div style="font-size:15px;font-weight:900;color:#ffe066;">${d.name} <span style="font-size:12px;color:#74c0fc;">Lv.${d.level}</span></div>
        <div style="font-size:12px;color:#69db7c;font-weight:700;">Cảnh giới: ${rank} • Phái ${clsDef.name}</div>
        <div style="font-size:12px;color:#dee2e6;margin-top:3px;">Sức công Đệ Tử: <b>${d.atk}</b> (+25–55% công Sư Phụ) • Cộng hưởng: <b style="color:#ffd43b;">+10% HP & +10% Công</b></div>
        <div style="margin-top:6px;height:8px;background:#111827;border-radius:99px;overflow:hidden;border:1px solid #334155;">
          <div style="height:100%;width:${expPct}%;background:linear-gradient(90deg,#38d9ff,#69db7c);"></div>
        </div>
        <div style="font-size:11px;color:#adb5bd;margin-top:2px;">EXP Sư Đệ: ${d.exp}/${d.maxExp} (${expPct}%)</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
      ${modes
        .map(
          (m) => `
        <button type="button" class="btn-admin-act btn-disciple-mode" data-mode="${m.id}" style="${
          d.mode === m.id ? 'border-color:#69db7c;box-shadow:0 0 12px rgba(105,219,124,0.45);background:linear-gradient(180deg,#1a4028,#0f2618);' : ''
        }text-align:left;padding:10px;">
          <div style="font-size:13px;font-weight:800;">${m.icon} ${m.label} ${d.mode === m.id ? '✓' : ''}</div>
          <div style="font-size:11px;font-weight:500;color:#ced4da;margin-top:2px;">${m.desc}</div>
        </button>`
        )
        .join('')}
    </div>
  `;

  discipleBody.querySelectorAll('.btn-disciple-mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn as HTMLElement).dataset.mode as DiscipleMode;
      gameSocket.setDiscipleMode(mode);
      discipleFeedback.style.color = '#69db7c';
      discipleFeedback.textContent = `Đã chuyển Tiểu Sư Đệ sang chế độ: ${mode.toUpperCase()}!`;
    });
  });
}

function openDiscipleModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isDiscipleOpen = true;
  discipleFeedback.textContent = '';
  renderDiscipleModal();
  discipleModal.classList.remove('hidden');
}

btnCloseDisciple.addEventListener('click', closeAllModals);
btnOpenDisciple.addEventListener('click', () => {
  closeMenuDrawer();
  openDiscipleModal();
});
discipleModal.addEventListener('click', (e) => {
  if (e.target === discipleModal) closeAllModals();
});

function renderClassSelection(): void {
  classGrid.innerHTML = '';
  const order: MartialClassId[] = ['thiet_quyen', 'phong_anh', 'hoa_linh'];

  for (const cid of order) {
    const def = CLASS_DEFINITIONS[cid];
    const card = document.createElement('div');
    card.className = `class-card ${cid === selectedClass ? 'selected' : ''}`;
    card.innerHTML = `
      <div class="class-card-header" style="background:${def.primaryColor}">${def.name}</div>
      <div class="class-card-top">
        <img class="class-portrait" src="${getPortraitDataUrl(cid)}" alt="${def.name}" />
        <div class="class-stats">
          <div>HP: <b>${def.maxHp}</b></div>
          <div>Đấm (J): <b>${def.skills.punch.damage}</b></div>
          <div>Chưởng (K): <b>${def.skills.blast.damage}</b></div>
          <div>Tốc độ: <b>${def.speed}</b></div>
        </div>
      </div>
      <div class="class-skills">
        <div class="class-skill-item">
          <img src="${getSkillIconDataUrl(cid, 'punch')}" alt="J" />
          <span><b>[J] ${def.skills.punch.name}</b> (${def.skills.punch.cooldownMs / 1000}s)</span>
        </div>
        <div class="class-skill-item">
          <img src="${getSkillIconDataUrl(cid, 'blast')}" alt="K" />
          <span><b>[K] ${def.skills.blast.name}</b> (${def.skills.blast.cooldownMs / 1000}s)</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedClass = cid;
      renderClassSelection();
    });
    classGrid.appendChild(card);
  }
}

function updateClassIcons(classId: MartialClassId): void {
  if (currentClassId === classId) return;
  currentClassId = classId;
  const def = CLASS_DEFINITIONS[classId];
  hudAvatar.src = getPortraitDataUrl(classId);
  hudClassBadge.textContent = def.name;
  skillIconPunch.src = getSkillIconDataUrl(classId, 'punch');
  skillIconBlast.src = getSkillIconDataUrl(classId, 'blast');
  if (def.skills.tactical.iconPath) skillIconTactical.src = def.skills.tactical.iconPath;
  if (def.skills.ultimate.iconPath) skillIconUltimate.src = def.skills.ultimate.iconPath;
  skillIconFinisher.src = getFinisherIconDataUrl(classId);
  skillNamePunch.textContent = def.skills.punch.name;
  skillNameBlast.textContent = def.skills.blast.name;
  skillNameTactical.textContent = def.skills.tactical.name;
  skillNameUltimate.textContent = def.skills.ultimate.name;
  skillNameFinisher.textContent = def.skills.finisher.name;
  cooldownEnds.punch = 0;
  cooldownEnds.blast = 0;
  cooldownEnds.tactical = 0;
  cooldownEnds.ultimate = 0;
  cooldownEnds.finisher = 0;
}

const cooldownEnds: Record<SkillType | 'dash', number> = { punch: 0, blast: 0, tactical: 0, ultimate: 0, finisher: 0, dash: 0 };

function startCooldownTicker(): void {
  const tick = () => {
    const now = performance.now();
    (['punch', 'blast', 'tactical', 'ultimate', 'finisher', 'dash'] as Array<SkillType | 'dash'>).forEach((sk) => {
      const el =
        sk === 'punch'
          ? skillCdPunch
          : sk === 'blast'
            ? skillCdBlast
            : sk === 'tactical'
              ? skillCdTactical
              : sk === 'ultimate'
                ? skillCdUltimate
                : sk === 'finisher'
                  ? skillCdFinisher
                  : skillCdDash;
      const remain = cooldownEnds[sk] - now;
      if (remain > 0) {
        el.classList.remove('hidden');
        el.textContent = (remain / 1000).toFixed(1);
      } else {
        el.classList.add('hidden');
      }
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

let comboCount = 0;
let comboHideTimer: number | null = null;
function triggerComboHit(): void {
  comboCount += 1;
  comboCountNum.textContent = String(comboCount);
  comboCounter.classList.remove('hidden', 'combo-hot', 'combo-insane');
  if (comboCount >= 10) comboCounter.classList.add('combo-insane');
  else if (comboCount >= 5) comboCounter.classList.add('combo-hot');

  comboCounter.style.transform = 'scale(1.24)';
  setTimeout(() => (comboCounter.style.transform = 'scale(1)'), 90);

  if (comboHideTimer !== null) clearTimeout(comboHideTimer);
  comboHideTimer = window.setTimeout(() => {
    comboCount = 0;
    comboCounter.classList.add('hidden');
  }, 3400);
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const redAnnounceBanner = document.getElementById('red-announcement-banner')!;
const redAnnounceText = document.getElementById('red-announcement-text')!;
const mapChatBar = document.getElementById('map-chat-bar')!;
const mapChatInput = document.getElementById('map-chat-input') as HTMLInputElement;
const btnMapChatSend = document.getElementById('btn-map-chat-send')!;
const btnAutoGrind = document.getElementById('btn-auto-grind')!;
const btnOpenMapChat = document.getElementById('btn-open-map-chat')!;
let isMapChatOpen = false;
let redAnnounceTimer: number | null = null;

function showRedAnnouncement(text: string): void {
  redAnnounceText.textContent = text;
  redAnnounceBanner.classList.remove('hidden');
  soundFX.playLevelUp();
  if (redAnnounceTimer !== null) clearTimeout(redAnnounceTimer);
  redAnnounceTimer = window.setTimeout(() => {
    redAnnounceBanner.classList.add('hidden');
  }, 7500);
}

function openMapChatBar(): void {
  isMapChatOpen = true;
  mapChatBar.classList.remove('hidden');
  mapChatInput.value = '';
  mapChatInput.focus();
}

function closeMapChatBar(): void {
  isMapChatOpen = false;
  mapChatBar.classList.add('hidden');
  mapChatInput.blur();
}

function submitMapChat(): void {
  const txt = mapChatInput.value.trim();
  if (txt) {
    gameSocket.sendChat(txt, 'map');
  }
  closeMapChatBar();
}

function appendChatMessage(msg: ChatMessage): void {
  const row = document.createElement('div');
  row.className = 'chat-msg';
  if (msg.channel === 'Loa Đỏ') {
    row.innerHTML = `<span class="chat-channel-red">[🔥 LOA ĐỎ]</span> <span style="color:#ffd8a8;font-weight:700;">${escapeHtml(msg.text)}</span>`;
    showRedAnnouncement(msg.text);
  } else if (msg.channel === 'Hệ Thống') {
    row.innerHTML = `<span class="chat-channel-sys">[Hệ Thống]</span> <span>${escapeHtml(msg.text)}</span>`;
  } else if (msg.channel === 'Map') {
    row.innerHTML = `<span class="chat-channel-map">[Map]</span> <span class="chat-sender">${escapeHtml(msg.sender)}:</span> <span>${escapeHtml(msg.text)}</span>`;
    if (msg.playerId) {
      activeScene?.showPlayerSpeechBubble(msg.playerId, msg.text);
    }
  } else {
    row.innerHTML = `<span class="chat-channel-world">[Thế Giới]</span> <span class="chat-sender">${escapeHtml(msg.sender)}:</span> <span>${escapeHtml(msg.text)}</span>`;
    if (msg.playerId) {
      activeScene?.showPlayerSpeechBubble(msg.playerId, msg.text);
    }
  }
  chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  if (chatPanel.classList.contains('hidden') && msg.channel !== 'Map') {
    menuChatDot.classList.remove('hidden');
  }
}

function drawMinimap(snapshot: WorldSnapshot, selfId: string, currentMap: MapId): void {
  const W = minimapCanvas.width;
  const H = minimapCanvas.height;
  const mapW = MAP_CONFIGS[currentMap].width;
  minimapCtx.clearRect(0, 0, W, H);

  minimapCtx.fillStyle =
    currentMap === 'lang_linh_thu'
      ? '#1c3b34'
      : currentMap === 'vo_dai_ty_thi'
        ? '#4a1525'
        : currentMap === 'map_thien_tien_dao'
          ? '#1c6ea4'
          : currentMap === 'cam_dia_van_yeu'
            ? '#1b1230'
            : currentMap === 'cam_dia_ma_thu'
              ? '#24101f'
              : '#1b4332';
  minimapCtx.fillRect(0, 0, W, H - 14);
  minimapCtx.fillStyle =
    currentMap === 'lang_linh_thu'
      ? '#8d99ae'
      : currentMap === 'vo_dai_ty_thi'
        ? '#ffd43b'
        : currentMap === 'map_thien_tien_dao'
          ? '#69db7c'
          : currentMap === 'cam_dia_van_yeu'
            ? '#7048e8'
            : currentMap === 'cam_dia_ma_thu'
              ? '#a61e4d'
              : '#40916c';
  minimapCtx.fillRect(0, H - 14, W, 4);
  minimapCtx.fillStyle =
    currentMap === 'cam_dia_van_yeu' ? '#2c1e4a' : currentMap === 'map_thien_tien_dao' ? '#c28b59' : '#6f4019';
  minimapCtx.fillRect(0, H - 10, W, 10);

  if (
    currentMap === 'rung_linh_thu' ||
    currentMap === 'cam_dia_van_yeu' ||
    currentMap === 'cam_dia_ma_thu' ||
    currentMap === 'map_thien_tien_dao'
  ) {
    if (currentMap === 'map_thien_tien_dao') {
      // Safe Zone A (Bến Mây) highlight + NPCs on Minimap
      minimapCtx.fillStyle = 'rgba(116, 192, 252, 0.28)';
      minimapCtx.fillRect(0, 0, (680 / mapW) * W, H - 14);
      minimapCtx.fillStyle = '#339af0';
      minimapCtx.fillRect((270 / mapW) * W - 1.5, H - 20, 3, 6);
      minimapCtx.fillRect((500 / mapW) * W - 1.5, H - 20, 3, 6);
      minimapCtx.fillRect((3060 / mapW) * W - 1.5, H - 20, 3, 6);
      minimapCtx.fillRect((3840 / mapW) * W - 1.5, H - 20, 3, 6);
    }
    for (const m of snapshot.monsters) {
      if (!m.alive || m.mapId !== currentMap) continue;
      const mx = (m.x / mapW) * W;
      const isBoss = m.type === 'dai_ma_vuong' || m.type === 'ma_ton_van_cot' || m.type === 'cuu_vi_ho_tien';
      minimapCtx.fillStyle =
        m.type === 'cuu_vi_ho_tien'
          ? '#ff8787'
          : m.type === 'tien_nu_hoa_dao'
            ? '#f783ac'
            : m.type === 'tinh_linh_may'
              ? '#74c0fc'
              : m.type === 'ho_ly_tieu' || m.type === 'tho_ngoc'
                ? '#ffd43b'
                : m.type === 'gau_truc_dao_tac'
                  ? '#69db7c'
                  : m.type === 'ma_ton_van_cot'
                    ? '#da77f2'
                    : m.type === 'dai_ma_vuong'
                      ? '#ff2a5f'
                      : m.type === 'huyet_anh_yeu'
                        ? '#f06595'
                        : m.type === 'cu_ma_nham_giap'
                          ? '#9775fa'
                          : m.type === 'lang_ma_u_anh'
                            ? '#b197fc'
                            : m.type === 'ma_thu'
                              ? '#cc5de8'
                              : m.type === 'soi_rung'
                                ? '#ff922b'
                                : '#ff595e';
      const sz = isBoss ? 8 : 4;
      const my =
        m.type === 'huyet_anh_yeu' || m.type === 'tinh_linh_may' || m.type === 'tien_nu_hoa_dao'
          ? H - 30
          : H - 20 - (sz - 4) / 2;
      minimapCtx.fillRect(mx - sz / 2, my, sz, sz + 1);
    }
  } else {
    // NPCs (blue: Trưởng Làng, Thợ Rèn, Đại Sư Võ Quán), Chest (red), Dummies (yellow)
    minimapCtx.fillStyle = '#339af0';
    minimapCtx.fillRect((VILLAGE_NPCS.QUEST_X / mapW) * W - 2, H - 20, 4, 6);
    minimapCtx.fillRect((VILLAGE_NPCS.SHOP_X / mapW) * W - 2, H - 20, 4, 6);
    minimapCtx.fillRect((VILLAGE_NPCS.MASTER_X / mapW) * W - 2, H - 20, 4, 6);
    minimapCtx.fillStyle = '#cc5de8';
    minimapCtx.fillRect((VILLAGE_NPCS.TOWER_X / mapW) * W - 2, H - 22, 5, 8);
    minimapCtx.fillStyle = '#ff6b6b';
    minimapCtx.fillRect((VILLAGE_NPCS.CHEST_X / mapW) * W - 2, H - 20, 5, 5);
    minimapCtx.fillStyle = '#ffd43b';
    for (const dx of VILLAGE_NPCS.DUMMY_POSITIONS) {
      minimapCtx.fillRect((dx / mapW) * W - 1.5, H - 19, 3, 5);
    }
  }

  for (const p of snapshot.players) {
    if (p.mapId !== currentMap) continue;
    const px = (p.x / mapW) * W;
    minimapCtx.fillStyle = p.id === selfId ? '#51cf66' : '#339af0';
    minimapCtx.beginPath();
    minimapCtx.arc(px, H - 20, p.id === selfId ? 4 : 3, 0, Math.PI * 2);
    minimapCtx.fill();
  }
}

// --- 1. Upgrade Modal (Fixed: no 50ms DOM wipe!) ---
function canAffordAnyUpgrade(player: PlayerState): boolean {
  const lvCost = getLevelBreakthroughCost(player.level);
  if (Math.max(player.availableExp || 0, player.exp || 0) >= lvCost) return true;
  const keys: StatUpgradeType[] = ['hp', 'punch', 'blast', 'speed'];
  return keys.some((stat) => {
    const cfg = STAT_UPGRADE_CONFIGS[stat];
    const lv = player.upgrades?.[stat] || 0;
    return lv < cfg.maxLevel && (player.availableExp || 0) >= getUpgradeCost(stat, lv);
  });
}

function renderUpgradeModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const renderKey = `${p.classId}|${p.level}|${p.exp}|${p.availableExp}|${p.maxHp}|${p.equippedWeapon}|${p.equippedArmor}|${p.equippedPants}|${p.equippedHead}|${JSON.stringify(p.upgrades)}`;
  if (!force && renderKey === lastUpgradeRenderKey) return;
  lastUpgradeRenderKey = renderKey;

  const def = CLASS_DEFINITIONS[p.classId];
  const upg = p.upgrades || { hp: 0, punch: 0, blast: 0, speed: 0 };
  const equipped = [p.equippedWeapon, p.equippedArmor, p.equippedPants, p.equippedHead]
    .map((id) => (id ? EQUIPMENT_DEFINITIONS[id] : null))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const gearAtk = equipped.reduce((s, it) => s + (it.bonusAtk || 0), 0);
  const gearSpeed = equipped.reduce((s, it) => s + (it.bonusSpeed || 0), 0);
  const gearDef = equipped.reduce((s, it) => s + (it.bonusDef || 0), 0);

  const totalPunch =
    def.skills.punch.damage + (p.level - 1) * 3 + upg.punch * STAT_UPGRADE_CONFIGS.punch.bonusPerLevel + gearAtk;
  const totalBlast =
    def.skills.blast.damage + (p.level - 1) * 5 + upg.blast * STAT_UPGRADE_CONFIGS.blast.bonusPerLevel + gearAtk;
  const totalSpeed = def.speed + upg.speed * STAT_UPGRADE_CONFIGS.speed.bonusPerLevel + gearSpeed;

  upgradeAvatar.src = getPortraitDataUrl(p.classId);
  upgradeSubtitle.textContent = `${p.name} • ${def.name} • Lv.${p.level}`;
  upgradeAvailableExp.textContent = `${p.availableExp || 0} EXP`;

  const lvCost = getLevelBreakthroughCost(p.level);
  const canBreak = Math.max(p.availableExp || 0, p.exp || 0) >= lvCost;
  btnBreakthrough.textContent = `⚡ Đột Phá Lv.${p.level + 1} (${lvCost} EXP)`;
  btnBreakthrough.disabled = !canBreak;

  upgradeCurrentSummary.innerHTML = `
    <span class="summary-pill">HP: <b>${p.maxHp}</b></span>
    <span class="summary-pill">Giáp: <b>${gearDef}</b></span>
    <span class="summary-pill">Đấm (J): <b>${totalPunch}</b></span>
    <span class="summary-pill">Chưởng (K): <b>${totalBlast}</b></span>
    <span class="summary-pill">Tốc độ: <b>${totalSpeed}</b></span>
  `;

  const statOrder: StatUpgradeType[] = ['hp', 'punch', 'blast', 'speed'];
  upgradeList.innerHTML = '';

  for (const stat of statOrder) {
    const cfg = STAT_UPGRADE_CONFIGS[stat];
    const lv = upg[stat] || 0;
    const isMax = lv >= cfg.maxLevel;
    const cost = getUpgradeCost(stat, lv);
    const affordable = !isMax && (p.availableExp || 0) >= cost;

    const item = document.createElement('div');
    item.className = 'upgrade-item';
    item.innerHTML = `
      <div>
        <div class="upgrade-item-top">
          <span class="upgrade-item-name">${cfg.name}</span>
          <span class="upgrade-item-lv">Cấp ${lv}/${cfg.maxLevel}</span>
        </div>
        <div class="upgrade-item-desc">${cfg.description}</div>
        <div class="upgrade-item-bonus">+${cfg.bonusPerLevel} ${cfg.statLabel} mỗi cấp</div>
      </div>
      <button type="button" class="btn-upgrade-stat" data-stat="${stat}" ${affordable ? '' : 'disabled'}>
        ${isMax ? 'ĐÃ TỐI ĐA' : `Nâng Cấp (${cost} EXP)`}
      </button>
    `;

    const btn = item.querySelector('.btn-upgrade-stat') as HTMLButtonElement;
    btn.addEventListener('click', () => gameSocket.upgradeStat(stat));
    upgradeList.appendChild(item);
  }
}

function openUpgradeModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isUpgradeOpen = true;
  upgradeFeedback.textContent = '';
  renderUpgradeModal(true);
  upgradeModal.classList.remove('hidden');
}

// --- 2. Quest Modal & Story Lore ---
const questElderDialogue = document.getElementById('quest-elder-dialogue')!;
const storyModal = document.getElementById('story-modal')!;
const btnCloseStory = document.getElementById('btn-close-story')!;
const btnReplayIntro = document.getElementById('btn-replay-intro')!;
const storyProgressSubtitle = document.getElementById('story-progress-subtitle')!;
const storyPrologueBox = document.getElementById('story-prologue-box')!;
const storyChaptersList = document.getElementById('story-chapters-list')!;
const storyIntroModal = document.getElementById('story-intro-modal')!;
const storyIntroTitle = document.getElementById('story-intro-title')!;
const storyIntroSubtitle = document.getElementById('story-intro-subtitle')!;
const storyIntroBody = document.getElementById('story-intro-body')!;
const btnEnterJianghu = document.getElementById('btn-enter-jianghu')!;

function getStoryProgress(p: PlayerState): { claimedCount: number; currentChapter: number; allDone: boolean } {
  const claimedCount = QUEST_DEFINITIONS.filter((q) => p.quests?.[q.id]?.status === 'claimed').length;
  const nextQuest = QUEST_DEFINITIONS.find((q) => p.quests?.[q.id]?.status !== 'claimed');
  return {
    claimedCount,
    currentChapter: nextQuest ? nextQuest.chapter : 4,
    allDone: !nextQuest,
  };
}

function renderStoryModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const key = JSON.stringify(p.quests);
  if (!force && key === lastStoryRenderKey) return;
  lastStoryRenderKey = key;

  const prog = getStoryProgress(p);
  storyProgressSubtitle.textContent = prog.allDone
    ? `🏆 Đã hoàn thành toàn bộ chính tuyến (${prog.claimedCount}/${QUEST_DEFINITIONS.length} nhiệm vụ)!`
    : `Tiến độ chính tuyến: ${prog.claimedCount}/${QUEST_DEFINITIONS.length} nhiệm vụ • Đang ở Chương ${prog.currentChapter}`;

  storyPrologueBox.innerHTML = `<strong style="color:#ffd43b;">📜 Lời Mở Đầu — ${STORY_PROLOGUE.title}:</strong> ${STORY_PROLOGUE.paragraphs[0]} ${STORY_PROLOGUE.paragraphs[1]}`;

  storyChaptersList.innerHTML = '';
  for (const ch of STORY_CHAPTERS) {
    const unlocked = !ch.requiredQuestId || p.quests?.[ch.requiredQuestId]?.status === 'claimed' || p.isAdmin;
    const chClaimed = ch.questIds.filter((qid) => p.quests?.[qid]?.status === 'claimed').length;
    const chCompleted = chClaimed >= ch.questIds.length;
    const isCurrent = unlocked && !chCompleted && ch.chapter === prog.currentChapter;

    const card = document.createElement('div');
    card.className = `story-chapter-card ${chCompleted ? 'completed' : isCurrent ? 'active' : !unlocked ? 'locked' : ''}`;
    const badgeColor = chCompleted ? '#69db7c' : isCurrent ? '#ffd43b' : '#868e96';
    const badgeText = chCompleted
      ? `✅ Hoàn Thành (${chClaimed}/${ch.questIds.length})`
      : isCurrent
        ? `⚔️ Đang Hành Hiệp (${chClaimed}/${ch.questIds.length})`
        : unlocked
          ? `📖 Đã Mở (${chClaimed}/${ch.questIds.length})`
          : '🔒 Chưa Mở Khóa';

    card.innerHTML = `
      <div class="story-chapter-top">
        <h4>${ch.title}</h4>
        <span class="story-chapter-badge" style="color:${badgeColor};">${badgeText}</span>
      </div>
      <div class="story-chapter-meta">${ch.subtitle} • Trùm Chương: ${ch.bossName}</div>
      <p class="story-chapter-summary">${unlocked ? ch.summary : 'Hoàn thành chương trước để giải mã chương sử ký này và mở đường tới vùng đất mới.'}</p>
      ${unlocked ? `<div style="font-size:12px;color:#ffe066;font-style:italic;">💬 Lời Trưởng Làng: ${ch.elderAdvice}</div>` : ''}
    `;
    storyChaptersList.appendChild(card);
  }
}

function openStoryModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isStoryOpen = true;
  renderStoryModal(true);
  storyModal.classList.remove('hidden');
}

function openStoryIntroModal(): void {
  closeAllModals();
  isStoryIntroOpen = true;
  storyIntroTitle.textContent = STORY_PROLOGUE.title;
  storyIntroSubtitle.textContent = STORY_PROLOGUE.subtitle;
  storyIntroBody.innerHTML = STORY_PROLOGUE.paragraphs.map((text) => `<p>${text}</p>`).join('');
  storyIntroModal.classList.remove('hidden');
}

function renderQuestModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const key = JSON.stringify(p.quests);
  if (!force && key === lastQuestRenderKey) return;
  lastQuestRenderKey = key;

  const prog = getStoryProgress(p);
  const currentChDef = STORY_CHAPTERS.find((c) => c.chapter === prog.currentChapter) || STORY_CHAPTERS[0];
  questElderDialogue.innerHTML = prog.allDone
    ? `<strong>👴 Trưởng Làng (Hoàn Thành Thiên Ma Phá Ấn):</strong> “Tiểu hiệp đã tái phong ấn Đại Ma Vương, danh chấn giang hồ! Con có thể tiếp tục săn Boss thu thập Linh Bảo hoặc cùng đồng đạo tỷ thí!”`
    : `<strong>👴 Trưởng Làng (${currentChDef.title}):</strong> ${currentChDef.elderAdvice}`;

  questList.innerHTML = '';
  for (const qDef of QUEST_DEFINITIONS) {
    const st = p.quests?.[qDef.id] || { questId: qDef.id, status: 'available', progress: 0 };
    const prevClaimed = !qDef.requiredQuestId || p.quests?.[qDef.requiredQuestId]?.status === 'claimed';
    const isLocked = !prevClaimed && st.status === 'available';
    const row = document.createElement('div');
    row.className = 'quest-row';
    if (isLocked) row.style.opacity = '0.58';

    let btnHtml = '';
    if (isLocked) {
      btnHtml = `<button type="button" class="btn-secondary" disabled>🔒 Chưa Mở Khóa</button>`;
    } else if (st.status === 'available') {
      btnHtml = `<button type="button" class="btn-primary btn-quest-act" data-act="accept" data-id="${qDef.id}">Nhận Nhiệm Vụ</button>`;
    } else if (st.status === 'active') {
      btnHtml = `<button type="button" class="btn-secondary" disabled>Đang làm (${st.progress}/${qDef.targetCount})</button>`;
    } else if (st.status === 'completed') {
      btnHtml = `<button type="button" class="btn-breakthrough btn-quest-act" data-act="claim" data-id="${qDef.id}">🎁 Trả Nhiệm Vụ</button>`;
    } else {
      btnHtml = `<button type="button" class="btn-secondary" disabled>✓ Đã Hoàn Thành</button>`;
    }

    const tierBadge = MAP_UNLOCK_REQUIREMENTS[qDef.mapId]?.tierLabel || '';
    const unlockBadge = qDef.unlocksMapId
      ? `<span style="color:#ffd43b;font-weight:700;margin-left:6px;">🔓 Mở ${MAP_CONFIGS[qDef.unlocksMapId].name}</span>`
      : '';

    row.innerHTML = `
      <div class="quest-row-info">
        <h4>${qDef.title}${unlockBadge}</h4>
        <div style="font-size:11px;color:#74c0fc;margin-bottom:2px;">Chương ${qDef.chapter} • ${tierBadge}</div>
        <p>${qDef.description}</p>
        <div class="quest-reward">Thưởng: +${qDef.rewardGold} Vàng 🪙 • +${qDef.rewardExp} EXP</div>
      </div>
      <div>${btnHtml}</div>
    `;
    const actBtn = row.querySelector('.btn-quest-act') as HTMLButtonElement | null;
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        if (actBtn.dataset.act === 'accept') {
          gameSocket.acceptQuest(qDef.id);
          questFeedback.style.color = '#ffe066';
          questFeedback.textContent = qDef.introDialogue;
          appendChatMessage({
            id: `lore_${Date.now()}`,
            channel: 'Hệ Thống',
            sender: 'Cốt Truyện',
            text: qDef.introDialogue,
            timestamp: Date.now(),
          });
        } else {
          gameSocket.claimQuest(qDef.id);
          questFeedback.style.color = '#69db7c';
          questFeedback.textContent = qDef.completeDialogue;
          appendChatMessage({
            id: `lore_${Date.now()}`,
            channel: 'Hệ Thống',
            sender: 'Cốt Truyện',
            text: qDef.completeDialogue,
            timestamp: Date.now(),
          });
        }
      });
    }
    questList.appendChild(row);
  }
}

function updateQuestTracker(p: PlayerState): void {
  const active = QUEST_DEFINITIONS.filter((q) => {
    const st = p.quests?.[q.id];
    return st && (st.status === 'active' || st.status === 'completed');
  });
  if (active.length === 0) {
    questTracker.classList.add('hidden');
    return;
  }
  questTracker.classList.remove('hidden');
  questTracker.innerHTML = active
    .map((q) => {
      const st = p.quests[q.id];
      if (st.status === 'completed') {
        return `<div>✅ <b>${q.title}</b> (Về gặp Trưởng Làng!)</div>`;
      }
      return `<div>📜 <b>${q.title}</b>: ${st.progress}/${q.targetCount}</div>`;
    })
    .join('');
}

function openQuestModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isQuestOpen = true;
  questFeedback.textContent = '';
  renderQuestModal(true);
  questModal.classList.remove('hidden');
}

let shopFilterClass: MartialClassId = 'thiet_quyen';
let shopFilterSlot: 'all' | 'weapon' | 'armor' | 'pants' | 'head' = 'all';

function getWeaponCategoryLabel(cls: MartialClassId): string {
  if (cls === 'thiet_quyen') return '🥊 Găng Tay / Vũ Khí';
  if (cls === 'phong_anh') return '🗡️ Kiếm / Vũ Khí';
  return '🔥 Quyền Sáo / Vũ Khí';
}

// --- 3. Shop & Inventory Modal (Sorted by Class & Slot Category!) ---
function renderShopModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const buffSecKey = p.buffAtkUntil && p.buffAtkUntil > Date.now() ? Math.ceil((p.buffAtkUntil - Date.now()) / 1000) : 0;
  const key = `${shopActiveTab}|${shopFilterClass}|${shopFilterSlot}|${selectedEnhanceSlot}|${enhanceUseCharm}|${isForgingAnim}|${p.gold}|${p.equippedWeapon}|${p.equippedArmor}|${p.equippedPants}|${p.equippedHead}|${p.inventory.join(',')}|${JSON.stringify(p.eventItems || {})}|${JSON.stringify(p.enhanceLevels || {})}|${JSON.stringify(p.enhanceMaterials || {})}|${p.bonusEventHp || 0}|${p.bonusEventAtk || 0}|${buffSecKey}`;
  if (!force && key === lastShopRenderKey) return;
  lastShopRenderKey = key;

  shopGoldSubtitle.textContent = `Vàng hiện có: ${p.gold.toLocaleString('vi-VN')} 🪙 • Chọn Phái & Loại Trang Bị hoặc đập Cường Hóa (+7→+10 mở Hào Quang)!`;
  tabShop.classList.toggle('active', shopActiveTab === 'shop');
  tabBag.classList.toggle('active', shopActiveTab === 'bag');
  tabEnhance.classList.toggle('active', shopActiveTab === 'enhance');
  shopContent.classList.toggle('hidden', shopActiveTab !== 'shop');
  bagContent.classList.toggle('hidden', shopActiveTab !== 'bag');
  enhanceContent.classList.toggle('hidden', shopActiveTab !== 'enhance');

  const slotNames: Record<string, string> = {
    weapon: shopFilterClass === 'thiet_quyen' ? 'Găng Tay' : shopFilterClass === 'phong_anh' ? 'Kiếm' : shopFilterClass === 'hoa_linh' ? 'Quyền Sáo' : 'Vũ Khí',
    armor: 'Áo Giáp',
    pants: 'Quần',
    head: 'Mũ / Phụ Kiện',
  };

  if (shopActiveTab === 'shop') {
    shopContent.innerHTML = '';

    // 1. Class Selector Bar + 2. Slot Category Filter Bar
    const filterWrap = document.createElement('div');
    filterWrap.className = 'shop-filter-wrap';
    const classTabs: Array<{ id: MartialClassId; label: string }> = [
      { id: 'thiet_quyen', label: `🥊 Thiết Quyền${p.classId === 'thiet_quyen' ? ' ★' : ''}` },
      { id: 'phong_anh', label: `🌪️ Phong Ảnh${p.classId === 'phong_anh' ? ' ★' : ''}` },
      { id: 'hoa_linh', label: `🔥 Hỏa Linh${p.classId === 'hoa_linh' ? ' ★' : ''}` },
    ];
    const slotTabs: Array<{ id: 'all' | 'weapon' | 'armor' | 'pants' | 'head'; label: string }> = [
      { id: 'all', label: '📦 Tất Cả' },
      { id: 'weapon', label: getWeaponCategoryLabel(shopFilterClass) },
      { id: 'armor', label: '🛡️ Áo Giáp' },
      { id: 'pants', label: '👖 Quần' },
      { id: 'head', label: '👑 Mũ / Đầu' },
    ];
    filterWrap.innerHTML = `
      <div class="shop-filter-row">
        ${classTabs
          .map(
            (ct) =>
              `<button type="button" class="shop-pill shop-class-pill ${shopFilterClass === ct.id ? 'active' : ''}" data-cls="${ct.id}">${ct.label}</button>`
          )
          .join('')}
      </div>
      <div class="shop-filter-row">
        ${slotTabs
          .map(
            (st) =>
              `<button type="button" class="shop-pill shop-slot-pill ${shopFilterSlot === st.id ? 'active' : ''}" data-slot="${st.id}">${st.label}</button>`
          )
          .join('')}
      </div>
    `;
    filterWrap.querySelectorAll('.shop-class-pill').forEach((b) => {
      b.addEventListener('click', () => {
        shopFilterClass = (b as HTMLElement).dataset.cls as MartialClassId;
        renderShopModal(true);
      });
    });
    filterWrap.querySelectorAll('.shop-slot-pill').forEach((b) => {
      b.addEventListener('click', () => {
        shopFilterSlot = (b as HTMLElement).dataset.slot as 'all' | 'weapon' | 'armor' | 'pants' | 'head';
        renderShopModal(true);
      });
    });
    shopContent.appendChild(filterWrap);

    // Filter items by selected class & slot
    const allItems = Object.values(EQUIPMENT_DEFINITIONS).filter((it) => it.classId === shopFilterClass);

    const slotOrder: Array<'weapon' | 'armor' | 'pants' | 'head'> =
      shopFilterSlot === 'all' ? ['weapon', 'armor', 'pants', 'head'] : [shopFilterSlot];

    const slotHeaders: Record<'weapon' | 'armor' | 'pants' | 'head', string> = {
      weapon: getWeaponCategoryLabel(shopFilterClass),
      armor: '🛡️ ÁO GIÁP / CHIẾN BÀO',
      pants: '👖 QUẦN / CHIẾN KHỐ',
      head: '👑 MŨ / VƯƠNG MIỆN / PHỤ KIỆN ĐẦU',
    };

    let shownCount = 0;
    for (const slotKey of slotOrder) {
      const groupItems = allItems
        .filter((it) => it.slot === slotKey)
        .sort((a, b) => (b.gearTier || 0) - (a.gearTier || 0) || b.price - a.price);
      if (groupItems.length === 0) continue;

      const secHeader = document.createElement('div');
      secHeader.className = 'shop-section-header';
      secHeader.innerHTML = `<span>${slotHeaders[slotKey]}</span><span class="shop-section-count">${groupItems.length} món</span>`;
      shopContent.appendChild(secHeader);

      for (const item of groupItems) {
        shownCount++;
        const canBuy = p.gold >= item.price;
        const isT9 = (item.gearTier || 0) >= 9;
        const card = document.createElement('div');
        card.className = `upgrade-item shop-item-card${isT9 ? ' shop-item-tier9' : ''}`;
        const stats: string[] = [];
        if (item.bonusHp) stats.push(`+${item.bonusHp} HP`);
        if (item.bonusDef) stats.push(`+${item.bonusDef} Giáp`);
        if (item.bonusAtk) stats.push(`+${item.bonusAtk} Công`);
        if (item.bonusSpeed) stats.push(`+${item.bonusSpeed} Tốc độ`);

        const tierLabel = isT9
          ? '⭐ THẦN TRANG PHÁI'
          : item.gearTier
            ? `Bậc ${item.gearTier}`
            : 'Cơ bản';

        card.innerHTML = `
          <div class="shop-item-row">
            <img class="shop-item-icon" src="${getEquipmentIconUrl(item.id)}" alt="${item.name}" />
            <div class="shop-item-meta">
              <div class="upgrade-item-top">
                <span class="upgrade-item-name" style="color:${item.color}">${item.name}</span>
                <span class="upgrade-item-lv" style="${isT9 ? 'background:rgba(255,212,59,0.22);border-color:#ffd43b;color:#ffe066;' : ''}">${tierLabel} • ${slotNames[item.slot]}</span>
              </div>
              <div class="upgrade-item-bonus">${stats.join(' • ')}</div>
              <div class="upgrade-item-desc">${item.description}</div>
            </div>
          </div>
          <button type="button" class="btn-upgrade-stat" ${canBuy ? '' : 'disabled'}>
            Mua (${item.price.toLocaleString('vi-VN')} Vàng 🪙)
          </button>
        `;
        const btn = card.querySelector('button')!;
        btn.addEventListener('click', () => gameSocket.buyItem(item.id));
        shopContent.appendChild(card);
      }
    }

    if (shownCount === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'text-align:center;padding:24px;color:#adb5bd;font-size:13px;';
      empty.textContent = 'Không có trang bị nào trong phân loại này — hãy thử chọn "Tất Cả" hoặc mục "Thần Trang Chung"!';
      shopContent.appendChild(empty);
    }
  } else if (shopActiveTab === 'bag') {
    const slotList: Array<{ key: 'armor' | 'pants' | 'head' | 'weapon'; label: string; itemId: string | null }> = [
      { key: 'armor', label: 'Áo Giáp', itemId: p.equippedArmor },
      { key: 'pants', label: 'Quần', itemId: p.equippedPants },
      { key: 'head', label: 'Mũ / Phụ Kiện', itemId: p.equippedHead },
      { key: 'weapon', label: 'Vũ Khí', itemId: p.equippedWeapon },
    ];

    const slotsHtml = slotList
      .map((s) => {
        const it = s.itemId ? EQUIPMENT_DEFINITIONS[s.itemId] : null;
        const enhLv = p.enhanceLevels?.[s.key] || 0;
        const framePath = getEnhanceFramePath(enhLv);
        return `
          <div class="equipped-slot">
            <div class="equipped-slot-left">
              ${
                it
                  ? `<div class="equip-icon-framed">
                      <img class="equip-slot-icon" src="${getEquipmentIconUrl(it.id)}" alt="${it.name}" />
                      ${framePath ? `<img class="equip-frame-overlay" src="${framePath}" alt="+${enhLv}" />` : ''}
                      ${enhLv > 0 ? `<span class="equip-enh-badge">+${enhLv}</span>` : ''}
                    </div>`
                  : `<div class="equip-slot-placeholder">${s.label[0]}</div>`
              }
              <div>
                <div class="equip-slot-label">${s.label}${enhLv > 0 ? ` <b style="color:#ffd43b">(+${enhLv})</b>` : ''}</div>
                <b style="color:${it?.color || '#868e96'}">${it ? it.name : 'Chưa mặc'}</b>
              </div>
            </div>
            ${it ? `<button type="button" class="btn-secondary btn-unequip" data-slot="${s.key}">Tháo</button>` : ''}
          </div>
        `;
      })
      .join('');

    const buffSec = p.buffAtkUntil && p.buffAtkUntil > Date.now() ? Math.ceil((p.buffAtkUntil - Date.now()) / 1000) : 0;
    const eventItemsHtml = Object.values(EVENT_ITEM_DEFINITIONS)
      .map((ev) => {
        const qty = p.eventItems?.[ev.id] || 0;
        return `
          <div class="upgrade-item shop-item-card" style="padding:8px 10px;">
            <div class="shop-item-row">
              <img class="shop-item-icon" src="${ev.iconPath}" alt="${ev.name}" style="width:48px;height:48px;border-color:${ev.rarityColor};" />
              <div class="shop-item-meta">
                <div class="upgrade-item-top">
                  <span class="upgrade-item-name" style="color:${ev.rarityColor}">${ev.name}</span>
                  <span class="upgrade-item-lv" style="color:${qty > 0 ? '#69db7c' : '#868e96'}">Đang có: x${qty}</span>
                </div>
                <div class="upgrade-item-desc" style="font-size:11.5px;">${ev.description}</div>
              </div>
            </div>
            <button type="button" class="btn-upgrade-stat btn-use-event" data-evid="${ev.id}" ${qty > 0 ? '' : 'disabled'}>
              ${qty > 0 ? '⚡ Sử Dụng Ngay' : 'Săn Quái Để Nhặt'}
            </button>
          </div>
        `;
      })
      .join('');

    bagContent.innerHTML = `
      <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(255,212,59,0.08);border:1px solid rgba(255,212,59,0.3);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <b style="color:#ffe066;font-size:13px;">🎁 Vật Phẩm Sự Kiện (Rơi từ Quái & Boss)</b>
          <span style="font-size:11.5px;color:#69db7c;">Đã cộng vĩnh viễn: +${p.bonusEventHp || 0} HP • +${p.bonusEventAtk || 0} Công${buffSec > 0 ? ` • 🔥 Cuồng Nộ ${buffSec}s` : ''}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">${eventItemsHtml}</div>
      </div>
      <div class="equipped-bar">${slotsHtml}</div>
      <div class="item-grid" id="bag-items-grid"></div>
    `;

    bagContent.querySelectorAll('.btn-use-event').forEach((btn) => {
      btn.addEventListener('click', () => {
        const evId = (btn as HTMLElement).dataset.evid!;
        gameSocket.useEventItem(evId);
      });
    });

    bagContent.querySelectorAll('.btn-unequip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = (btn as HTMLElement).dataset.slot as 'armor' | 'pants' | 'head' | 'weapon';
        gameSocket.unequipSlot(slot);
      });
    });

    const grid = bagContent.querySelector('#bag-items-grid')!;
    for (let i = 0; i < 12; i++) {
      const id = p.inventory[i];
      const slot = document.createElement('div');
      if (id && EQUIPMENT_DEFINITIONS[id]) {
        const eq = EQUIPMENT_DEFINITIONS[id];
        slot.className = 'grid-slot';
        slot.innerHTML = `
          <img class="grid-item-icon" src="${getEquipmentIconUrl(eq.id)}" alt="${eq.name}" />
          <span style="color:${eq.color}">${eq.name}</span>
          <small style="color:#69db7c">Trang bị</small>
        `;
        slot.addEventListener('click', () => gameSocket.equipItem(eq.id));
      } else {
        slot.className = 'grid-slot empty';
        slot.textContent = 'Trống';
      }
      grid.appendChild(slot);
    }
  } else {
    // 🔨 TAB 3: CƯỜNG HÓA TRANG BỊ (+1 -> +10) & HÀO QUANG ĐẬP ĐỒ
    const mats = p.enhanceMaterials || { stone_basic: 0, stone_epic: 0, stone_mythic: 0, charm_protect: 0 };
    const matIds: EnhanceMaterialId[] = ['stone_basic', 'stone_epic', 'stone_mythic', 'charm_protect'];

    const matStripHtml = matIds
      .map((mid) => {
        const m = ENHANCE_MATERIALS[mid];
        const qty = mats[mid] || 0;
        const canBuy = m.shopPrice && p.gold >= m.shopPrice;
        return `
          <div class="enhance-mat-card">
            <img class="enhance-mat-img" src="${m.iconPath}" alt="${m.name}" />
            <div class="enhance-mat-info">
              <div class="enhance-mat-name" style="color:${m.color}">${m.name}</div>
              <div class="enhance-mat-qty">Đang có: <b>x${qty}</b></div>
            </div>
            ${
              m.shopPrice
                ? `<button type="button" class="btn-buy-mat" data-mat="${mid}" ${canBuy ? '' : 'disabled'}>Mua (${m.shopPrice.toLocaleString('vi-VN')} 🪙)</button>`
                : `<span class="enhance-mat-drop-tag">Rơi Boss</span>`
            }
          </div>
        `;
      })
      .join('');

    const slotDefs: Array<{ key: EquipSlot; label: string; itemId: string | null }> = [
      { key: 'weapon', label: 'Vũ Khí', itemId: p.equippedWeapon },
      { key: 'armor', label: 'Áo Giáp', itemId: p.equippedArmor },
      { key: 'pants', label: 'Quần', itemId: p.equippedPants },
      { key: 'head', label: 'Mũ / Đầu', itemId: p.equippedHead },
    ];

    const slotCardsHtml = slotDefs
      .map((s) => {
        const it = s.itemId ? EQUIPMENT_DEFINITIONS[s.itemId] : null;
        const lv = p.enhanceLevels?.[s.key] || 0;
        const fp = getEnhanceFramePath(lv);
        const active = selectedEnhanceSlot === s.key;
        return `
          <button type="button" class="enhance-slot-btn ${active ? 'active' : ''}" data-eslot="${s.key}">
            <div class="equip-icon-framed equip-icon-lg">
              ${it ? `<img class="equip-slot-icon" src="${getEquipmentIconUrl(it.id)}" alt="${it.name}" />` : `<div class="equip-slot-placeholder">${s.label[0]}</div>`}
              ${fp ? `<img class="equip-frame-overlay" src="${fp}" alt="+${lv}" />` : ''}
              ${lv > 0 ? `<span class="equip-enh-badge">+${lv}</span>` : ''}
            </div>
            <div class="enhance-slot-title">${s.label}</div>
            <div class="enhance-slot-item" style="color:${it?.color || '#868e96'}">${it ? it.name : 'Chưa mặc'}</div>
          </button>
        `;
      })
      .join('');

    const selSlotDef = slotDefs.find((s) => s.key === selectedEnhanceSlot) || slotDefs[0];
    const selItem = selSlotDef.itemId ? EQUIPMENT_DEFINITIONS[selSlotDef.itemId] : null;
    const curLv = p.enhanceLevels?.[selectedEnhanceSlot] || 0;
    const nextLv = curLv + 1;
    const cfg = ENHANCE_LEVEL_CONFIGS[nextLv];
    const curFrame = getEnhanceFramePath(curLv);
    const nextFrame = cfg ? getEnhanceFramePath(nextLv) : curFrame;
    const curPct = Math.round((getEnhanceBonusMultiplier(curLv) - 1) * 100);
    const nextPct = cfg ? Math.round((getEnhanceBonusMultiplier(nextLv) - 1) * 100) : curPct;

    let anvilBodyHtml = '';
    if (!selItem) {
      anvilBodyHtml = `<div class="enhance-empty-warn">⚠️ Ô <b>${selSlotDef.label}</b> chưa mặc trang bị! Hãy mua ở Cửa Hàng và mặc trong Túi Đồ trước khi cường hóa.</div>`;
    } else if (!cfg) {
      anvilBodyHtml = `
        <div class="enhance-max-banner">
          <div class="equip-icon-framed equip-icon-xl">
            <img class="equip-slot-icon" src="${getEquipmentIconUrl(selItem.id)}" alt="${selItem.name}" />
            ${curFrame ? `<img class="equip-frame-overlay" src="${curFrame}" alt="+10" />` : ''}
            <span class="equip-enh-badge">+10</span>
          </div>
          <h3 style="color:#ff6b6b;margin:6px 0 2px;">🔥 ${selItem.name} ĐÃ ĐẠT CỰC HẠN +10!</h3>
          <p style="color:#ffd43b;font-size:12.5px;">Tăng +${curPct}% toàn bộ chỉ số gốc • Kích hoạt Hào Quang Đỏ Rực Cực Phẩm!</p>
        </div>
      `;
    } else {
      const reqMat = ENHANCE_MATERIALS[cfg.materialId];
      const haveMat = mats[cfg.materialId] || 0;
      const haveCharm = mats.charm_protect || 0;
      const canForge = !isForgingAnim && p.gold >= cfg.goldCost && haveMat >= cfg.materialQty;
      const auraHint =
        nextLv === 7
          ? '✨ Đạt +7 mở Hào Quang Xanh Lam quanh nhân vật!'
          : nextLv === 8
            ? '🔮 Đạt +8 mở Vòng Phù Văn Tím Huyền Ảo!'
            : nextLv === 9
              ? '👑 Đạt +9 mở Hào Quang Vàng Kim Đế Vương!'
              : nextLv === 10
                ? '🔥 Đạt +10 mở Hào Quang Đỏ Rực Thần Vương!'
                : 'Đạt +7 trở lên sẽ phát sáng Hào Quang quanh nhân vật!';

      anvilBodyHtml = `
        <div class="enhance-preview-row">
          <div class="enhance-preview-col">
            <div class="equip-icon-framed equip-icon-xl ${isForgingAnim ? 'enhance-forging' : ''}">
              <img class="equip-slot-icon" src="${getEquipmentIconUrl(selItem.id)}" alt="${selItem.name}" />
              ${curFrame ? `<img class="equip-frame-overlay" src="${curFrame}" alt="+${curLv}" />` : ''}
              ${curLv > 0 ? `<span class="equip-enh-badge">+${curLv}</span>` : ''}
            </div>
            <div class="enhance-lv-label">Hiện tại: <b>+${curLv}</b> (+${curPct}%)</div>
          </div>
          <div class="enhance-arrow">➔</div>
          <div class="enhance-preview-col">
            <div class="equip-icon-framed equip-icon-xl">
              <img class="equip-slot-icon" src="${getEquipmentIconUrl(selItem.id)}" alt="${selItem.name}" />
              ${nextFrame ? `<img class="equip-frame-overlay" src="${nextFrame}" alt="+${nextLv}" />` : ''}
              <span class="equip-enh-badge">+${nextLv}</span>
            </div>
            <div class="enhance-lv-label" style="color:#69db7c">Mục tiêu: <b>+${nextLv}</b> (+${nextPct}%)</div>
          </div>
        </div>

        <div class="enhance-req-row">
          <span>🎲 Tỷ lệ thành công: <b style="color:${cfg.successRate >= 0.7 ? '#69db7c' : cfg.successRate >= 0.4 ? '#ffd43b' : '#ff6b6b'}">${Math.round(cfg.successRate * 100)}%</b></span>
          <span>🪙 Vàng: <b style="color:${p.gold >= cfg.goldCost ? '#ffd43b' : '#ff6b6b'}">${cfg.goldCost.toLocaleString('vi-VN')}</b></span>
          <span><img src="${reqMat.iconPath}" class="enhance-inline-icon" alt="" /> <b style="color:${haveMat >= cfg.materialQty ? reqMat.color : '#ff6b6b'}">${reqMat.name} (${haveMat}/${cfg.materialQty})</b></span>
        </div>

        ${
          cfg.canDemote
            ? `<label class="enhance-charm-check">
                <input type="checkbox" id="chk-enhance-charm" ${enhanceUseCharm && haveCharm > 0 ? 'checked' : ''} ${haveCharm > 0 ? '' : 'disabled'} />
                <img src="${ENHANCE_MATERIALS.charm_protect.iconPath}" class="enhance-inline-icon" alt="" />
                <span>Dùng <b>Bùa Bảo Hộ</b> (Đang có x${haveCharm}) — chống tụt cấp nếu rèn xịt!</span>
              </label>`
            : `<div class="enhance-safe-note">🛡️ Cấp +1 → +4 an toàn 100% không bị tụt cấp khi rèn xịt.</div>`
        }

        <div class="enhance-aura-hint">${auraHint}</div>

        <button type="button" id="btn-do-enhance" class="btn-enhance-forge" ${canForge ? '' : 'disabled'}>
          ${isForgingAnim ? '🔥 ĐANG RÈN... KENG! KENG!' : `🔨 ĐẬP CƯỜNG HÓA +${curLv} → +${nextLv}`}
        </button>
      `;
    }

    enhanceContent.innerHTML = `
      <div class="enhance-mat-strip">${matStripHtml}</div>
      <div class="enhance-slot-grid">${slotCardsHtml}</div>
      <div class="enhance-anvil-card">${anvilBodyHtml}</div>
    `;

    enhanceContent.querySelectorAll('.btn-buy-mat').forEach((b) => {
      b.addEventListener('click', () => {
        const matId = (b as HTMLElement).dataset.mat as EnhanceMaterialId;
        gameSocket.buyEnhanceMaterial(matId);
      });
    });

    enhanceContent.querySelectorAll('.enhance-slot-btn').forEach((b) => {
      b.addEventListener('click', () => {
        selectedEnhanceSlot = (b as HTMLElement).dataset.eslot as EquipSlot;
        renderShopModal(true);
      });
    });

    const chkCharm = enhanceContent.querySelector('#chk-enhance-charm') as HTMLInputElement | null;
    if (chkCharm) {
      chkCharm.addEventListener('change', () => {
        enhanceUseCharm = chkCharm.checked;
      });
    }

    const btnForge = enhanceContent.querySelector('#btn-do-enhance') as HTMLButtonElement | null;
    if (btnForge) {
      btnForge.addEventListener('click', () => {
        if (isForgingAnim) return;
        isForgingAnim = true;
        shopFeedback.style.color = '#ffd43b';
        shopFeedback.textContent = '🔥 Đang nung lò rèn... Keng! Keng!';
        soundFX.playPunch();
        renderShopModal(true);
        const slotToForge = selectedEnhanceSlot;
        const useCharmNow = enhanceUseCharm && (mats.charm_protect || 0) > 0;
        window.setTimeout(() => {
          isForgingAnim = false;
          gameSocket.enhanceForge(slotToForge, useCharmNow);
        }, 780);
      });
    }
  }
}

function openShopModal(tab: 'shop' | 'bag' | 'enhance' = 'shop'): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  shopActiveTab = tab;
  isShopOpen = true;
  if (tab === 'shop') {
    shopFilterClass = latestSelfPlayer.classId;
    shopFilterSlot = 'all';
  }
  shopFeedback.textContent = '';
  renderShopModal(true);
  shopModal.classList.remove('hidden');
}

// --- 4. Chest Modal ---
function renderChestModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const key = `${p.inventory.join(',')}|${p.chest.join(',')}`;
  if (!force && key === lastChestRenderKey) return;
  lastChestRenderKey = key;

  chestBagGrid.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const id = p.inventory[i];
    const slot = document.createElement('div');
    if (id && EQUIPMENT_DEFINITIONS[id]) {
      const eq = EQUIPMENT_DEFINITIONS[id];
      slot.className = 'grid-slot';
      slot.innerHTML = `<img class="grid-item-icon" src="${getEquipmentIconUrl(eq.id)}" alt="${eq.name}" /><span style="color:${eq.color}">${eq.name}</span><small>→ Cất</small>`;
      slot.addEventListener('click', () => gameSocket.moveChestItem('to_chest', i));
    } else {
      slot.className = 'grid-slot empty';
      slot.textContent = 'Trống';
    }
    chestBagGrid.appendChild(slot);
  }

  chestStorageGrid.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const id = p.chest[i];
    const slot = document.createElement('div');
    if (id && EQUIPMENT_DEFINITIONS[id]) {
      const eq = EQUIPMENT_DEFINITIONS[id];
      slot.className = 'grid-slot';
      slot.innerHTML = `<img class="grid-item-icon" src="${getEquipmentIconUrl(eq.id)}" alt="${eq.name}" /><span style="color:${eq.color}">${eq.name}</span><small>← Lấy</small>`;
      slot.addEventListener('click', () => gameSocket.moveChestItem('to_inventory', i));
    } else {
      slot.className = 'grid-slot empty';
      slot.textContent = 'Trống';
    }
    chestStorageGrid.appendChild(slot);
  }
}

function openChestModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isChestOpen = true;
  chestFeedback.textContent = '';
  renderChestModal(true);
  chestModal.classList.remove('hidden');
}

// --- 5. Đại Sư Võ Quán – Skill Book Shop Modal (Max Lv.5) ---
function renderMasterModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const lvs = p.skillLevels || { punch: 1, blast: 1 };
  const key = `${p.classId}|${p.gold}|${lvs.punch}|${lvs.blast}`;
  if (!force && key === lastMasterRenderKey) return;
  lastMasterRenderKey = key;

  masterGoldSubtitle.textContent = `Vàng hiện có: ${p.gold.toLocaleString('vi-VN')} 🪙 • Nâng lên Lv.5 (MAX) để kích hoạt chiêu TO GẤP 5 LẦN!`;
  const classDef = CLASS_DEFINITIONS[p.classId];
  const skills: Array<'punch' | 'blast'> = ['punch', 'blast'];
  masterBookList.innerHTML = '';

  for (const sk of skills) {
    const sDef = classDef.skills[sk];
    const curLv = lvs[sk] || 1;
    const isMax = curLv >= SKILL_MAX_LEVEL;
    const nextLv = curLv + 1;
    const cost = SKILL_BOOK_COSTS[nextLv] || 1500;
    const canBuy = !isMax && p.gold >= cost;

    const bonusDesc = isMax
      ? 'ĐÃ ĐẠT CẢNH GIỚI TỐI THƯỢNG: x3 Sát thương, -20% Hồi chiêu, Chiêu TO GẤP 5 LẦN!'
      : nextLv === SKILL_MAX_LEVEL
        ? '🔥 ĐỘT PHÁ LV.5 (MAX): Sát thương x3 Lv.1, -20% Hồi chiêu, Hiệu ứng & Hitbox TO GẤP 5 LẦN!'
        : `Nâng lên Lv.${nextLv}: +25% Sát thương, tăng tầm & kích thước hiệu ứng chiêu.`;

    const card = document.createElement('div');
    card.className = 'upgrade-item';
    card.innerHTML = `
      <div class="shop-item-row">
        <img class="shop-item-icon" src="${getSkillIconDataUrl(p.classId, sk)}" alt="${sDef.name}" />
        <div class="shop-item-meta">
          <div class="upgrade-item-top">
            <span class="upgrade-item-name">📖 Bí Kíp ${sDef.name} [${sDef.key}]</span>
            <span class="upgrade-item-lv">${isMax ? 'MAX Lv.5' : `Lv.${curLv}/${SKILL_MAX_LEVEL}`}</span>
          </div>
          <div class="upgrade-item-bonus">${bonusDesc}</div>
        </div>
      </div>
      ${
        isMax
          ? `<button type="button" class="btn-skill-max" disabled>★ ĐÃ ĐẠT MAX ★</button>`
          : `<button type="button" class="btn-upgrade-stat" ${canBuy ? '' : 'disabled'}>Mua & Nâng Cấp Lv.${nextLv} (${cost.toLocaleString('vi-VN')} Vàng 🪙)</button>`
      }
    `;
    const btn = card.querySelector('.btn-upgrade-stat') as HTMLButtonElement | null;
    if (btn) {
      btn.addEventListener('click', () => gameSocket.upgradeSkillBook(sk));
    }
    masterBookList.appendChild(card);
  }
}

function openMasterModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isMasterOpen = true;
  masterFeedback.textContent = '';
  renderMasterModal(true);
  masterModal.classList.remove('hidden');
}

// --- 6. Hệ Thống Cải Trang (Costume List + Live Animated Preview) ---
let previewRunFlip = false;
function updateCostumePreviewImage(): void {
  if (!COSTUME_DEFINITIONS[selectedCostumeId]) {
    selectedCostumeId = Object.keys(COSTUME_DEFINITIONS)[0];
  }
  let pose: CostumePose = 'idle';
  if (previewPoseMode === 'run') pose = previewRunFlip ? 'run1' : 'run2';
  else if (previewPoseMode === 'punch') pose = previewRunFlip ? 'attack1' : 'attack2';
  else if (previewPoseMode === 'blast') pose = 'skill';
  else if (previewPoseMode === 'fly') pose = 'run2';
  costumePreviewImg.src = getCostumePreviewDataUrl(selectedCostumeId, pose);
}

function renderCostumeModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const key = `${selectedCostumeId}|${p.gold}|${p.gems}|${p.equippedCostume}|${(p.unlockedCostumes || []).join(',')}`;
  if (!force && key === lastCostumeRenderKey) return;
  lastCostumeRenderKey = key;

  costumeListEl.innerHTML = '';
  for (const cDef of Object.values(COSTUME_DEFINITIONS)) {
    const owned = (p.unlockedCostumes || []).includes(cDef.id);
    const equipped = p.equippedCostume === cDef.id;
    const row = document.createElement('div');
    row.className = `costume-row ${cDef.id === selectedCostumeId ? 'selected' : ''}`;
    const priceText = owned
      ? equipped
        ? '✅ Đang mặc'
        : '✔ Đã sở hữu'
      : `${cDef.priceGold.toLocaleString('vi-VN')} Vàng${cDef.priceGems ? ` + ${cDef.priceGems} 💎` : ''}`;

    row.innerHTML = `
      <img class="costume-row-thumb" src="${getCostumePreviewDataUrl(cDef.id, 'idle')}" alt="${cDef.name}" />
      <div class="costume-row-info">
        <div class="upgrade-item-top">
          <span class="upgrade-item-name" style="color:${cDef.rarityColor}">${cDef.name}</span>
          <span class="upgrade-item-lv" style="color:${cDef.rarityColor};border-color:${cDef.rarityColor}">${cDef.rarityLabel}</span>
        </div>
        <div class="upgrade-item-bonus">+${cDef.bonusHp} HP • +${cDef.bonusAtk} Công • +${cDef.bonusSpeed} Tốc</div>
        <div class="upgrade-item-desc">${priceText}</div>
      </div>
    `;
    row.addEventListener('click', () => {
      selectedCostumeId = cDef.id;
      renderCostumeModal(true);
    });
    costumeListEl.appendChild(row);
  }

  const sel = COSTUME_DEFINITIONS[selectedCostumeId] || Object.values(COSTUME_DEFINITIONS)[0];
  const owned = (p.unlockedCostumes || []).includes(sel.id);
  const equipped = p.equippedCostume === sel.id;

  costumePreviewRarity.textContent = sel.rarityLabel;
  costumePreviewRarity.style.color = sel.rarityColor;
  costumePreviewName.textContent = sel.name;
  costumePreviewName.style.color = sel.rarityColor;
  costumePreviewStats.textContent = `+${sel.bonusHp} HP • +${sel.bonusAtk} Công • +${sel.bonusSpeed} Tốc độ`;
  costumePreviewDesc.textContent = sel.description;
  updateCostumePreviewImage();

  costumePreviewActions.innerHTML = '';
  if (!owned) {
    const canBuy = p.gold >= sel.priceGold && (p.gems || 0) >= sel.priceGems;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-upgrade-stat';
    btn.disabled = !canBuy;
    btn.textContent = `Mua (${sel.priceGold.toLocaleString('vi-VN')} 🪙${sel.priceGems ? ` + ${sel.priceGems} 💎` : ''})`;
    btn.addEventListener('click', () => gameSocket.buyCostume(sel.id));
    costumePreviewActions.appendChild(btn);
  } else if (equipped) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-secondary';
    btn.style.width = '100%';
    btn.textContent = 'Tháo Cải Trang';
    btn.addEventListener('click', () => gameSocket.equipCostume(null));
    costumePreviewActions.appendChild(btn);
  } else {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-upgrade-stat';
    btn.textContent = '✨ Mặc Cải Trang';
    btn.addEventListener('click', () => gameSocket.equipCostume(sel.id));
    costumePreviewActions.appendChild(btn);
  }
}

function openCostumeModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isCostumeOpen = true;
  costumeFeedback.textContent = '';
  renderCostumeModal(true);
  costumeModal.classList.remove('hidden');
  previewAnimTimer = window.setInterval(() => {
    previewRunFlip = !previewRunFlip;
    if (previewPoseMode === 'run' || previewPoseMode === 'punch') updateCostumePreviewImage();
  }, 200);
}

// --- 8. Quản Lý Thú Cưỡi Bay (Flying Mount Manager) ---
function renderMountModal(force = false): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const key = `${p.equippedMount}|${p.isMounted}|${(p.unlockedMounts || []).join(',')}`;
  if (!force && key === lastMountRenderKey) return;
  lastMountRenderKey = key;

  mountListEl.innerHTML = '';
  for (const mDef of Object.values(MOUNT_DEFINITIONS)) {
    const owned = (p.unlockedMounts || ['mount_hac_tien']).includes(mDef.id);
    const active = Boolean(p.isMounted && p.equippedMount === mDef.id);

    const card = document.createElement('div');
    card.className = 'upgrade-item shop-item-card';
    card.innerHTML = `
      <div class="shop-item-row">
        <img class="shop-item-icon" src="${mDef.iconPath}" alt="${mDef.name}" style="border-radius:50%;border-color:${mDef.rarityColor};" />
        <div class="shop-item-meta">
          <div class="upgrade-item-top">
            <span class="upgrade-item-name" style="color:${mDef.rarityColor}">${mDef.name}</span>
            <span class="upgrade-item-lv" style="color:${active ? '#51cf66' : mDef.rarityColor};border-color:${active ? '#51cf66' : mDef.rarityColor}">
              ${active ? '✅ Đang sử dụng' : owned ? '✔ Đã sở hữu' : mDef.rarityLabel}
            </span>
          </div>
          <div class="upgrade-item-bonus">+${mDef.speedBonus} Tốc Bay • Bay Tự Do (Cao +${mDef.maxAltitude}px)${mDef.bonusHp ? ` • +${mDef.bonusHp} HP` : ''}${mDef.bonusAtk ? ` • +${mDef.bonusAtk} Công` : ''}</div>
          <div class="upgrade-item-desc">${mDef.description}</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-top:6px;">
        <button type="button" class="btn-upgrade-stat btn-mount-equip" ${active || !owned ? 'disabled' : ''}>
          ${active ? '✅ Đang Cưỡi' : owned ? '🦢 Trang Bị & Triệu Hồi' : '🔒 Rơi Từ World Boss Hắc Long'}
        </button>
        <button type="button" class="btn-secondary btn-mount-dismount" ${active ? '' : 'disabled'}>
          Tháo Xuống
        </button>
      </div>
    `;
    const equipBtn = card.querySelector('.btn-mount-equip') as HTMLButtonElement;
    const dismountBtn = card.querySelector('.btn-mount-dismount') as HTMLButtonElement;
    equipBtn.addEventListener('click', () => {
      gameSocket.equipMount(mDef.id);
      mountFeedback.textContent = `✨ Đã triệu hồi ${mDef.name}! Bấm Space/W để cất cánh bay lên!`;
    });
    dismountBtn.addEventListener('click', () => {
      gameSocket.equipMount(null);
      mountFeedback.textContent = 'Đã tháo thú cưỡi xuống.';
    });
    mountListEl.appendChild(card);
  }
}

// --- 11. NPC Tháp Chủ Huyền Cơ — Doanh Trại Thí Luyện 4 Ải & BXH ---
const towerModal = document.getElementById('tower-modal')!;
const btnCloseTower = document.getElementById('btn-close-tower')!;
const towerDailyStatus = document.getElementById('tower-daily-status')!;
const towerPartyCount = document.getElementById('tower-party-count')!;
const towerPartyList = document.getElementById('tower-party-list')!;
const btnDtJoin = document.getElementById('btn-dt-join') as HTMLButtonElement;
const btnDtLeave = document.getElementById('btn-dt-leave') as HTMLButtonElement;
const btnDtStart = document.getElementById('btn-dt-start') as HTMLButtonElement;
const tabLbSpeed = document.getElementById('tab-lb-speed')!;
const tabLbPower = document.getElementById('tab-lb-power')!;
const towerLeaderboardList = document.getElementById('tower-leaderboard-list')!;
const towerFeedback = document.getElementById('tower-feedback')!;
const dtHudBanner = document.getElementById('dt-hud-banner')!;
const dtHudStage = document.getElementById('dt-hud-stage')!;
const dtHudMobs = document.getElementById('dt-hud-mobs')!;
const dtHudTimer = document.getElementById('dt-hud-timer')!;
const btnDtExitHud = document.getElementById('btn-dt-exit-hud')!;

function renderTowerModal(): void {
  if (!latestSelfPlayer) return;
  const p = latestSelfPlayer;
  const today = latestDoanhTraiInfo?.todayDate || new Date().toISOString().slice(0, 10);
  const usedToday = p.lastDoanhTraiDate === today && !p.isAdmin;
  const bestStr = p.bestDoanhTraiSec
    ? `${String(Math.floor(p.bestDoanhTraiSec / 60)).padStart(2, '0')}:${String(p.bestDoanhTraiSec % 60).padStart(2, '0')}`
    : 'Chưa phá đảo';

  towerDailyStatus.innerHTML = usedToday
    ? `<span style="color:#ff8787;">⛔ Hôm nay đã hết lượt (0/1) — Quay lại ngày mai!</span> • Kỷ lục: <b>${bestStr}</b> • Lực Chiến: <b style="color:#ffd43b;">${(p.combatPower || 0).toLocaleString('vi-VN')}</b>`
    : `<span style="color:#69db7c;">✅ Hôm nay: Còn 1/1 lượt vào Doanh Trại${p.isAdmin ? ' (Admin Test không giới hạn)' : ''}</span> • Kỷ lục: <b>${bestStr}</b> • Lực Chiến: <b style="color:#ffd43b;">${(p.combatPower || 0).toLocaleString('vi-VN')}</b>`;

  const members = latestDoanhTraiInfo?.members || [];
  const inParty = members.some((m) => m.id === p.id);
  const isLeader = members.length === 0 || members[0]?.id === p.id || p.isAdmin;
  towerPartyCount.textContent = latestDoanhTraiInfo?.activeRun
    ? '⚔️ Đang có đội trong Doanh Trại'
    : `${members.length}/4 thành viên`;

  if (members.length === 0) {
    towerPartyList.innerHTML = 'Chưa có tổ đội. Bấm <b>Tạo / Tham Gia Tổ Đội</b> để rủ bạn bè ở Làng, hoặc bấm thẳng <b>Bắt Đầu</b> để vào ngay!';
  } else {
    towerPartyList.innerHTML = members
      .map(
        (m, idx) =>
          `<span style="padding:3px 9px;border-radius:999px;background:rgba(204,93,232,0.2);border:1px solid #cc5de8;color:#fff;">${idx === 0 ? '👑 ' : ''}${m.name} (Lv.${m.level})</span>`
      )
      .join('');
  }

  btnDtJoin.disabled = usedToday || inParty || Boolean(latestDoanhTraiInfo?.activeRun);
  btnDtLeave.disabled = !inParty;
  btnDtStart.disabled = usedToday || !isLeader || Boolean(latestDoanhTraiInfo?.activeRun);

  tabLbSpeed.classList.toggle('active', lbTab === 'speed');
  tabLbPower.classList.toggle('active', lbTab === 'power');
  if (!latestLeaderboard) {
    towerLeaderboardList.innerHTML = '<div style="color:#adb5bd;">Đang tải bảng xếp hạng...</div>';
  } else if (lbTab === 'speed') {
    const rows = latestLeaderboard.topSpeedrun;
    towerLeaderboardList.innerHTML =
      rows.length === 0
        ? '<div style="color:#adb5bd;">Chưa có cao thủ nào phá đảo 4 Ải Doanh Trại. Hãy là người đầu tiên!</div>'
        : rows
            .map((r, i) => {
              const sec = r.bestDoanhTraiSec || 0;
              const tStr = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
              return `<div style="display:flex;justify-content:space-between;padding:4px 8px;border-radius:6px;background:rgba(255,255,255,0.04);"><span><b>${medal} ${r.name}</b> (Lv.${r.level})</span><span style="color:#69db7c;font-weight:700;">⏱️ ${tStr} (${r.doanhTraiClears} lần)</span></div>`;
            })
            .join('');
  } else {
    const rows = latestLeaderboard.topPower;
    towerLeaderboardList.innerHTML =
      rows.length === 0
        ? '<div style="color:#adb5bd;">Chưa có dữ liệu lực chiến.</div>'
        : rows
            .map((r, i) => {
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
              return `<div style="display:flex;justify-content:space-between;padding:4px 8px;border-radius:6px;background:rgba(255,255,255,0.04);"><span><b>${medal} ${r.name}</b> (Lv.${r.level})</span><span style="color:#ffd43b;font-weight:700;">🔥 ${r.combatPower.toLocaleString('vi-VN')} LC</span></div>`;
            })
            .join('');
  }
}

function openTowerModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isTowerOpen = true;
  towerFeedback.textContent = '';
  gameSocket.requestLeaderboard();
  renderTowerModal();
  towerModal.classList.remove('hidden');
}

function updateDoanhTraiHudBanner(info: DoanhTraiLobbyInfo): void {
  latestDoanhTraiInfo = info;
  if (isTowerOpen) renderTowerModal();
  const mapId = latestSelfPlayer?.mapId;
  const inDt = mapId === 'dt_map1' || mapId === 'dt_map2' || mapId === 'dt_map3' || mapId === 'dt_map4';
  dtHudBanner.classList.toggle('hidden', !inDt);
  if (!inDt || !mapId) return;
  const stageIdx = mapId === 'dt_map1' ? 1 : mapId === 'dt_map2' ? 2 : mapId === 'dt_map3' ? 3 : 4;
  const rem = info.remainingMobs[mapId] || 0;
  const leftSec = Math.max(0, Math.ceil((info.endsAt - Date.now()) / 1000));
  const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
  const ss = String(leftSec % 60).padStart(2, '0');
  dtHudStage.textContent = `🏯 Ải ${stageIdx}/4`;
  dtHudMobs.textContent = rem === 0 ? '🔓 Cổng Đã Mở ▶' : `👹 Còn ${rem} quái`;
  dtHudMobs.style.color = rem === 0 ? '#69db7c' : '#ff8787';
  dtHudTimer.textContent = `⏱️ ${mm}:${ss}`;
}

// --- 12. Player Context Popup (Kết Bạn / Solo 1v1 / Giao Dịch) & Trade Modal ---
const playerContextMenu = document.getElementById('player-context-menu')!;
const pcmName = document.getElementById('pcm-name')!;
const pcmMeta = document.getElementById('pcm-meta')!;
const btnPcmClose = document.getElementById('btn-pcm-close')!;
const btnPcmFriend = document.getElementById('btn-pcm-friend') as HTMLButtonElement;
const btnPcmDuel = document.getElementById('btn-pcm-duel') as HTMLButtonElement;
const btnPcmTrade = document.getElementById('btn-pcm-trade') as HTMLButtonElement;
const socialInviteToast = document.getElementById('social-invite-toast')!;
const socialInviteText = document.getElementById('social-invite-text')!;
const btnInviteAccept = document.getElementById('btn-invite-accept')!;
const btnInviteDecline = document.getElementById('btn-invite-decline')!;
const duelHudBanner = document.getElementById('duel-hud-banner')!;
const tradeModal = document.getElementById('trade-modal')!;
const btnCloseTrade = document.getElementById('btn-close-trade')!;
const tradePartnerName = document.getElementById('trade-partner-name')!;
const tradeMyStatus = document.getElementById('trade-my-status')!;
const tradeTheirStatus = document.getElementById('trade-their-status')!;
const tradeMyGoldInput = document.getElementById('trade-my-gold') as HTMLInputElement;
const tradeMyBag = document.getElementById('trade-my-bag')!;
const tradeTheirGold = document.getElementById('trade-their-gold')!;
const tradeTheirItems = document.getElementById('trade-their-items')!;
const btnTradeCancel = document.getElementById('btn-trade-cancel')!;
const btnTradeConfirm = document.getElementById('btn-trade-confirm') as HTMLButtonElement;
const tradeFeedback = document.getElementById('trade-feedback')!;

function hidePlayerContextMenu(): void {
  contextTargetPlayer = null;
  playerContextMenu.classList.add('hidden');
}

function showPlayerContextMenu(target: PlayerState, screenX: number, screenY: number): void {
  if (!latestSelfPlayer || target.id === latestSelfPlayer.id) return;
  contextTargetPlayer = target;
  contextMenuOpenedAt = performance.now();
  pcmName.textContent = target.name;
  const clsName = CLASS_DEFINITIONS[target.classId]?.name || target.classId;
  pcmMeta.textContent = `Lv.${target.level} • ${clsName}`;

  const isFriend = (latestSelfPlayer.friends || []).includes(target.name);
  btnPcmFriend.textContent = isFriend ? '✅ Đã Là Bạn Bè' : '🤝 Kết Bạn';
  btnPcmFriend.disabled = isFriend;
  btnPcmDuel.disabled = Boolean(latestSelfPlayer.duelOpponentId);

  const left = Math.max(12, Math.min(window.innerWidth - 228, screenX + 12));
  const top = Math.max(12, Math.min(window.innerHeight - 190, screenY - 40));
  playerContextMenu.style.left = `${left}px`;
  playerContextMenu.style.top = `${top}px`;
  playerContextMenu.classList.remove('hidden');
}

function showIncomingInvite(invite: SocialInvitePayload): void {
  pendingInvite = invite;
  const label =
    invite.type === 'friend'
      ? '🤝 muốn Kết Bạn với bạn!'
      : invite.type === 'duel'
        ? '⚔️ thách đấu Solo 1v1 với bạn!'
        : '💱 mời bạn Giao Dịch (Vàng / Trang bị)!';
  socialInviteText.textContent = `${invite.fromName} (Lv.${invite.fromLevel}) ${label}`;
  socialInviteToast.classList.remove('hidden');
}

function renderTradeModal(): void {
  if (!activeTradeView || !latestSelfPlayer) return;
  const v = activeTradeView;
  tradePartnerName.textContent = v.partnerName;
  tradeMyStatus.textContent = v.myConfirmed ? '✅ Đã xác nhận' : 'Đang chọn';
  tradeMyStatus.style.color = v.myConfirmed ? '#69db7c' : '#ffd43b';
  tradeTheirStatus.textContent = v.theirConfirmed ? '✅ Đã xác nhận' : 'Đang chọn';
  tradeTheirStatus.style.color = v.theirConfirmed ? '#69db7c' : '#adb5bd';
  tradeTheirGold.textContent = v.theirGold.toLocaleString('vi-VN');
  btnTradeConfirm.disabled = v.myConfirmed;
  btnTradeConfirm.textContent = v.myConfirmed ? '⏳ Đang chờ đối tác...' : '✅ Khóa & Xác Nhận Giao Dịch';

  selectedTradeItemIndices = new Set(v.myItemIndices);
  tradeMyBag.innerHTML = '';
  const inv = latestSelfPlayer.inventory || [];
  if (inv.length === 0) {
    tradeMyBag.innerHTML = '<div style="font-size:11.5px;color:#868e96;">Túi đồ đang trống.</div>';
  } else {
    inv.forEach((eqId, idx) => {
      const eq = EQUIPMENT_DEFINITIONS[eqId];
      if (!eq) return;
      const sel = selectedTradeItemIndices.has(idx);
      const chip = document.createElement('div');
      chip.className = `trade-item-chip ${sel ? 'selected' : ''}`;
      chip.innerHTML = `<span style="color:${eq.color}">${eq.name}</span><span>${sel ? '✔ Đưa lên' : '+ Chọn'}</span>`;
      chip.addEventListener('click', () => {
        if (selectedTradeItemIndices.has(idx)) selectedTradeItemIndices.delete(idx);
        else if (selectedTradeItemIndices.size < 6) selectedTradeItemIndices.add(idx);
        gameSocket.updateTradeOffer(Number(tradeMyGoldInput.value) || 0, Array.from(selectedTradeItemIndices));
      });
      tradeMyBag.appendChild(chip);
    });
  }

  tradeTheirItems.innerHTML =
    v.theirItems.length === 0
      ? '<div style="font-size:11.5px;color:#868e96;">Chưa có trang bị nào.</div>'
      : v.theirItems
          .map((eqId) => {
            const eq = EQUIPMENT_DEFINITIONS[eqId];
            return `<div class="trade-item-chip"><span style="color:${eq?.color || '#fff'}">${eq?.name || eqId}</span></div>`;
          })
          .join('');
}

function openMountModal(): void {
  if (!latestSelfPlayer) return;
  closeAllModals();
  isMountOpen = true;
  mountFeedback.textContent = '';
  renderMountModal(true);
  mountModal.classList.remove('hidden');
}

// --- 7. Admin Control Panel ---
function openAdminModal(): void {
  if (!latestSelfPlayer?.isAdmin) return;
  closeAllModals();
  isAdminOpen = true;
  adminFeedback.textContent = '';
  btnAdminGodMode.textContent = `🛡️ Bất Tử (God Mode): ${latestSelfPlayer.godMode ? 'BẬT' : 'TẮT'}`;
  adminModal.classList.remove('hidden');
}

const hudBridge: HudBridge = {
  onSelfStateUpdate: (player: PlayerState) => {
    latestSelfPlayer = player;
    saveStorageState(player);
    updateClassIcons(player.classId);

    hudName.textContent = player.name;
    hudLevel.textContent = `Lv.${player.level}`;
    const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
    hudHpFill.style.width = `${hpPct}%`;
    hudHpText.textContent = `${player.hp}/${player.maxHp}`;

    const mp = player.mp ?? 100;
    const maxMp = player.maxMp ?? 100;
    const mpPct = Math.max(0, Math.min(100, (mp / Math.max(1, maxMp)) * 100));
    hudMpFill.style.width = `${mpPct}%`;
    hudMpText.textContent = `KI ${mp}/${maxMp}`;

    const expPct = Math.min(100, Math.floor((player.exp / Math.max(1, player.expToNext)) * 100));
    hudExpText.textContent = `EXP: ${expPct}% (${player.exp}/${player.expToNext})`;
    hudExpFill.style.width = `${expPct}%`;
    hudGoldText.textContent = player.gold.toLocaleString('vi-VN');
    hudGemsText.textContent = (player.gems || 0).toLocaleString('vi-VN');
    btnOpenAdmin.classList.toggle('hidden', !player.isAdmin);
    if (player.isAdmin) {
      btnAdminGodMode.textContent = `🛡️ Bất Tử (God Mode): ${player.godMode ? 'BẬT' : 'TẮT'}`;
      document.querySelectorAll('.btn-admin-class').forEach((el) => {
        const btn = el as HTMLElement;
        const isCurrent = btn.dataset.class === player.classId;
        btn.style.borderColor = isCurrent ? '#ffd43b' : '';
        btn.style.boxShadow = isCurrent ? '0 0 12px rgba(255,212,59,0.55)' : '';
      });
    }

    const lvCost = getLevelBreakthroughCost(player.level);
    const affordable = canAffordAnyUpgrade(player);
    hudUpgradePill.classList.toggle('can-upgrade', affordable);
    hudUpgradePill.textContent =
      Math.max(player.availableExp || 0, player.exp || 0) >= lvCost
        ? `⬆ Nâng cấp (${lvCost} EXP)`
        : affordable
          ? `⬆ Nâng cấp (${player.availableExp} EXP)`
          : `⬆ Nâng cấp`;

    updateQuestTracker(player);

    // Update Hotbar Skill Level badges (Lv.1..Lv.4 -> MAX golden glow at Lv.5)
    const pLv = player.skillLevels?.punch || 1;
    const bLv = player.skillLevels?.blast || 1;
    skillLvPunch.textContent = pLv >= SKILL_MAX_LEVEL ? 'MAX' : `Lv.${pLv}`;
    skillLvBlast.textContent = bLv >= SKILL_MAX_LEVEL ? 'MAX' : `Lv.${bLv}`;
    skillSlotPunch.classList.toggle('skill-max', pLv >= SKILL_MAX_LEVEL);
    skillSlotBlast.classList.toggle('skill-max', bLv >= SKILL_MAX_LEVEL);

    if (isUpgradeOpen) renderUpgradeModal();
    if (isQuestOpen) renderQuestModal();
    if (isShopOpen) renderShopModal();
    if (isChestOpen) renderChestModal();
    if (isMasterOpen) renderMasterModal();
    if (isCostumeOpen) renderCostumeModal();
    if (isMountOpen) renderMountModal();
    if (isStoryOpen) renderStoryModal();
    if (isTradeOpen) renderTradeModal();
    if (isDiscipleOpen) renderDiscipleModal();
    duelHudBanner.classList.toggle('hidden', !player.duelOpponentId);

    respawnBanner.classList.toggle('hidden', player.alive);
  },
  onCooldownTrigger: (skill: SkillType | 'dash', cooldownMs: number) => {
    cooldownEnds[skill] = performance.now() + cooldownMs;
  },
  onMinimapUpdate: (snapshot, selfId, currentMap) => {
    drawMinimap(snapshot, selfId, currentMap);
  },
  onComboHit: () => triggerComboHit(),
  onBossUpdate: (boss) => {
    if (!boss) {
      bossHpPanel.classList.add('hidden');
      return;
    }
    bossHpPanel.classList.remove('hidden');
    bossHpName.textContent = `😈 ${boss.name}`;
    bossHpNumbers.textContent = `${boss.hp}/${boss.maxHp}`;
    bossHpFill.style.width = `${Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100))}%`;
  },
  onMapChanged: (mapId: MapId) => {
    minimapTitle.textContent = MAP_CONFIGS[mapId].name;
    if (mapId === 'lang_linh_thu') {
      minimapLegend.innerHTML = `
        <span><i class="dot dot-self"></i>Bạn</span>
        <span><i class="dot dot-ally"></i>NPC</span>
        <span><i class="dot" style="background:#ffd43b"></i>Bù nhìn</span>
        <span><i class="dot dot-mob"></i>Rương</span>
      `;
      appendChatMessage({
        id: `local_${Date.now()}`,
        channel: 'Hệ Thống',
        sender: 'Hệ Thống',
        text: 'Đã chuyển sang map Làng Linh Thú (Khu an toàn). Gặp Trưởng Làng nhận Nhiệm vụ hoặc Thợ Rèn mua Kiếm/Áo!',
        timestamp: Date.now(),
      });
    } else if (mapId === 'map_thien_tien_dao') {
      minimapLegend.innerHTML = `
        <span><i class="dot dot-self"></i>Bạn</span>
        <span><i class="dot dot-mob"></i>Quái</span>
        <span><i class="dot dot-ally"></i>NPC</span>
      `;
      appendChatMessage({
        id: `local_${Date.now()}`,
        channel: 'Hệ Thống',
        sender: 'Hệ Thống',
        text: '☁️ Chào mừng đến Thần Tiên Đảo! Khám phá 5 khu: Bến Mây → Đồng Cỏ Bồng Bềnh → Cầu Hoa Anh Đào → Đình Nguyệt Quế → Điện Cửu Vĩ!',
        timestamp: Date.now(),
      });
    } else if (mapId === 'cam_dia_van_yeu') {
      minimapLegend.innerHTML = `
        <span><i class="dot dot-self"></i>Bạn</span>
        <span><i class="dot dot-mob"></i>Quái</span>
        <span><i class="dot" style="background:#da77f2"></i>Boss</span>
      `;
      appendChatMessage({
        id: `local_${Date.now()}`,
        channel: 'Hệ Thống',
        sender: 'Hệ Thống',
        text: '🌙 Bạn đã bước vào Cấm Địa Vạn Yêu! Cẩn thận Lang Ma U Ảnh, Cự Ma Nham Giáp, Huyết Ảnh Yêu và đại boss Ma Tôn Vạn Cốt!',
        timestamp: Date.now(),
      });
    } else {
      minimapLegend.innerHTML = `
        <span><i class="dot dot-self"></i>Bạn</span>
        <span><i class="dot dot-ally"></i>Người chơi</span>
        <span><i class="dot dot-mob"></i>Quái</span>
      `;
    }
  },
  onInteractNpc: (target: VillageInteractTarget) => {
    if (target === 'chest') {
      openChestModal();
      return;
    }
    if (!latestSelfPlayer) return;
    if (isDialogueOpen) return;
    closeAllModals();
    dialogueManager.startDialogue(target as NpcId, latestSelfPlayer);
  },
  onDoanhTraiUpdate: (info) => updateDoanhTraiHudBanner(info),
  onPlayerClick: (player, sx, sy) => showPlayerContextMenu(player, sx, sy),
  onAutoGrindChange: (enabled) => {
    btnAutoGrind.classList.toggle('active', enabled);
    btnAutoGrind.textContent = enabled ? '⚔️ ĐANG TÀN SÁT [T]' : '🤖 Tàn Sát [T]: TẮT';
  },
  isInputBlocked: () =>
    isMenuOpen ||
    isUpgradeOpen ||
    isQuestOpen ||
    isShopOpen ||
    isChestOpen ||
    isMasterOpen ||
    isCostumeOpen ||
    isAdminOpen ||
    isMountOpen ||
    isStoryOpen ||
    isStoryIntroOpen ||
    isTowerOpen ||
    isTradeOpen ||
    isDiscipleOpen ||
    isDialogueOpen ||
    isChatFocused ||
    isMapChatOpen,
};

function setAuthMode(mode: 'login' | 'register'): void {
  authMode = mode;
  authErrorEl.textContent = '';
  authTabLogin.classList.toggle('active', mode === 'login');
  authTabRegister.classList.toggle('active', mode === 'register');
  registerNameWrap.classList.toggle('hidden', mode !== 'register');
  registerClassSection.classList.toggle('hidden', mode !== 'register');
  btnStart.textContent = mode === 'login' ? 'Đăng Nhập & Vào Game' : 'Tạo Tài Khoản & Bắt Đầu';
}

authTabLogin.addEventListener('click', () => setAuthMode('login'));
authTabRegister.addEventListener('click', () => setAuthMode('register'));

async function handleAuthSubmit(): Promise<void> {
  const username = authUsernameInput.value.trim();
  const password = authPasswordInput.value;
  authErrorEl.textContent = '';

  if (!username || !password) {
    authErrorEl.textContent = 'Vui lòng nhập đầy đủ Tài khoản và Mật khẩu!';
    return;
  }

  btnStart.setAttribute('disabled', 'true');
  btnStart.textContent = authMode === 'login' ? 'Đang đăng nhập...' : 'Đang tạo tài khoản...';

  try {
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const body =
      authMode === 'login'
        ? { username, password }
        : {
            username,
            password,
            characterName: nameInput.value.trim() || username,
            classId: selectedClass,
          };

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      authErrorEl.textContent = data.error || 'Đăng nhập / Đăng ký thất bại!';
      btnStart.removeAttribute('disabled');
      btnStart.textContent = authMode === 'login' ? 'Đăng Nhập & Vào Game' : 'Tạo Tài Khoản & Bắt Đầu';
      return;
    }

    loggedInUsername = data.username;
    try {
      localStorage.setItem('vohiep_last_username', data.username);
    } catch {
      // ignore
    }
    launchGameSession(data.character.name, data.character.classId, data.username);
  } catch {
    authErrorEl.textContent = 'Không thể kết nối máy chủ! Hãy thử lại.';
    btnStart.removeAttribute('disabled');
    btnStart.textContent = authMode === 'login' ? 'Đăng Nhập & Vào Game' : 'Tạo Tài Khoản & Bắt Đầu';
  }
}

function startGuestPlay(): void {
  loggedInUsername = undefined;
  const playerName = nameInput.value.trim() || CLASS_DEFINITIONS[selectedClass].name;
  launchGameSession(playerName, selectedClass, undefined);
}

function launchGameSession(playerName: string, classId: MartialClassId, accountUsername?: string): void {
  btnStart.setAttribute('disabled', 'true');
  btnStart.textContent = 'Đang kết nối máy chủ...';

  const saved = loadStorageState(playerName);

  gameSocket.connect();
  gameSocket.onChat((msg) => appendChatMessage(msg));
  gameSocket.onLeaderboard((data) => {
    latestLeaderboard = data;
    if (isTowerOpen) renderTowerModal();
  });
  gameSocket.onSocialInvite((invite) => showIncomingInvite(invite));
  gameSocket.onTradeUpdate((view) => {
    activeTradeView = view;
    if (!isTradeOpen) {
      closeAllModals();
      isTradeOpen = true;
      tradeMyGoldInput.value = String(view.myGold || 0);
      tradeFeedback.textContent = '';
      tradeModal.classList.remove('hidden');
    }
    renderTradeModal();
  });
  gameSocket.onTradeClosed((data) => {
    activeTradeView = null;
    isTradeOpen = false;
    tradeModal.classList.add('hidden');
    appendChatMessage({
      id: `trade_${Date.now()}`,
      channel: 'Hệ Thống',
      sender: 'Giao Dịch',
      text: data.reason,
      timestamp: Date.now(),
    });
  });

  gameSocket.onUpgradeResult((res) => {
    if (res.ok && res.player) {
      latestSelfPlayer = res.player;
      soundFX.playLevelUp();
      upgradeFeedback.style.color = '#69db7c';
      upgradeFeedback.textContent = 'Nâng cấp chỉ số thành công!';
      hudBridge.onSelfStateUpdate(res.player);
    } else {
      upgradeFeedback.style.color = '#ff8787';
      upgradeFeedback.textContent = res.reason || 'Không thể nâng cấp!';
    }
  });

  gameSocket.onActionResult((res) => {
    if (res.ok && res.player) {
      latestSelfPlayer = res.player;
      soundFX.playLevelUp();
      hudBridge.onSelfStateUpdate(res.player);
    }
    const msg = res.ok ? 'Thao tác thành công!' : res.reason || 'Không thể thực hiện!';
    const color = res.ok ? '#69db7c' : '#ff8787';
    if (res.action === 'breakthrough') {
      upgradeFeedback.style.color = color;
      upgradeFeedback.textContent = res.ok ? 'Đột phá lên cấp thành công!' : msg;
    } else if (res.action.startsWith('quest_')) {
      if (!res.ok) {
        questFeedback.style.color = color;
        questFeedback.textContent = msg;
      } else if (!questFeedback.textContent) {
        questFeedback.style.color = color;
        questFeedback.textContent = res.action === 'quest_claim' ? 'Đã nhận thưởng nhiệm vụ!' : 'Đã nhận nhiệm vụ!';
      }
    } else if (res.action === 'enhance_forge') {
      isForgingAnim = false;
      if (!res.ok) {
        shopFeedback.style.color = '#ff8787';
        shopFeedback.textContent = res.reason || 'Không đủ nguyên liệu cường hóa!';
      } else if (res.success) {
        soundFX.playLevelUp();
        shopFeedback.style.color = '#69db7c';
        shopFeedback.textContent = res.reason || `✨ CƯỜNG HÓA THÀNH CÔNG +${res.newLevel || ''}!`;
      } else {
        soundFX.playHit();
        shopFeedback.style.color = '#ffa94d';
        shopFeedback.textContent = res.reason || '💨 Đập xịt rồi! Thử lại nhé!';
      }
      renderShopModal(true);
    } else if (res.action === 'enhance_buy_mat') {
      shopFeedback.style.color = color;
      shopFeedback.textContent = res.ok ? '💎 Đã mua nguyên liệu cường hóa!' : msg;
      renderShopModal(true);
    } else if (res.action === 'shop_buy' || res.action.startsWith('equip_') || res.action === 'event_use') {
      shopFeedback.style.color = color;
      shopFeedback.textContent = res.ok
        ? res.action === 'event_use'
          ? '⚡ Đã sử dụng Vật Phẩm Sự Kiện tăng sức mạnh!'
          : res.action === 'shop_buy'
            ? 'Mua thành công! Chuyển sang tab Túi Đồ để mặc.'
            : 'Đã cập nhật trang bị & ngoại hình!'
        : msg;
    } else if (res.action === 'chest_move') {
      chestFeedback.style.color = color;
      chestFeedback.textContent = res.ok ? 'Đã chuyển vật phẩm thành công!' : msg;
    } else if (res.action === 'skill_upgrade') {
      masterFeedback.style.color = color;
      masterFeedback.textContent = res.ok ? 'Đột phá kỹ năng thành công! Ra Bãi Tập Bù Nhìn thử chiêu ngay!' : msg;
    } else if (res.action === 'costume_buy' || res.action === 'costume_equip') {
      costumeFeedback.style.color = color;
      costumeFeedback.textContent = res.ok
        ? res.action === 'costume_buy'
          ? 'Đã mua & mặc cải trang thành công!'
          : 'Đã cập nhật cải trang & đồng bộ Multiplayer!'
        : msg;
    } else if (res.action === 'admin_action') {
      adminFeedback.style.color = color;
      adminFeedback.textContent = res.ok ? 'Đã thực thi lệnh Admin thành công!' : msg;
    } else if (res.action === 'doanhtrai_action') {
      towerFeedback.style.color = color;
      towerFeedback.textContent = res.ok ? 'Đã cập nhật tổ đội Doanh Trại!' : msg;
      if (res.ok && res.player && (res.player.mapId === 'dt_map1' || res.player.mapId === 'lang_linh_thu')) {
        if (res.player.mapId === 'dt_map1') closeAllModals();
      }
      if (isTowerOpen) renderTowerModal();
    } else if (res.action === 'social_invite') {
      appendChatMessage({
        id: `soc_${Date.now()}`,
        channel: 'Hệ Thống',
        sender: 'Tương Tác',
        text: res.ok ? '📨 Đã gửi lời mời tới người chơi!' : res.reason || 'Không thể gửi lời mời!',
        timestamp: Date.now(),
      });
    }
  });

  gameSocket.onJoined((joinedData) => {
    lobbyOverlay.classList.add('hidden');
    hudLayer.classList.remove('hidden');

    chatMessages.innerHTML = '';
    joinedData.chatHistory.forEach((m) => appendChatMessage(m));

    if (!phaserGame) {
      activeScene = new GameScene();
      activeScene.configure(hudBridge, joinedData);
      phaserGame = new Phaser.Game({
        type: Phaser.AUTO,
        parent: 'phaser-container',
        width: Math.min(1280, window.innerWidth),
        height: 600,
        antialias: true,
        pixelArt: false,
        backgroundColor: '#4ea8de',
        scene: [activeScene],
      });
    } else {
      activeScene?.applyJoinedData(joinedData);
    }

    // Auto-show Story Intro scroll once for new players
    try {
      const seenKey = 'vohiep_story_intro_seen_v1';
      if (!localStorage.getItem(seenKey)) {
        localStorage.setItem(seenKey, '1');
        setTimeout(() => openStoryIntroModal(), 350);
      }
    } catch {
      // ignore
    }
  });

  gameSocket.joinGame({
    name: playerName,
    classId,
    accountUsername: accountUsername || loggedInUsername,
    savedChest: saved.chest,
    savedInventory: saved.inventory,
    savedWeapon: saved.weapon,
    savedArmor: saved.armor,
    savedPants: saved.pants,
    savedHead: saved.head,
    savedCostume: saved.costume,
    savedUnlockedCostumes: saved.unlockedCostumes,
    savedSkillLevels: saved.skillLevels,
  });
}

// Event Listeners
function submitChat(): void {
  const text = chatInput.value.trim();
  if (text) {
    gameSocket.sendChat(text);
    chatInput.value = '';
  }
  chatInput.blur();
}

chatInput.addEventListener('focus', () => (isChatFocused = true));
chatInput.addEventListener('blur', () => (isChatFocused = false));
btnChatSend.addEventListener('click', submitChat);

document.getElementById('phaser-container')?.addEventListener('mousedown', () => {
  if (isChatFocused) chatInput.blur();
});

skillSlotPunch.addEventListener('click', () => activeScene?.tryTriggerSkill('punch'));
skillSlotBlast.addEventListener('click', () => activeScene?.tryTriggerSkill('blast'));
skillSlotTactical.addEventListener('click', () => activeScene?.tryTriggerSkill('tactical'));
skillSlotUltimate.addEventListener('click', () => activeScene?.tryTriggerSkill('ultimate'));
skillSlotFinisher.addEventListener('click', () => activeScene?.tryTriggerSkill('finisher'));
skillSlotDash.addEventListener('click', () => activeScene?.tryTriggerDash());

function syncSoundButtons(): void {
  btnToggleSound.textContent = `Âm thanh: ${soundFX.enabled ? 'BẬT' : 'TẮT'}`;
  btnQuickMute.textContent = soundFX.enabled ? '🔊 Nhạc' : '🔇 Tắt';
}

btnQuickMute.addEventListener('click', () => {
  soundFX.setEnabled(!soundFX.enabled);
  syncSoundButtons();
});

// Reliable Upgrade Button & Player Card click handlers
hudUpgradePill.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!latestSelfPlayer) return;
  const lvCost = getLevelBreakthroughCost(latestSelfPlayer.level);
  // If player has enough EXP for level breakthrough, trigger level breakthrough immediately OR open upgrade modal
  if (Math.max(latestSelfPlayer.availableExp || 0, latestSelfPlayer.exp || 0) >= lvCost && !isUpgradeOpen) {
    openUpgradeModal();
  } else if (isUpgradeOpen) {
    closeAllModals();
  } else {
    openUpgradeModal();
  }
});

hudPlayerCard.addEventListener('click', () => {
  if (isUpgradeOpen) closeAllModals();
  else openUpgradeModal();
});

btnBreakthrough.addEventListener('click', () => gameSocket.breakthroughLevel());
btnCloseUpgrade.addEventListener('click', closeAllModals);
btnCloseQuest.addEventListener('click', closeAllModals);
btnCloseShop.addEventListener('click', closeAllModals);
btnCloseChest.addEventListener('click', closeAllModals);
btnCloseMaster.addEventListener('click', closeAllModals);
btnCloseCostume.addEventListener('click', closeAllModals);
btnCloseAdmin.addEventListener('click', closeAllModals);
btnCloseMount.addEventListener('click', closeAllModals);
btnCloseStory.addEventListener('click', closeAllModals);
btnCloseTower.addEventListener('click', closeAllModals);
btnCloseTrade.addEventListener('click', () => gameSocket.cancelTrade());
btnTradeCancel.addEventListener('click', () => gameSocket.cancelTrade());
btnTradeConfirm.addEventListener('click', () => gameSocket.confirmTrade());
tradeMyGoldInput.addEventListener('change', () => {
  gameSocket.updateTradeOffer(Number(tradeMyGoldInput.value) || 0, Array.from(selectedTradeItemIndices));
});
btnPcmClose.addEventListener('click', hidePlayerContextMenu);
btnPcmFriend.addEventListener('click', () => {
  if (!contextTargetPlayer) return;
  gameSocket.sendSocialInvite(contextTargetPlayer.id, 'friend');
  hidePlayerContextMenu();
});
btnPcmDuel.addEventListener('click', () => {
  if (!contextTargetPlayer) return;
  gameSocket.sendSocialInvite(contextTargetPlayer.id, 'duel');
  hidePlayerContextMenu();
});
btnPcmTrade.addEventListener('click', () => {
  if (!contextTargetPlayer) return;
  gameSocket.sendSocialInvite(contextTargetPlayer.id, 'trade');
  hidePlayerContextMenu();
});
btnInviteAccept.addEventListener('click', () => {
  if (!pendingInvite) return;
  gameSocket.respondSocialInvite(pendingInvite.fromId, pendingInvite.type, true);
  pendingInvite = null;
  socialInviteToast.classList.add('hidden');
});
btnInviteDecline.addEventListener('click', () => {
  if (!pendingInvite) return;
  gameSocket.respondSocialInvite(pendingInvite.fromId, pendingInvite.type, false);
  pendingInvite = null;
  socialInviteToast.classList.add('hidden');
});
document.addEventListener('mousedown', (e) => {
  if (!hudMenuDrawer.classList.contains('hidden') && !hudMenuDrawer.contains(e.target as Node) && !btnToggleMenuDrawer.contains(e.target as Node)) {
    hudMenuDrawer.classList.add('hidden');
  }
  if (performance.now() - contextMenuOpenedAt < 220) return;
  if (!playerContextMenu.classList.contains('hidden') && !playerContextMenu.contains(e.target as Node)) {
    hidePlayerContextMenu();
  }
});
btnDtJoin.addEventListener('click', () => gameSocket.sendDoanhTraiAction('join'));
btnDtLeave.addEventListener('click', () => gameSocket.sendDoanhTraiAction('leave'));
btnDtStart.addEventListener('click', () => gameSocket.sendDoanhTraiAction('start'));
btnDtExitHud.addEventListener('click', () => gameSocket.sendDoanhTraiAction('exit_run'));
tabLbSpeed.addEventListener('click', () => {
  lbTab = 'speed';
  renderTowerModal();
});
tabLbPower.addEventListener('click', () => {
  lbTab = 'power';
  renderTowerModal();
});
btnEnterJianghu.addEventListener('click', closeAllModals);
btnReplayIntro.addEventListener('click', () => openStoryIntroModal());
const closeMenuDrawer = () => hudMenuDrawer.classList.add('hidden');
btnToggleMenuDrawer.addEventListener('click', (e) => {
  e.stopPropagation();
  hudMenuDrawer.classList.toggle('hidden');
});
btnToggleChat.addEventListener('click', () => {
  const willShow = chatPanel.classList.contains('hidden');
  chatPanel.classList.toggle('hidden', !willShow);
  if (willShow) {
    menuChatDot.classList.add('hidden');
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  closeMenuDrawer();
});
btnCloseChat.addEventListener('click', () => {
  chatPanel.classList.add('hidden');
  chatInput.blur();
});
btnOpenBag.addEventListener('click', () => {
  closeMenuDrawer();
  openShopModal('bag');
});
btnOpenCostume.addEventListener('click', () => {
  closeMenuDrawer();
  openCostumeModal();
});
btnOpenMount.addEventListener('click', () => {
  closeMenuDrawer();
  openMountModal();
});
btnOpenStory.addEventListener('click', () => {
  closeMenuDrawer();
  openStoryModal();
});
btnOpenAdmin.addEventListener('click', () => {
  closeMenuDrawer();
  openAdminModal();
});

// === MOBILE / TOUCH CONTROLS (Multi-Touch Pointer Events + Auto-Detect) ===
let isTouchMode = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 960;
function syncTouchControlsUI(): void {
  mobileControls.classList.toggle('hidden', !isTouchMode);
  document.body.classList.toggle('touch-mode', isTouchMode);
  btnToggleTouch.textContent = isTouchMode ? '📱 Ẩn Phím' : '📱 Phím Ảo';
}
btnToggleTouch.addEventListener('click', () => {
  isTouchMode = !isTouchMode;
  syncTouchControlsUI();
});
syncTouchControlsUI();

document.querySelectorAll<HTMLElement>('[data-touch]').forEach((btn) => {
  const action = btn.dataset.touch || '';
  const setPressed = (down: boolean) => {
    btn.classList.toggle('pressed', down);
    const v = activeScene?.virtualInput;
    if (!v) return;
    if (action === 'left') v.left = down;
    else if (action === 'right') v.right = down;
    else if (action === 'up') {
      if (down && !v.up) v.jumpJustPressed = true;
      v.up = down;
    } else if (action === 'down') v.down = down;
    else if (action === 'charge') v.charge = down;
    else if (down) {
      if (action === 'punch') v.punchJustPressed = true;
      else if (action === 'blast') v.blastJustPressed = true;
      else if (action === 'tactical') v.tacticalJustPressed = true;
      else if (action === 'ultimate') v.ultimateJustPressed = true;
      else if (action === 'finisher') v.finisherJustPressed = true;
      else if (action === 'dash') v.dashJustPressed = true;
      else if (action === 'interact') v.interactJustPressed = true;
      else if (action === 'mount') v.mountJustPressed = true;
    }
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    btn.setPointerCapture?.(e.pointerId);
    setPressed(true);
  });
  const release = (e: Event) => {
    e.preventDefault();
    setPressed(false);
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
});

document.querySelectorAll('.btn-pose').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-pose').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    previewPoseMode = ((btn as HTMLElement).dataset.pose || 'idle') as typeof previewPoseMode;
    updateCostumePreviewImage();
  });
});

document.querySelectorAll('.btn-admin-act').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = (btn as HTMLElement).dataset.admin as AdminActionType;
    gameSocket.sendAdminAction(act);
  });
});

tabShop.addEventListener('click', () => {
  shopActiveTab = 'shop';
  renderShopModal(true);
});
tabBag.addEventListener('click', () => {
  shopActiveTab = 'bag';
  renderShopModal(true);
});
tabEnhance.addEventListener('click', () => {
  shopActiveTab = 'enhance';
  renderShopModal(true);
});

[upgradeModal, questModal, shopModal, chestModal, masterModal, costumeModal, adminModal, mountModal, storyModal, storyIntroModal, towerModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAllModals();
  });
});

btnAutoGrind.addEventListener('click', () => {
  activeScene?.toggleAutoGrind();
});
btnOpenMapChat.addEventListener('click', () => {
  if (isMapChatOpen) closeMapChatBar();
  else openMapChatBar();
});
btnMapChatSend.addEventListener('click', () => submitMapChat());
mapChatInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    e.preventDefault();
    submitMapChat();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeMapChatBar();
  }
});

window.addEventListener('keydown', (e) => {
  if (!lobbyOverlay.classList.contains('hidden')) {
    if (e.key === 'Enter') handleAuthSubmit();
    return;
  }

  if (isDialogueOpen && dialogueManager.handleKeyDown(e)) {
    return;
  }

  if (e.key === 'Escape') {
    e.preventDefault();
    if (isMapChatOpen) {
      closeMapChatBar();
      return;
    }
    if (isChatFocused) {
      chatInput.blur();
      return;
    }
    if (isUpgradeOpen || isQuestOpen || isShopOpen || isChestOpen || isMasterOpen || isCostumeOpen || isAdminOpen || isMountOpen || isStoryOpen || isStoryIntroOpen || isTowerOpen || isTradeOpen) {
      if (isTradeOpen) gameSocket.cancelTrade();
      closeAllModals();
      return;
    }
    isMenuOpen = !isMenuOpen;
    escMenu.classList.toggle('hidden', !isMenuOpen);
    return;
  }

  if (
    !isChatFocused &&
    !isMapChatOpen &&
    !isMenuOpen &&
    !isUpgradeOpen &&
    !isQuestOpen &&
    !isShopOpen &&
    !isChestOpen &&
    !isMasterOpen &&
    !isCostumeOpen &&
    !isAdminOpen &&
    !isMountOpen &&
    !isStoryOpen &&
    !isTowerOpen &&
    !isTradeOpen &&
    !isDiscipleOpen &&
    (e.key === 'r' || e.key === 'R')
  ) {
    e.preventDefault();
    openMapChatBar();
    return;
  }

  if (!isChatFocused && !isMapChatOpen && (e.key === 'b' || e.key === 'B')) {
    e.preventDefault();
    if (isShopOpen && shopActiveTab === 'bag') closeAllModals();
    else openShopModal('bag');
    return;
  }

  if (!isChatFocused && (e.key === 'g' || e.key === 'G')) {
    e.preventDefault();
    if (isCostumeOpen) closeAllModals();
    else openCostumeModal();
    return;
  }

  if (!isChatFocused && (e.key === 'l' || e.key === 'L')) {
    e.preventDefault();
    if (isStoryOpen) closeAllModals();
    else openStoryModal();
    return;
  }

  if (!isChatFocused && (e.key === 'p' || e.key === 'P')) {
    e.preventDefault();
    if (isDiscipleOpen) closeAllModals();
    else openDiscipleModal();
    return;
  }

  if (!isChatFocused && e.key === 'F9' && latestSelfPlayer?.isAdmin) {
    e.preventDefault();
    if (isAdminOpen) closeAllModals();
    else openAdminModal();
    return;
  }

  if (
    e.key === 'Enter' &&
    !isMenuOpen &&
    !isUpgradeOpen &&
    !isQuestOpen &&
    !isShopOpen &&
    !isChestOpen &&
    !isMasterOpen &&
    !isCostumeOpen &&
    !isAdminOpen
  ) {
    e.preventDefault();
    if (isChatFocused) submitChat();
    else {
      chatPanel.classList.remove('hidden');
      menuChatDot.classList.add('hidden');
      chatInput.focus();
    }
  }
});

btnResume.addEventListener('click', closeAllModals);

btnToggleSound.addEventListener('click', () => {
  soundFX.setEnabled(!soundFX.enabled);
  syncSoundButtons();
});

document.querySelectorAll('.btn-class-switch').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cid = (btn as HTMLElement).dataset.class as MartialClassId;
    gameSocket.switchClass(cid);
    closeAllModals();
  });
});

btnStart.addEventListener('click', () => handleAuthSubmit());
btnGuestPlay.addEventListener('click', startGuestPlay);

try {
  const lastUser = localStorage.getItem('vohiep_last_username');
  if (lastUser) authUsernameInput.value = lastUser;
} catch {
  // ignore
}

renderClassSelection();
setAuthMode('login');
startCooldownTicker();
