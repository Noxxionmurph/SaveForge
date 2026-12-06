// Pixel Remaster check helper, for testing edits on saves the Steam games wrote (Node 22.18 or newer), from the repo root:
//   node scripts/ffpr-check.ts dump <ff1|ff2|ff3> <file>
//   node scripts/ffpr-check.ts edit <ff2|ff3> <kind> <in> <out>
// FF2 kinds: all, skill, spell, mp, sword, items.  FF3 kinds: all, job, level, sword, items, arrows.
import { readFileSync, writeFileSync } from 'node:fs';
import { PrSave, FF2_SKILLS } from '../src/core/ffpr/save.ts';
import { openPrFile } from '../src/core/ffpr/crypto.ts';

const [cmd, game, ...rest] = process.argv.slice(2);
const { DATA } = await import(`../src/core/ffpr/data-${game}.ts`);
const open = (p: string) => new PrSave(new Uint8Array(readFileSync(p)), DATA);
const find = (list: any[], name: string) => { const h = list.find((x) => x[1] === name); if (!h) throw new Error('no ' + name); return h[0]; };
const cond = (name: string) => find(DATA.conditions, name);
const nm = (id: number) => (DATA.gear.find((g: any) => g[0] === id) ?? DATA.items.find((g: any) => g[0] === id) ?? [0, '?'])[1];

function dump(path: string) {
  const s = open(path);
  console.log(`gil ${s.gil}`);
  for (const c of s.members) {
    let line = `${c.name} | ${c.jobName} | Lv ${c.level} Exp ${c.exp} | HP ${c.hp}/${c.maxHp} MP ${c.mp}/${c.maxMp}`;
    line += ' | gear ' + [1, 2, 3, 4, 5].map((k) => `${nm(c.gear(k))}x${c.gearCount(k)}`).join(', ');
    if (game === 'ff2') {
      line += ' | skills ' + FF2_SKILLS.map((k) => `${k.label} ${c.skillLevel(k.key)}`).join(', ');
      line += ' | spells ' + c.spells.map(([g, lv]) => `${DATA.spellGroups[g][2]} ${lv}`).join(', ');
    }
    if (game === 'ff3') line += ' | job levels ' + DATA.jobs.map((j: string, i: number) => [j, c.jobLevel(i + 1)]).filter(([, l]: any) => l > 1).map(([j, l]: any) => `${j} ${l}`).join(', ');
    console.log(line + ' | conditions ' + c.conditions.join(','));
  }
  // The raw entries, to compare with what the game writes.
  const u = JSON.parse(JSON.parse(openPrFile(new Uint8Array(readFileSync(path))).json).userData);
  const owned = JSON.parse(u.ownedCharacterList).target.map((x: string) => JSON.parse(x));
  for (const c of owned) console.log('raw equipment', c.name, JSON.parse(c.equipmentList).values.map((v: string) => { const o = JSON.parse(v); return `${o.contentId}:${nm(o.contentId)}x${o.count}`; }).join(' | '));
  const bag = JSON.parse(u.normalOwnedItemList).target.map((x: string) => JSON.parse(x));
  console.log('raw bag', bag.map((o: any) => `${o.contentId}:${nm(o.contentId)}x${o.count}`).join(', '));
  console.log('raw sort list', u.normalOwnedItemSortIdList);
  if (game === 'ff3') console.log('released jobs', s.releasedJobs.join(','));
}

if (cmd === 'dump') dump(rest[0]);
else if (cmd === 'edit') {
  const [kind, inPath, outPath] = rest;
  const before = open(inPath), s = open(inPath);
  const [a, b, c] = s.members;
  const all = kind === 'all';
  a.name = kind.slice(0, 1).toUpperCase() + kind.slice(1);
  if (game === 'ff2') {
    if (all || kind === 'skill') a.setSkillLevel(0, 5); // Sword 5
    if (all || kind === 'spell') { a.setSpell(0, 3); b.setSpell(20, 2); } // Firion learns Fire 3, Maria gets Cure 2
    if (all || kind === 'mp') { a.maxMp = 30; a.mp = 30; }
    if (all || kind === 'sword') { a.setGear(1, find(DATA.gear, 'Mythril Sword')); a.setGear(2, find(DATA.gear, 'Mythril Shield')); }
    if (all || kind === 'items') { s.gil = 54321; s.setCount(find(DATA.items, 'Potion'), 9); s.setCount(find(DATA.items, 'Ether'), 2); c.setCondition(cond('Poison'), true); s.setKeyTerm(918, true); }
  } else {
    if (all || kind === 'job') { s.setJobOpen(2, true); a.changeJob(2); a.setJobLevel(2, 10); }
    if (all || kind === 'level') { a.level = 10; a.maxHp = 200; a.hp = 200; }
    if (all || kind === 'sword') a.setGear(1, find(DATA.gear, 'Longsword'));
    if (all || kind === 'items') { s.gil = 54321; s.setCount(find(DATA.items, 'Potion'), 9); s.setCount(find(DATA.items, 'Phoenix Down'), 4); c.setCondition(cond('Poison'), true); }
    // Bow and arrows in the bag only, to equip in the game's own Equip menu and see how it stores a quiver.
    if (all || kind === 'arrows') { s.setCount(find(DATA.gear, 'Bow'), 1); s.setCount(find(DATA.gear, 'Wooden Arrow'), 20); }
  }
  writeFileSync(outPath, s.serialize());
  const r = open(outPath); // round trip: the written file must open again
  console.log(`${kind}: slot id ${(r.doc.root as any).id?.text ?? (r.doc.root as any).id}\n` + r.describeChanges(before).flatMap((g: any) => [g.title + ':', ...g.lines.map((l: string) => '  ' + l)]).join('\n'));
  dump(outPath);
} else console.log('usage: see the top of this file');
