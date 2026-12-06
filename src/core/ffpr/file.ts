// Opening a Pixel Remaster (Steam) save: unwrap it (crypto.ts), read the JSON losslessly (json.ts), and work out which
// game it's from. One slot file is one save; the games also keep a system file (bestiary, unlocks) beside the slots,
// which has no "userData" and isn't opened here.

import { openPrFile, sealPrFile } from './crypto.ts';
import { DATA as FF1 } from './data-ff1.ts';
import { Doc, Num, Packed, type Json, type JsonObject } from './json.ts';

export type PrGame = 'ff1' | 'ff2' | 'ff3' | 'ff4' | 'ff5' | 'ff6';

export interface PrOpened {
  json: string;
  bom: boolean;
  /** What followed the Base64 (CR LF in game-written files), written back the same. */
  tail: string;
  game: PrGame | null;
}

// detect() runs once per module and three modules share this format, so the (fairly slow) unwrap is done once per file.
const cache = new WeakMap<Uint8Array, PrOpened | null>();

/** The save inside `data` if it's a Pixel Remaster slot file, or null. Never throws. */
export function openPr(data: Uint8Array): PrOpened | null {
  if (cache.has(data)) return cache.get(data)!;
  let out: PrOpened | null = null;
  try {
    const { json, bom, tail } = openPrFile(data);
    if (json.startsWith('{"id":') && json.includes('"userData":"')) out = { json, bom, tail, game: whichGame(new Doc(json)) };
  } catch {
    out = null;
  }
  cache.set(data, out);
  return out;
}

const list = (doc: Doc, owner: JsonObject, key: string, parent?: Packed): Json[] => {
  const p = doc.open(owner, key, parent).obj.target;
  return Array.isArray(p) ? p : [];
};

let ff1Gear: Set<number> | null = null;
/** Whether every piece a character has on is Final Fantasy I gear, or its "Empty"/"None" entry for that slot. */
function wearsFf1Gear(doc: Doc, ch: JsonObject): boolean {
  ff1Gear ??= new Set(FF1.gear.map((g) => g[0]));
  const eq = doc.open(ch, 'equipmentList').obj;
  const keys = Array.isArray(eq.keys) ? eq.keys : [], values = Array.isArray(eq.values) ? eq.values : [];
  if (!values.length) return false;
  return values.every((v, i) => {
    if (typeof v !== 'string') return false;
    const id = doc.open(values, i).obj.contentId;
    const slot = keys[i] instanceof Num ? keys[i].value : 0;
    return id instanceof Num && (ff1Gear!.has(id.value) || id.value === FF1.empty[slot - 1]);
  });
}

/**
 * Which game a slot is from. The six games write the same fields, so this goes by what each one fills in: Final Fantasy
 * II's characters carry ten weapon-skill entries, III's carry its two extra skill entries and one job entry per job
 * unlocked, V adds its own fields to the save, and I's characters have none of those, the six starting classes in
 * their job list, a class from 1-12 and only Final Fantasy I gear on.
 */
export function whichGame(doc: Doc): PrGame | null {
  try {
    const userNode = doc.open(doc.root, 'userData');
    const user = userNode.obj;
    if ('braveBladeEscapeCount' in user || 'wonderWandIndex' in user) return 'ff5';
    const chars = list(doc, user, 'ownedCharacterList', userNode);
    if (!chars.length) return null;
    const listNode = doc.open(user, 'ownedCharacterList', userNode);
    const target = listNode.obj.target as Json[];
    const votes = new Map<PrGame, number>();
    for (let i = 0; i < target.length; i++) {
      const ch = doc.open(target, i, listNode).obj;
      const skillKeys = (doc.open(ch, 'skillLevelTargets').obj.keys as Json[] | undefined)?.length ?? 0;
      const jobList = (doc.open(ch, 'jobList').obj.target as Json[] | undefined) ?? [];
      const jobs = jobList.length;
      const job = ch.jobId instanceof Num ? ch.jobId.value : 0;
      let g: PrGame | null = null;
      if (skillKeys === 10) g = 'ff2';
      else if (skillKeys === 2) g = 'ff3';
      else if (skillKeys === 0 && jobs === 6 && job >= 1 && job <= 12 && ff1Jobs(doc, jobList) && wearsFf1Gear(doc, ch)) g = 'ff1';
      if (g) votes.set(g, (votes.get(g) ?? 0) + 1);
    }
    let best: PrGame | null = null, bestN = 0;
    for (const [g, n] of votes) if (n > bestN) { best = g; bestN = n; }
    return bestN * 2 > target.length ? best : null;
  } catch {
    return null;
  }
}

/** Whether a job list holds the six starting classes, 1-6, as every Final Fantasy I character's does. */
function ff1Jobs(doc: Doc, list: Json[]): boolean {
  const ids = list.map((v, i) => (typeof v === 'string' ? doc.open(list, i).obj.id : undefined));
  return ids.every((id) => id instanceof Num) && new Set(ids.map((id) => (id as Num).value)).size === 6 &&
    ids.every((id) => (id as Num).value >= 1 && (id as Num).value <= 6);
}

export { sealPrFile };
