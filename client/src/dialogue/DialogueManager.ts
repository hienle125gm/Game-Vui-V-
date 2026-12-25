import { CLASS_DEFINITIONS, PlayerState, QUEST_DEFINITIONS } from '@shared/types';
import { soundFX } from '../audio/SoundFX';
import { DIALOGUE_TREES, NPC_PROFILES } from './dialogueData';
import {
  ChoiceNode,
  DialogueCondition,
  DialogueContext,
  DialogueEvent,
  DialogueMemory,
  DialogueNode,
  EMOTION_LABELS,
  NpcId,
  STORY_STAGE_LABELS,
} from './dialogueTypes';

export interface DialogueCallbacks {
  onEvent: (event: DialogueEvent) => void;
  onStateChange: (isOpen: boolean) => void;
}

const MEMORY_KEY_PREFIX = 'vohiep_dialogue_mem_v1_';

export class DialogueManager {
  private overlayEl: HTMLElement;
  private npcPortraitWrap: HTMLElement;
  private npcPortraitImg: HTMLImageElement;
  private npcEmotionBadge: HTMLElement;
  private playerPortraitWrap: HTMLElement;
  private playerPortraitImg: HTMLImageElement;
  private speakerNameEl: HTMLElement;
  private speakerRoleEl: HTMLElement;
  private stagePillEl: HTMLElement;
  private textEl: HTMLElement;
  private continueHintEl: HTMLElement;
  private choicesEl: HTMLElement;
  private boxEl: HTMLElement;

  private callbacks: DialogueCallbacks;
  private isOpen = false;
  private currentCtx: DialogueContext | null = null;
  private currentNodes: Record<string, DialogueNode> = {};
  private currentNode: DialogueNode | null = null;

  // Typewriter state
  private fullText = '';
  private charIndex = 0;
  private isTyping = false;
  private typeTimer: number | null = null;
  private pauseUnlockAt = 0;
  private activeChoices: ChoiceNode[] = [];

  constructor(callbacks: DialogueCallbacks) {
    this.callbacks = callbacks;
    this.overlayEl = document.getElementById('dialogue-overlay')!;
    this.boxEl = document.getElementById('dialogue-box')!;
    this.npcPortraitWrap = document.getElementById('dlg-npc-wrap')!;
    this.npcPortraitImg = document.getElementById('dlg-npc-img') as HTMLImageElement;
    this.npcEmotionBadge = document.getElementById('dlg-npc-emotion')!;
    this.playerPortraitWrap = document.getElementById('dlg-player-wrap')!;
    this.playerPortraitImg = document.getElementById('dlg-player-img') as HTMLImageElement;
    this.speakerNameEl = document.getElementById('dlg-speaker-name')!;
    this.speakerRoleEl = document.getElementById('dlg-speaker-role')!;
    this.stagePillEl = document.getElementById('dlg-stage-pill')!;
    this.textEl = document.getElementById('dlg-text')!;
    this.continueHintEl = document.getElementById('dlg-continue-hint')!;
    this.choicesEl = document.getElementById('dlg-choices')!;

    this.bindEvents();
  }

  public get open(): boolean {
    return this.isOpen;
  }

  private bindEvents(): void {
    this.boxEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('.dlg-choice-btn') || target.closest('#dlg-btn-close')) return;
      this.handleAdvanceInput();
    });

    const closeBtn = document.getElementById('dlg-btn-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }
  }

  public handleKeyDown(e: KeyboardEvent): boolean {
    if (!this.isOpen) return false;

    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
      return true;
    }

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (this.isTyping) {
        this.finishTypingImmediately();
      } else if (this.activeChoices.length === 0) {
        this.handleAdvanceInput();
      }
      return true;
    }

    if (!this.isTyping && this.activeChoices.length > 0) {
      const num = Number(e.key);
      if (num >= 1 && num <= this.activeChoices.length) {
        e.preventDefault();
        this.selectChoice(this.activeChoices[num - 1]);
        return true;
      }
    }

    return true;
  }

  private loadMemory(playerName: string): DialogueMemory {
    try {
      const raw = localStorage.getItem(MEMORY_KEY_PREFIX + playerName);
      if (raw) {
        const parsed = JSON.parse(raw) as DialogueMemory;
        return {
          visitedNpcs: parsed.visitedNpcs || {},
          flags: parsed.flags || {},
        };
      }
    } catch {
      // ignore storage error
    }
    return { visitedNpcs: {}, flags: {} };
  }

  private saveMemory(playerName: string, mem: DialogueMemory): void {
    try {
      localStorage.setItem(MEMORY_KEY_PREFIX + playerName, JSON.stringify(mem));
    } catch {
      // ignore storage error
    }
  }

  private buildContext(npcId: NpcId, player: PlayerState): DialogueContext {
    const memory = this.loadMemory(player.name);
    let completedQuestId: string | null = null;
    let activeQuestId: string | null = null;
    let nextAvailableQuestId: string | null = null;

    for (const q of QUEST_DEFINITIONS) {
      const st = player.quests?.[q.id]?.status || 'available';
      if (st === 'completed' && !completedQuestId) completedQuestId = q.id;
      if (st === 'active' && !activeQuestId) activeQuestId = q.id;
      if (st === 'available' && !nextAvailableQuestId) {
        const prereqOk = !q.requiredQuestId || player.quests?.[q.requiredQuestId]?.status === 'claimed';
        if (prereqOk) nextAvailableQuestId = q.id;
      }
    }

    const allQuestsDone = QUEST_DEFINITIONS.every((q) => player.quests?.[q.id]?.status === 'claimed');

    return {
      player,
      npc: NPC_PROFILES[npcId],
      memory,
      activeQuestId,
      completedQuestId,
      nextAvailableQuestId,
      allQuestsDone,
    };
  }

  public startDialogue(npcId: NpcId, player: PlayerState): void {
    const tree = DIALOGUE_TREES[npcId];
    if (!tree) return;

    this.stopTypingTimer();
    const ctx = this.buildContext(npcId, player);
    this.currentCtx = ctx;
    this.currentNodes = tree.buildNodes(ctx);

    const entryId = tree.resolveEntry(ctx);
    const entryNode = this.currentNodes[entryId] || Object.values(this.currentNodes)[0];
    if (!entryNode) return;

    // Record visit after resolving entry so first-visit logic triggers cleanly
    ctx.memory.visitedNpcs[npcId] = (ctx.memory.visitedNpcs[npcId] || 0) + 1;
    this.saveMemory(player.name, ctx.memory);

    // Setup portraits
    this.npcPortraitImg.src = ctx.npc.portrait;
    this.playerPortraitImg.src = `/assets/char_${player.classId}.png`;

    this.isOpen = true;
    this.overlayEl.classList.remove('hidden');
    this.callbacks.onStateChange(true);

    this.showNode(entryNode);
  }

  public close(): void {
    if (!this.isOpen) return;
    this.stopTypingTimer();
    this.isOpen = false;
    this.currentNode = null;
    this.currentCtx = null;
    this.activeChoices = [];
    this.overlayEl.classList.add('hidden');
    this.callbacks.onStateChange(false);
  }

  private evaluateCondition(cond: DialogueCondition | undefined, ctx: DialogueContext): boolean {
    if (!cond) return true;
    const p = ctx.player;
    if (typeof cond.minLevel === 'number' && p.level < cond.minLevel && !p.isAdmin) return false;
    if (typeof cond.maxLevel === 'number' && p.level > cond.maxLevel) return false;
    if (cond.questStatus) {
      const st = p.quests?.[cond.questStatus.questId]?.status || 'available';
      if (st !== cond.questStatus.status) return false;
    }
    if (cond.requiredClaimedQuestId && p.quests?.[cond.requiredClaimedQuestId]?.status !== 'claimed') return false;
    if (cond.notClaimedQuestId && p.quests?.[cond.notClaimedQuestId]?.status === 'claimed') return false;
    if (cond.flagSet && !ctx.memory.flags[cond.flagSet]) return false;
    if (cond.flagNotSet && ctx.memory.flags[cond.flagNotSet]) return false;
    if (typeof cond.visitedBefore === 'boolean') {
      const visited = (ctx.memory.visitedNpcs[ctx.npc.id] || 0) > 1;
      if (visited !== cond.visitedBefore) return false;
    }
    if (cond.custom && !cond.custom(ctx)) return false;
    return true;
  }

  private triggerEvents(events: DialogueEvent[] | undefined): void {
    if (!events || !this.currentCtx) return;
    for (const ev of events) {
      if (ev.type === 'set_flag') {
        this.currentCtx.memory.flags[ev.flag] = true;
        this.saveMemory(this.currentCtx.player.name, this.currentCtx.memory);
      } else {
        this.callbacks.onEvent(ev);
      }
    }
  }

  private showNode(node: DialogueNode): void {
    if (!this.currentCtx) return;
    this.stopTypingTimer();
    this.currentNode = node;
    this.activeChoices = [];
    this.choicesEl.innerHTML = '';
    this.choicesEl.classList.add('hidden');
    this.continueHintEl.classList.add('hidden');

    // Fire node-entry events
    this.triggerEvents(node.events);

    const isNpc = node.speaker === 'npc';
    const isPlayer = node.speaker === 'player';
    const emotion = node.emotion || 'neutral';
    const emoInfo = EMOTION_LABELS[emotion];

    // Visual speaker distinction: NPC left vs Player right
    this.boxEl.classList.toggle('speaker-npc', isNpc);
    this.boxEl.classList.toggle('speaker-player', isPlayer);
    this.npcPortraitWrap.classList.toggle('active-speaker', isNpc);
    this.npcPortraitWrap.classList.toggle('dimmed-speaker', !isNpc);
    this.playerPortraitWrap.classList.toggle('active-speaker', isPlayer);
    this.playerPortraitWrap.classList.toggle('dimmed-speaker', !isPlayer);

    // Emotion animation class on active portrait
    this.npcPortraitWrap.dataset.emotion = isNpc ? emotion : 'neutral';
    this.playerPortraitWrap.dataset.emotion = isPlayer ? emotion : 'neutral';

    if (isNpc) {
      this.speakerNameEl.textContent = this.currentCtx.npc.name;
      this.speakerNameEl.style.color = this.currentCtx.npc.themeColor;
      this.speakerRoleEl.textContent = this.currentCtx.npc.title;
      this.npcEmotionBadge.textContent = `${emoInfo.icon} ${emoInfo.label}`;
      this.npcEmotionBadge.style.color = emoInfo.color;
      this.npcEmotionBadge.classList.remove('hidden');
    } else if (isPlayer) {
      const clsName = CLASS_DEFINITIONS[this.currentCtx.player.classId]?.name || 'Võ Giả';
      this.speakerNameEl.textContent = `${this.currentCtx.player.name}`;
      this.speakerNameEl.style.color = '#66f0ff';
      this.speakerRoleEl.textContent = `Người Chơi • Phái ${clsName}`;
      this.npcEmotionBadge.classList.add('hidden');
    } else {
      this.speakerNameEl.textContent = 'Lời Dẫn';
      this.speakerNameEl.style.color = '#ffd43b';
      this.speakerRoleEl.textContent = 'Võ Lâm Ký Sự';
      this.npcEmotionBadge.classList.add('hidden');
    }

    if (node.stage) {
      this.stagePillEl.textContent = STORY_STAGE_LABELS[node.stage];
      this.stagePillEl.classList.remove('hidden');
    } else {
      this.stagePillEl.classList.add('hidden');
    }

    // Start Typewriter Effect
    this.fullText = typeof node.text === 'function' ? node.text(this.currentCtx) : node.text;
    this.charIndex = 0;
    this.isTyping = true;
    this.textEl.textContent = '';
    this.boxEl.classList.add('is-typing');
    this.stepTypewriter();
  }

  private stepTypewriter(): void {
    if (!this.isOpen || !this.isTyping) return;
    if (this.charIndex >= this.fullText.length) {
      this.onTypingComplete();
      return;
    }

    const ch = this.fullText[this.charIndex];
    this.charIndex++;
    this.textEl.textContent = this.fullText.slice(0, this.charIndex);

    if (this.charIndex % 3 === 1 && ch.trim()) {
      soundFX.playDialogueTick(this.currentNode?.speaker === 'player');
    }

    // Natural rhythm pause on punctuation
    let delay = 25;
    if (ch === '.' || ch === '!' || ch === '?') delay = 140;
    else if (ch === ',' || ch === '…' || ch === '—') delay = 85;

    this.typeTimer = window.setTimeout(() => this.stepTypewriter(), delay);
  }

  private stopTypingTimer(): void {
    if (this.typeTimer !== null) {
      clearTimeout(this.typeTimer);
      this.typeTimer = null;
    }
  }

  private finishTypingImmediately(): void {
    this.stopTypingTimer();
    this.charIndex = this.fullText.length;
    this.textEl.textContent = this.fullText;
    this.onTypingComplete();
  }

  private onTypingComplete(): void {
    this.stopTypingTimer();
    this.isTyping = false;
    this.boxEl.classList.remove('is-typing');
    const pauseMs = this.currentNode?.pauseMs ?? 240;
    this.pauseUnlockAt = performance.now() + pauseMs;

    if (!this.currentNode || !this.currentCtx) return;

    const validChoices = (this.currentNode.choices || []).filter((c) =>
      this.evaluateCondition(c.condition, this.currentCtx!)
    );

    if (validChoices.length > 0) {
      this.activeChoices = validChoices;
      this.renderChoices(validChoices);
    } else {
      const hasNext = Boolean(this.currentNode.nextNodeId && this.currentNodes[this.currentNode.nextNodeId]);
      this.continueHintEl.innerHTML = hasNext
        ? '<span>Nhấn <b>Space</b> hoặc <b>Click</b> để tiếp tục</span> <span class="dlg-blink-arrow">▼</span>'
        : '<span>Nhấn <b>Space</b> hoặc <b>Click</b> để kết thúc</span> <span class="dlg-blink-arrow">✦</span>';
      this.continueHintEl.classList.remove('hidden');
    }
  }

  private renderChoices(choices: ChoiceNode[]): void {
    this.choicesEl.innerHTML = '';
    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dlg-choice-btn dlg-choice-${choice.style || 'primary'}`;
      const badgeHtml = choice.badge ? `<span class="dlg-choice-badge">${choice.badge}</span>` : '';
      btn.innerHTML = `<span class="dlg-choice-key">${idx + 1}</span><span class="dlg-choice-label">${choice.label}</span>${badgeHtml}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectChoice(choice);
      });
      this.choicesEl.appendChild(btn);
    });
    this.choicesEl.classList.remove('hidden');
  }

  private selectChoice(choice: ChoiceNode): void {
    if (!this.isOpen) return;
    soundFX.playDialogueTick(true);
    const nextId = choice.nextNodeId;
    const events = choice.events;

    // If choice opens a modal (shop/master/tower/quest/story), close dialogue first so modal isn't hidden behind it
    const opensModal = events?.some(
      (ev) =>
        ev.type === 'open_shop_modal' ||
        ev.type === 'open_master_modal' ||
        ev.type === 'open_tower_modal' ||
        ev.type === 'open_quest_modal' ||
        ev.type === 'open_story_modal'
    );

    if (opensModal || !nextId || !this.currentNodes[nextId]) {
      this.close();
      if (events) {
        for (const ev of events) {
          if (ev.type !== 'set_flag') this.callbacks.onEvent(ev);
        }
      }
      return;
    }

    this.triggerEvents(events);
    this.showNode(this.currentNodes[nextId]);
  }

  private handleAdvanceInput(): void {
    if (!this.isOpen || !this.currentNode) return;

    if (this.isTyping) {
      this.finishTypingImmediately();
      return;
    }

    // Respect brief natural reading pause after a sentence finishes
    if (performance.now() < this.pauseUnlockAt) return;

    // Wait for player to pick a choice if choices are visible
    if (this.activeChoices.length > 0) return;

    const nextId = this.currentNode.nextNodeId;
    if (nextId && this.currentNodes[nextId]) {
      this.showNode(this.currentNodes[nextId]);
    } else {
      this.close();
    }
  }
}
