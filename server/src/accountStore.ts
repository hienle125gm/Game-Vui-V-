import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  COSTUME_DEFINITIONS,
  DiscipleState,
  EnhanceMaterialId,
  EQUIPMENT_DEFINITIONS,
  EquipSlot,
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
  disciple?: DiscipleState | null;
  enhanceLevels?: Partial<Record<EquipSlot, number>>;
  enhanceMaterials?: Partial<Record<EnhanceMaterialId, number>>;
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
const DEFAULT_SUPABASE_URL = 'https://hoaritvcxcxkirofgiyd.supabase.co';

interface SupabaseAccountRow {
  username: string;
  password_salt: string;
  password_hash: string;
  is_admin: boolean;
  character: SavedCharacterData;
  created_at: string;
  updated_at: string;
}

export class AccountStore {
  private accounts = new Map<string, AccountRecord>();
  private dirtyUsernames = new Set<string>();
  private saveTimer: NodeJS.Timeout | null = null;
  private cloudSyncTimer: NodeJS.Timeout | null = null;
  private supabaseUrl: string;
  private supabaseKey: string;
  private initialized = false;

  constructor() {
    this.supabaseUrl = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
    this.supabaseKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      ''
    ).trim();
    this.loadFromDisk();
    if (ENABLE_ADMIN_TEST) {
      this.ensureAdminTestAccount();
    }
  }

  public get isCloudEnabled(): boolean {
    return Boolean(this.supabaseUrl && this.supabaseKey);
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (!this.isCloudEnabled) {
      console.log('[AccountStore] Running in LOCAL DISK mode (set SUPABASE_SERVICE_ROLE_KEY to enable Supabase Cloud).');
      return;
    }

    try {
      const res = await fetch(`${this.supabaseUrl}/rest/v1/game_accounts?select=*`, {
        method: 'GET',
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        const body = await res.text();
        console.error(`[AccountStore] Supabase load failed (${res.status}):`, body);
        return;
      }
      const rows = (await res.json()) as SupabaseAccountRow[];
      let loadedCount = 0;
      for (const row of rows) {
        const key = row.username.toLowerCase();
        const cloudUpdated = Date.parse(row.updated_at) || Date.now();
        const cloudCreated = Date.parse(row.created_at) || cloudUpdated;
        const localRec = this.accounts.get(key);
        if (!localRec || cloudUpdated >= localRec.updatedAt) {
          this.accounts.set(key, {
            username: key,
            passwordSalt: row.password_salt,
            passwordHash: row.password_hash,
            isAdmin: Boolean(row.is_admin),
            createdAt: cloudCreated,
            updatedAt: cloudUpdated,
            character: row.character,
          });
          loadedCount++;
        } else {
          // Local copy is newer; queue upload to cloud
          this.dirtyUsernames.add(key);
        }
      }

      // Queue any local-only accounts to be uploaded to Supabase
      const cloudKeys = new Set(rows.map((r) => r.username.toLowerCase()));
      for (const key of this.accounts.keys()) {
        if (!cloudKeys.has(key)) {
          this.dirtyUsernames.add(key);
        }
      }

      if (ENABLE_ADMIN_TEST) {
        this.ensureAdminTestAccount();
      }
      this.flushNow();
      await this.flushCloudNow();
      console.log(`[AccountStore] Supabase Cloud connected! Synced ${this.accounts.size} account(s) (${loadedCount} from cloud).`);
    } catch (err) {
      console.error('[AccountStore] Supabase init error:', err);
    }
  }

  private scheduleCloudSync(username: string): void {
    if (!this.isCloudEnabled) return;
    this.dirtyUsernames.add(username.toLowerCase());
    if (this.cloudSyncTimer) return;
    this.cloudSyncTimer = setTimeout(() => {
      this.cloudSyncTimer = null;
      void this.flushCloudNow();
    }, 1200);
  }

  public async flushCloudNow(): Promise<void> {
    if (!this.isCloudEnabled || this.dirtyUsernames.size === 0) return;
    const keys = Array.from(this.dirtyUsernames);
    this.dirtyUsernames.clear();

    const payload: SupabaseAccountRow[] = [];
    for (const k of keys) {
      const rec = this.accounts.get(k);
      if (!rec) continue;
      payload.push({
        username: rec.username,
        password_salt: rec.passwordSalt,
        password_hash: rec.passwordHash,
        is_admin: Boolean(rec.isAdmin),
        character: rec.character,
        created_at: new Date(rec.createdAt || Date.now()).toISOString(),
        updated_at: new Date(rec.updatedAt || Date.now()).toISOString(),
      });
    }
    if (payload.length === 0) return;

    try {
      const res = await fetch(`${this.supabaseUrl}/rest/v1/game_accounts?on_conflict=username`, {
        method: 'POST',
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error(`[AccountStore] Supabase upsert failed (${res.status}):`, errText);
        // Re-queue failed keys so next tick retries
        for (const k of keys) this.dirtyUsernames.add(k);
      }
    } catch (err) {
      console.error('[AccountStore] Supabase upsert error:', err);
      for (const k of keys) this.dirtyUsernames.add(k);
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
    this.dirtyUsernames.add(username);
    void this.flushCloudNow();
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
    this.scheduleCloudSync(key);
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
