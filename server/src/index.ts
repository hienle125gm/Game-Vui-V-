import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { Server } from 'socket.io';
import { GameWorld } from './gameWorld';
import { accountStore } from './accountStore';
import {
  AdminActionType,
  AttackPayload,
  EquipSlot,
  JoinPayload,
  MapId,
  MartialClassId,
  MovePayload,
  SkillType,
  StatUpgradeType,
} from '../../shared/types';

const PORT = Number(process.env.PORT) || 3001;

const app = express();
app.use(cors());
app.use(express.json());

// Auth REST APIs (Register & Login with hashed password + server-side character persistence)
app.post('/api/auth/register', (req, res) => {
  const { username, password, characterName, classId } = req.body || {};
  const result = accountStore.register(username, password, characterName, classId || 'thiet_quyen');
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = accountStore.login(username, password);
  if (!result.ok) {
    res.status(401).json(result);
    return;
  }
  res.json(result);
});

const clientDistCandidates = [
  path.resolve(__dirname, '../../../client/dist'),
  path.resolve(__dirname, '../../../../client/dist'),
];
const clientDist = clientDistCandidates.find((p) => fs.existsSync(p));
if (clientDist) {
  app.use(
    express.static(clientDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    })
  );
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    game: 'Võ Hiệp Online',
    storage: accountStore.isCloudEnabled ? 'supabase' : 'local_disk',
  });
});

if (clientDist) {
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const world = new GameWorld({
  onWorldSnapshot: (snapshot) => {
    io.emit('world:snapshot', snapshot);
  },
  onAttack: (event) => {
    io.emit('player:attacked', event);
  },
  onDamage: (event) => {
    io.emit('combat:damage', event);
  },
  onMonsterDied: (data) => {
    io.emit('monster:died', data);
  },
  onMonsterRespawn: (monster) => {
    io.emit('monster:respawn', monster);
  },
  onPlayerLevelUp: (data) => {
    io.emit('player:levelup', data);
  },
  onSkillUpgraded: (data) => {
    io.emit('player:skill_upgraded', data);
  },
  onChat: (msg) => {
    io.emit('chat:message', msg);
  },
  onSocialInvite: (targetSocketId, invite) => {
    io.to(targetSocketId).emit('social:incoming_invite', invite);
  },
  onTradeUpdate: (targetSocketId, view) => {
    io.to(targetSocketId).emit('trade:state', view);
  },
  onTradeClosed: (targetSocketId, reason) => {
    io.to(targetSocketId).emit('trade:closed', { reason });
  },
});

io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  socket.on('player:join', (payload: JoinPayload) => {
    const player = world.addPlayer(socket.id, payload);
    socket.emit('player:joined', {
      selfId: socket.id,
      player,
      snapshot: world.getSnapshot(),
      chatHistory: world.getChatHistory(),
    });
  });

  socket.on('player:move', (payload: MovePayload) => {
    world.handleMove(socket.id, payload);
  });

  socket.on('player:attack', (payload: AttackPayload) => {
    world.handleAttack(socket.id, payload);
  });

  socket.on('player:charge', (payload: { charging: boolean }) => {
    world.setCharging(socket.id, Boolean(payload?.charging));
  });

  socket.on('player:dash', () => {
    world.triggerDash(socket.id);
  });

  socket.on('player:change_map', (payload: { mapId: MapId }) => {
    const updated = world.changeMap(socket.id, payload?.mapId);
    if (updated) {
      socket.emit('player:map_changed', updated);
    }
  });

  socket.on('player:switch_class', (payload: { classId: MartialClassId }) => {
    const updated = world.switchClass(socket.id, payload.classId);
    if (updated) {
      socket.emit('player:class_switched', updated);
    }
  });

  socket.on('player:breakthrough_level', () => {
    const result = world.breakthroughLevel(socket.id);
    socket.emit('player:action_result', { action: 'breakthrough', ...result });
  });

  socket.on('player:upgrade_stat', (payload: { stat: StatUpgradeType }) => {
    const result = world.upgradeStat(socket.id, payload?.stat);
    socket.emit('player:upgrade_result', result);
  });

  socket.on('skill:upgrade', (payload: { skill: SkillType }) => {
    const result = world.upgradeSkillBook(socket.id, payload?.skill);
    socket.emit('player:action_result', { action: 'skill_upgrade', ...result });
  });

  socket.on('quest:accept', (payload: { questId: string }) => {
    const result = world.acceptQuest(socket.id, payload?.questId);
    socket.emit('player:action_result', { action: 'quest_accept', ...result });
  });

  socket.on('quest:claim', (payload: { questId: string }) => {
    const result = world.claimQuest(socket.id, payload?.questId);
    socket.emit('player:action_result', { action: 'quest_claim', ...result });
  });

  socket.on('shop:buy', (payload: { itemId: string }) => {
    const result = world.buyItem(socket.id, payload?.itemId);
    socket.emit('player:action_result', { action: 'shop_buy', ...result });
  });

  socket.on('equip:wear', (payload: { itemId: string }) => {
    const result = world.equipItem(socket.id, payload?.itemId);
    socket.emit('player:action_result', { action: 'equip_wear', ...result });
  });

  socket.on('equip:remove', (payload: { slot: EquipSlot }) => {
    const result = world.unequipSlot(socket.id, payload?.slot);
    socket.emit('player:action_result', { action: 'equip_remove', ...result });
  });

  socket.on('chest:move', (payload: { direction: 'to_chest' | 'to_inventory'; index: number }) => {
    const result = world.moveChestItem(socket.id, payload?.direction, Number(payload?.index));
    socket.emit('player:action_result', { action: 'chest_move', ...result });
  });

  socket.on('event:use_item', (payload: { itemId: string }) => {
    const result = world.useEventItem(socket.id, payload?.itemId);
    socket.emit('player:action_result', { action: 'event_use', ...result });
  });

  socket.on('doanhtrai:action', (payload: { action: 'create' | 'join' | 'leave' | 'start' | 'exit_run' }) => {
    const result = world.handleDoanhTraiAction(socket.id, payload?.action);
    socket.emit('player:action_result', { action: 'doanhtrai_action', ...result });
  });

  socket.on('leaderboard:request', () => {
    socket.emit('leaderboard:data', world.getLeaderboard());
  });

  socket.on('social:invite', (payload: { targetId: string; type: 'friend' | 'duel' | 'trade' }) => {
    const result = world.sendSocialInvite(socket.id, payload?.targetId, payload?.type);
    socket.emit('player:action_result', { action: 'social_invite', ...result });
  });

  socket.on('social:respond', (payload: { fromId: string; type: 'friend' | 'duel' | 'trade'; accept: boolean }) => {
    const result = world.respondSocialInvite(socket.id, payload?.fromId, payload?.type, Boolean(payload?.accept));
    socket.emit('player:action_result', { action: 'social_respond', ...result });
  });

  socket.on('trade:update_offer', (payload: { gold: number; itemIndices: number[] }) => {
    world.updateTradeOffer(socket.id, Number(payload?.gold || 0), Array.isArray(payload?.itemIndices) ? payload.itemIndices : []);
  });

  socket.on('trade:confirm', () => {
    world.confirmTrade(socket.id);
  });

  socket.on('trade:cancel', () => {
    world.cancelTrade(socket.id, 'Một bên đã hủy giao dịch.');
  });

  socket.on('costume:buy', (payload: { costumeId: string }) => {
    const result = world.buyCostume(socket.id, payload?.costumeId);
    socket.emit('player:action_result', { action: 'costume_buy', ...result });
  });

  socket.on('costume:equip', (payload: { costumeId: string | null }) => {
    const result = world.equipCostume(socket.id, payload?.costumeId ?? null);
    socket.emit('player:action_result', { action: 'costume_equip', ...result });
  });

  socket.on('mount:equip', (payload: { mountId: string | null }) => {
    const result = world.equipMount(socket.id, payload?.mountId ?? null);
    socket.emit('player:action_result', { action: 'mount_equip', ...result });
  });

  socket.on('mount:toggle', () => {
    const result = world.toggleMount(socket.id);
    socket.emit('player:action_result', { action: 'mount_toggle', ...result });
  });

  socket.on('admin:action', (payload: { action: AdminActionType }) => {
    const result = world.handleAdminAction(socket.id, payload?.action);
    socket.emit('player:action_result', { action: 'admin_action', ...result });
  });

  socket.on('disciple:mode', (payload: { mode: 'follow' | 'attack' | 'protect' | 'rest' }) => {
    const result = world.setDiscipleMode(socket.id, payload?.mode || 'follow');
    socket.emit('player:action_result', { action: 'disciple_mode', ...result });
  });

  socket.on('enhance:forge', (payload: { slot: EquipSlot; useCharm?: boolean }) => {
    const result = world.enhanceSlot(socket.id, payload?.slot, Boolean(payload?.useCharm));
    socket.emit('player:action_result', { action: 'enhance_forge', ...result });
  });

  socket.on('enhance:buy_mat', (payload: { matId: 'stone_basic' | 'stone_epic' | 'stone_mythic' | 'charm_protect' }) => {
    const result = world.buyEnhanceMaterial(socket.id, payload?.matId);
    socket.emit('player:action_result', { action: 'enhance_buy_mat', ...result });
  });

  socket.on('chat:send', (payload: { text: string; channel?: 'world' | 'map' }) => {
    world.handleChat(socket.id, payload?.text || '', payload?.channel === 'map' ? 'map' : 'world');
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    world.removePlayer(socket.id);
    accountStore.flushNow();
    void accountStore.flushCloudNow();
  });
});

async function bootstrap(): Promise<void> {
  await accountStore.init();
  world.start();

  server.listen(PORT, () => {
    console.log(`==============================================`);
    console.log(`  VÕ HIỆP ONLINE - Game Server đang chạy!`);
    console.log(`  URL: http://localhost:${PORT}`);
    console.log(`  Storage: ${accountStore.isCloudEnabled ? 'Supabase Cloud PostgreSQL' : 'Local Disk (accounts.json)'}`);
    console.log(`==============================================`);
  });
}

const gracefulShutdown = async () => {
  accountStore.flushNow();
  await accountStore.flushCloudNow();
  process.exit(0);
};
process.on('SIGINT', () => void gracefulShutdown());
process.on('SIGTERM', () => void gracefulShutdown());

void bootstrap();
