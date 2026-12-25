import { PlayerState } from '@shared/types';

export type NpcId = 'quest' | 'shop' | 'master' | 'tower';

export type EmotionType =
  | 'neutral'
  | 'serious'
  | 'worried'
  | 'happy'
  | 'proud'
  | 'mysterious'
  | 'stern'
  | 'excited';

export type StoryStage =
  | 'mo_dau'
  | 'gap_go'
  | 'phat_hien'
  | 'nhiem_vu'
  | 'thuc_hien'
  | 'tro_ve'
  | 'ket_thuc';

export const STORY_STAGE_LABELS: Record<StoryStage, string> = {
  mo_dau: 'Mở đầu',
  gap_go: 'Gặp gỡ',
  phat_hien: 'Phát hiện',
  nhiem_vu: 'Nhiệm vụ',
  thuc_hien: 'Thực hiện',
  tro_ve: 'Trở về',
  ket_thuc: 'Kết thúc',
};

export const EMOTION_LABELS: Record<EmotionType, { label: string; icon: string; color: string }> = {
  neutral: { label: 'Điềm tĩnh', icon: '😌', color: '#dee2e6' },
  serious: { label: 'Nghiêm trọng', icon: '😠', color: '#ff8787' },
  worried: { label: 'Lo lắng', icon: '😟', color: '#ffd43b' },
  happy: { label: 'Vui vẻ', icon: '😄', color: '#69db7c' },
  proud: { label: 'Tự hào', icon: '✨', color: '#ffe066' },
  mysterious: { label: 'Bí ẩn', icon: '👁️', color: '#da77f2' },
  stern: { label: 'Uy nghiêm', icon: '⚔️', color: '#ffa94d' },
  excited: { label: 'Hào hứng', icon: '🔥', color: '#ff6b6b' },
};

export interface NpcProfile {
  id: NpcId;
  name: string;
  title: string;
  portrait: string;
  personality: string;
  speechStyle: string;
  selfPronoun: string;
  playerPronoun: string;
  themeColor: string;
}

export interface DialogueMemory {
  visitedNpcs: Record<string, number>;
  flags: Record<string, boolean>;
}

export interface DialogueContext {
  player: PlayerState;
  npc: NpcProfile;
  memory: DialogueMemory;
  activeQuestId: string | null;
  completedQuestId: string | null;
  nextAvailableQuestId: string | null;
  allQuestsDone: boolean;
}

export interface DialogueCondition {
  minLevel?: number;
  maxLevel?: number;
  questStatus?: {
    questId: string;
    status: 'available' | 'active' | 'completed' | 'claimed';
  };
  requiredClaimedQuestId?: string;
  notClaimedQuestId?: string;
  flagSet?: string;
  flagNotSet?: string;
  visitedBefore?: boolean;
  custom?: (ctx: DialogueContext) => boolean;
}

export type DialogueEvent =
  | { type: 'accept_quest'; questId: string }
  | { type: 'claim_quest'; questId: string }
  | { type: 'set_flag'; flag: string }
  | { type: 'open_quest_modal' }
  | { type: 'open_shop_modal'; tab: 'shop' | 'bag' }
  | { type: 'open_master_modal' }
  | { type: 'open_tower_modal' }
  | { type: 'open_story_modal' }
  | { type: 'chat_lore'; text: string };

export interface ChoiceNode {
  id: string;
  label: string;
  nextNodeId: string | null;
  condition?: DialogueCondition;
  events?: DialogueEvent[];
  badge?: string;
  style?: 'primary' | 'quest' | 'secondary' | 'accent';
}

export interface DialogueNode {
  id: string;
  speaker: 'npc' | 'player' | 'narrator';
  emotion?: EmotionType;
  stage?: StoryStage;
  text: string | ((ctx: DialogueContext) => string);
  nextNodeId?: string | null;
  choices?: ChoiceNode[];
  events?: DialogueEvent[];
  pauseMs?: number;
}

export interface DialogueTree {
  npcId: NpcId;
  resolveEntry: (ctx: DialogueContext) => string;
  buildNodes: (ctx: DialogueContext) => Record<string, DialogueNode>;
}
