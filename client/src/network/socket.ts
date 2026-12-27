import { io, Socket } from 'socket.io-client';
import {
  AdminActionType,
  AttackBroadcast,
  AttackPayload,
  ChatMessage,
  DamageEvent,
  DiscipleMode,
  EnhanceMaterialId,
  EquipSlot,
  JoinPayload,
  LeaderboardPayload,
  MapId,
  MartialClassId,
  MonsterState,
  MovePayload,
  PlayerState,
  SkillType,
  SocialInvitePayload,
  StatUpgradeType,
  TradeSessionView,
  WorldSnapshot,
} from '@shared/types';

export interface JoinedData {
  selfId: string;
  player: PlayerState;
  snapshot: WorldSnapshot;
  chatHistory: ChatMessage[];
}

export interface ActionResult {
  action: string;
  ok: boolean;
  success?: boolean;
  newLevel?: number;
  demoted?: boolean;
  player?: PlayerState;
  reason?: string;
}

export class GameSocket {
  private socket: Socket | null = null;

  public connect(): Socket {
    if (this.socket && this.socket.connected) return this.socket;
    this.socket = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
    });
    return this.socket;
  }

  public joinGame(payload: JoinPayload): void {
    this.socket?.emit('player:join', payload);
  }

  public sendMove(payload: MovePayload): void {
    this.socket?.emit('player:move', payload);
  }

  public sendAttack(payload: AttackPayload): void {
    this.socket?.emit('player:attack', payload);
  }

  public setCharging(charging: boolean): void {
    this.socket?.emit('player:charge', { charging });
  }

  public sendDash(): void {
    this.socket?.emit('player:dash');
  }

  public changeMap(mapId: MapId): void {
    this.socket?.emit('player:change_map', { mapId });
  }

  public switchClass(classId: MartialClassId): void {
    this.socket?.emit('player:switch_class', { classId });
  }

  public breakthroughLevel(): void {
    this.socket?.emit('player:breakthrough_level');
  }

  public upgradeStat(stat: StatUpgradeType): void {
    this.socket?.emit('player:upgrade_stat', { stat });
  }

  public upgradeSkillBook(skill: SkillType): void {
    this.socket?.emit('skill:upgrade', { skill });
  }

  public acceptQuest(questId: string): void {
    this.socket?.emit('quest:accept', { questId });
  }

  public claimQuest(questId: string): void {
    this.socket?.emit('quest:claim', { questId });
  }

  public buyItem(itemId: string): void {
    this.socket?.emit('shop:buy', { itemId });
  }

  public equipItem(itemId: string): void {
    this.socket?.emit('equip:wear', { itemId });
  }

  public unequipSlot(slot: EquipSlot): void {
    this.socket?.emit('equip:remove', { slot });
  }

  public moveChestItem(direction: 'to_chest' | 'to_inventory', index: number): void {
    this.socket?.emit('chest:move', { direction, index });
  }

  public useEventItem(itemId: string): void {
    this.socket?.emit('event:use_item', { itemId });
  }

  public sendDoanhTraiAction(action: 'create' | 'join' | 'leave' | 'start' | 'exit_run'): void {
    this.socket?.emit('doanhtrai:action', { action });
  }

  public requestLeaderboard(): void {
    this.socket?.emit('leaderboard:request');
  }

  public onLeaderboard(cb: (data: LeaderboardPayload) => void): void {
    this.socket?.off('leaderboard:data');
    this.socket?.on('leaderboard:data', cb);
  }

  public sendSocialInvite(targetId: string, type: 'friend' | 'duel' | 'trade'): void {
    this.socket?.emit('social:invite', { targetId, type });
  }

  public respondSocialInvite(fromId: string, type: 'friend' | 'duel' | 'trade', accept: boolean): void {
    this.socket?.emit('social:respond', { fromId, type, accept });
  }

  public updateTradeOffer(gold: number, itemIndices: number[]): void {
    this.socket?.emit('trade:update_offer', { gold, itemIndices });
  }

  public confirmTrade(): void {
    this.socket?.emit('trade:confirm');
  }

  public cancelTrade(): void {
    this.socket?.emit('trade:cancel');
  }

  public onSocialInvite(cb: (invite: SocialInvitePayload) => void): void {
    this.socket?.off('social:incoming_invite');
    this.socket?.on('social:incoming_invite', cb);
  }

  public onTradeUpdate(cb: (view: TradeSessionView) => void): void {
    this.socket?.off('trade:state');
    this.socket?.on('trade:state', cb);
  }

  public onTradeClosed(cb: (data: { reason: string }) => void): void {
    this.socket?.off('trade:closed');
    this.socket?.on('trade:closed', cb);
  }

  public buyCostume(costumeId: string): void {
    this.socket?.emit('costume:buy', { costumeId });
  }

  public equipCostume(costumeId: string | null): void {
    this.socket?.emit('costume:equip', { costumeId });
  }

  public equipMount(mountId: string | null): void {
    this.socket?.emit('mount:equip', { mountId });
  }

  public toggleMount(): void {
    this.socket?.emit('mount:toggle');
  }

  public sendAdminAction(action: AdminActionType): void {
    this.socket?.emit('admin:action', { action });
  }

  public setDiscipleMode(mode: DiscipleMode): void {
    this.socket?.emit('disciple:mode', { mode });
  }

  public enhanceForge(slot: EquipSlot, useCharm: boolean): void {
    this.socket?.emit('enhance:forge', { slot, useCharm });
  }

  public buyEnhanceMaterial(matId: EnhanceMaterialId): void {
    this.socket?.emit('enhance:buy_mat', { matId });
  }

  public sendChat(text: string, channel: 'world' | 'map' = 'world'): void {
    this.socket?.emit('chat:send', { text, channel });
  }

  public onJoined(cb: (data: JoinedData) => void): void {
    this.socket?.off('player:joined');
    this.socket?.on('player:joined', cb);
  }

  public onSnapshot(cb: (snapshot: WorldSnapshot) => void): void {
    this.socket?.off('world:snapshot');
    this.socket?.on('world:snapshot', cb);
  }

  public onAttacked(cb: (event: AttackBroadcast) => void): void {
    this.socket?.off('player:attacked');
    this.socket?.on('player:attacked', cb);
  }

  public onDamage(cb: (event: DamageEvent) => void): void {
    this.socket?.off('combat:damage');
    this.socket?.on('combat:damage', cb);
  }

  public onMonsterDied(
    cb: (data: { monsterId: string; x: number; y: number; killerName: string; exp: number; gold: number }) => void
  ): void {
    this.socket?.off('monster:died');
    this.socket?.on('monster:died', cb);
  }

  public onMonsterRespawn(cb: (monster: MonsterState) => void): void {
    this.socket?.off('monster:respawn');
    this.socket?.on('monster:respawn', cb);
  }

  public onLevelUp(
    cb: (data: { playerId: string; mapId: MapId; name: string; level: number; x: number; y: number }) => void
  ): void {
    this.socket?.off('player:levelup');
    this.socket?.on('player:levelup', cb);
  }

  public onSkillUpgraded(
    cb: (data: { playerId: string; mapId: MapId; skillName: string; skillLevel: number; x: number; y: number }) => void
  ): void {
    this.socket?.off('player:skill_upgraded');
    this.socket?.on('player:skill_upgraded', cb);
  }

  public onChat(cb: (msg: ChatMessage) => void): void {
    this.socket?.off('chat:message');
    this.socket?.on('chat:message', cb);
  }

  public onClassSwitched(cb: (player: PlayerState) => void): void {
    this.socket?.off('player:class_switched');
    this.socket?.on('player:class_switched', cb);
  }

  public onMapChanged(cb: (player: PlayerState) => void): void {
    this.socket?.off('player:map_changed');
    this.socket?.on('player:map_changed', cb);
  }

  public onUpgradeResult(cb: (res: { ok: boolean; player?: PlayerState; reason?: string }) => void): void {
    this.socket?.off('player:upgrade_result');
    this.socket?.on('player:upgrade_result', cb);
  }

  public onActionResult(cb: (res: ActionResult) => void): void {
    this.socket?.off('player:action_result');
    this.socket?.on('player:action_result', cb);
  }
}

export const gameSocket = new GameSocket();
