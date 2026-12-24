import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  COSTUME_DEFINITIONS,
  EQUIPMENT_DEFINITIONS,
  MartialClassId,
  PlayerQuestProgress,
  PlayerSkillLevels,
  PlayerUpgrades,
  QUEST_DEFINITIONS,
  SKILL_MAX_LEVEL,
} from '../../shared/types';

export const ENABLE_ADMIN_TEST = process.env.ENABLE_ADMIN_TEST !== 'false';

export interface SavedCharacterData {
  name: string;
  classId: MartialClassId;
  level: number;
  exp: number;
  availableExp: number;
  gold: number;
  gems: number;
  upgrades: PlayerUpgrades;
  skillLevels: PlayerSkillLevels;
  equippedWeapon: string | null;
  equippedArmor: string | null;
  equippedPants: string | null;
  equippedHead: string | null;
  equippedCostume: string | null;
  unlockedCostumes: string[];
  equippedMount?: string | null;
  unlockedMounts?: string[];
  inventory: string[];
  chest: string[];
  eventItems?: Record<string, number>;
  bonusEventHp?: number;
  bonusEventAtk?: number;
  lastDoanhTraiDate?: string;
  bestDoanhTraiSec?: number;
  doanhTraiClears?: number;
  combatPower?: number;
  friends?: string[];
  quests: Record<string, PlayerQuestProgress>;
}

interface AccountRecord {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  isAdmin?: boolean;
  createdAt: number;
  updatedAt: number;
  character: SavedCharacterData;
}

const DATA_DIR = path.resolve(__dirname, '../../data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

export class AccountStore {
  private accounts = new Map<string, AccountRecord>();
  private saveTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.loadFromDisk();
    if (ENABLE_ADMIN_TEST) {
      this.ensureAdminTestAccount();
    }
  }

  private ensureAdminTestAccount(): void {
    const adminUser = (process.env.ADMIN_USERNAME || 'admintest').trim().toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
    const allEquipment = Object.keys(EQUIPMENT_DEFINITIONS);
    const allCostumes = Object.keys(COSTUME_DEFINITIONS);
    const existing = this.accounts.get(adminUser);

    if (existing) {
      existing.isAdmin = true;
      existing.character.unlockedCostumes = allCostumes;
      if (!existing.character.unlockedMounts || existing.character.unlockedMounts.length === 0) {
        existing.character.unlockedMounts = ['mount_hac_tien'];
      }
      if (!existing.character.equippedMount) {
        existing.character.equippedMount = 'mount_hac_tien';
      }
      if (existing.character.equippedCostume && !COSTUME_DEFINITIONS[existing.character.equippedCostume]) {
        existing.character.equippedCostume = null;
      }
      if (existing.character.equippedWeapon && !EQUIPMENT_DEFINITIONS[existing.character.equippedWeapon]) {
        existing.character.equippedWeapon = 'tq_t4_weapon';
      }
      if (existing.character.equippedArmor && !EQUIPMENT_DEFINITIONS[existing.character.equippedArmor]) {
        existing.character.equippedArmor = 'tq_t4_armor';
      }
      if (existing.character.equippedPants && !EQUIPMENT_DEFINITIONS[existing.character.equippedPants]) {
        existing.character.equippedPants = 'tq_t4_pants';
      }
      existing.character.equippedHead = null;
      existing.character.inventory = existing.character.inventory.filter((id) => Boolean(EQUIPMENT_DEFINITIONS[id]));
      if (process.env.ADMIN_PASSWORD) {
        const salt = crypto.randomBytes(16).toString('hex');
        existing.passwordSalt = salt;
        existing.passwordHash = this.hashPassword(adminPass, salt);
      }
      this.flushNow();
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = this.hashPassword(adminPass, salt);
    const initialQuests: Record<string, PlayerQuestProgress> = {};
    for (const q of QUEST_DEFINITIONS) {
      initialQuests[q.id] = { questId: q.id, status: 'available', progress: 0 };
    }

    this.accounts.set(adminUser, {
      username: adminUser,
      passwordSalt: salt,
      passwordHash,
      isAdmin: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      character: {
        name: '[ADMIN] Võ Thánh',
        classId: 'thiet_quyen',
        level: 99,
        exp: 999999,
        availableExp: 999999,
        gold: 999999999,
        gems: 999999,
        upgrades: { hp: 20, punch: 20, blast: 20, speed: 10 },
        skillLevels: { punch: SKILL_MAX_LEVEL, blast: SKILL_MAX_LEVEL },
        equippedWeapon: 'tq_t4_weapon',
        equippedArmor: 'tq_t4_armor',
        equippedPants: 'tq_t4_pants',
        equippedHead: null,
        equippedCostume: null,
        unlockedCostumes: allCostumes,
        equippedMount: 'mount_hac_tien',
        unlockedMounts: ['mount_hac_tien'],
        inventory: allEquipment.filter((id) => !['tq_t4_weapon', 'tq_t4_armor', 'tq_t4_pants'].includes(id)).slice(0, 18),
        chest: [],
        quests: initialQuests,
      },
    });
    this.flushNow();
    console.log(`[AccountStore] Admin account ready (${adminUser}).`);
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(ACCOUNTS_FILE)) {
        const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Record<string, AccountRecord>;
        for (const [key, rec] of Object.entries(parsed)) {
          this.accounts.set(key.toLowerCase(), rec);
        }
        console.log(`[AccountStore] Loaded ${this.accounts.size} account(s).`);
      }
    } catch (err) {
      console.error('[AccountStore] Failed to load accounts:', err);
    }
  }

  private scheduleDiskWrite(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flushNow();
    }, 800);
  }

  public flushNow(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const obj: Record<string, AccountRecord> = {};
      for (const [k, v] of this.accounts.entries()) {
        obj[k] = v;
      }
      fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(obj, null, 2), 'utf-8');
    } catch (err) {
      console.error('[AccountStore] Failed to save accounts:', err);
    }
  }

  private hashPassword(password: string, salt: string): string {
    return crypto.scryptSync(password, salt, 32).toString('hex');
  }

  public register(
    rawUsername: string,
    rawPassword: string,
    characterName: string,
    classId: MartialClassId
  ): { ok: boolean; error?: string; username?: string; character?: SavedCharacterData } {
    const username = String(rawUsername || '').trim().toLowerCase();
    const password = String(rawPassword || '');

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      return { ok: false, error: 'Tài khoản chỉ gồm 3–20 ký tự (chữ không dấu, số hoặc _).' };
    }
    if (password.length < 4 || password.length > 40) {
      return { ok: false, error: 'Mật khẩu phải từ 4 đến 40 ký tự.' };
    }
    if (this.accounts.has(username)) {
      return { ok: false, error: 'Tên tài khoản đã tồn tại! Hãy chọn tên khác hoặc Đăng Nhập.' };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = this.hashPassword(password, salt);

    const initialQuests: Record<string, PlayerQuestProgress> = {};
    for (const q of QUEST_DEFINITIONS) {
      initialQuests[q.id] = { questId: q.id, status: 'available', progress: 0 };
    }

    const cleanCharName = String(characterName || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 16) || username;

    const character: SavedCharacterData = {
      name: cleanCharName,
      classId,
      level: 1,
      exp: 0,
      availableExp: 0,
      gold: 0,
      gems: 0,
      upgrades: { hp: 0, punch: 0, blast: 0, speed: 0 },
      skillLevels: { punch: 1, blast: 1 },
      equippedWeapon: null,
      equippedArmor: null,
      equippedPants: null,
      equippedHead: null,
      equippedCostume: null,
      unlockedCostumes: [],
      equippedMount: 'mount_hac_tien',
      unlockedMounts: ['mount_hac_tien'],
      inventory: [],
      chest: [],
      quests: initialQuests,
    };

    this.accounts.set(username, {
      username,
      passwordSalt: salt,
      passwordHash,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      character,
    });
    this.flushNow();
    return { ok: true, username, character };
  }

  public login(
    rawUsername: string,
    rawPassword: string
  ): { ok: boolean; error?: string; username?: string; isAdmin?: boolean; character?: SavedCharacterData } {
    const username = String(rawUsername || '').trim().toLowerCase();
    const password = String(rawPassword || '');
    const record = this.accounts.get(username);
    if (!record) {
      return { ok: false, error: 'Tài khoản không tồn tại!' };
    }
    if (record.isAdmin && !ENABLE_ADMIN_TEST) {
      return { ok: false, error: 'Tài khoản Admin Test bị khóa trong môi trường Production!' };
    }
    const candidateHash = this.hashPassword(password, record.passwordSalt);
    if (candidateHash !== record.passwordHash) {
      return { ok: false, error: 'Mật khẩu không chính xác!' };
    }
    return { ok: true, username, isAdmin: Boolean(record.isAdmin && ENABLE_ADMIN_TEST), character: record.character };
  }

  public isAdminAccount(username?: string): boolean {
    if (!username || !ENABLE_ADMIN_TEST) return false;
    const rec = this.accounts.get(username.toLowerCase());
    return Boolean(rec?.isAdmin);
  }

  public getCharacter(username: string): SavedCharacterData | null {
    const rec = this.accounts.get(username.toLowerCase());
    return rec ? rec.character : null;
  }

  public updateCharacter(username: string, data: SavedCharacterData): void {
    const key = username.toLowerCase();
    const rec = this.accounts.get(key);
    if (!rec) return;
    rec.character = data;
    rec.updatedAt = Date.now();
    this.scheduleDiskWrite();
  }

  public getLeaderboardEntries(): Array<{
    name: string;
    classId: MartialClassId;
    level: number;
    bestDoanhTraiSec?: number;
    doanhTraiClears: number;
    combatPower: number;
  }> {
    const list: Array<{
      name: string;
      classId: MartialClassId;
      level: number;
      bestDoanhTraiSec?: number;
      doanhTraiClears: number;
      combatPower: number;
    }> = [];
    for (const rec of this.accounts.values()) {
      const c = rec.character;
      const estimatedPower =
        c.combatPower ??
        Math.round(
          c.level * 120 +
            (c.upgrades?.hp || 0) * 18 +
            ((c.upgrades?.punch || 0) + (c.upgrades?.blast || 0)) * 35 +
            ((c.skillLevels?.punch || 1) + (c.skillLevels?.blast || 1)) * 80 +
            (c.bonusEventAtk || 0) * 18 +
            (c.bonusEventHp || 0) * 0.6
        );
      list.push({
        name: c.name,
        classId: c.classId,
        level: c.level,
        bestDoanhTraiSec: c.bestDoanhTraiSec,
        doanhTraiClears: c.doanhTraiClears || 0,
        combatPower: estimatedPower,
      });
    }
    return list;
  }
}

export const accountStore = new AccountStore();
