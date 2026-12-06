// Final Fantasy II (Dawn of Souls, GBA) editor UI. Loaded lazily by the shell via the game module.

import {
  BAG_SIZE, EMPTY_HAND, GEAR_SLOTS, GUESTS, GUEST_NAMES, KEY_TERMS, MAX_HP, MAX_ITEM, MAX_MP, MAX_SKILL, MAX_STAT, NAME_LENGTH,
  SPELL_SLOTS, STAT_KEYS, STAT_LABELS, WEAPON_SKILLS, asSaved, formatPlayTime,
  type Ff2GbaChar, type Ff2GbaFile, type Ff2GbaSave,
} from '../../../core/ff2gba/save.ts';
import type { MountEditor } from '../../../core/types.ts';
import { clear, field, h, numberInput, selectInput, textInput } from '../../dom.ts';
import { ff2Portrait, ff2PspPortrait, ffPose } from '../../sprites.ts';
import { tabBar, tabPanel } from '../../tabs.ts';
import { ffHpBar, ffMpBar, ffToggle, guestBoard } from '../ff/menu.ts';
import { ffItemField, ffItemIconFile, ffItemPick, ffKindOf } from '../ff/itemIcons.ts';

type Tab = 'party' | 'items' | 'gear';
const TABS: { id: Tab; label: string }[] = [
  { id: 'party', label: 'Party' },
  { id: 'items', label: 'Items' },
  { id: 'gear', label: 'Weapons, armor and books' },
];

/** The editor for a version that uses this file layout (see Ff2Format), drawing party members with `portrait`. */
const HEROES = ['firion', 'maria', 'guy', 'leon'];

export const makeFf2Editor = (portrait: (who: string, pose?: string) => HTMLImageElement): MountEditor<Ff2GbaSave> => (container, s, host) => {
  const { items: ITEMS, spells: SPELLS, kind: KIND, gearChoices: GEAR_CHOICES, maxGil: MAX_GIL } = s.format;
  const icon = (id: number) => ffItemIconFile(ITEMS[id] ?? '', ffKindOf(id, KIND), 'ff2');
  let tab: Tab = 'party';
  let file: Ff2GbaFile = s.usedFiles[0];
  let who = 0;
  const markDirty = () => host.markDirty();

  const render = () => {
    clear(container);
    const used = s.usedFiles;
    if (who >= file.party.length) who = 0;
    container.append(...[
      used.length > 1
        ? h('div', { class: 'grid' }, field('Save file', selectInput(
          used.map((f) => ({ value: f.number, label: `File ${f.number}: ${f.party[0]?.name || '—'}${f.rebirth ? ' (Soul of Rebirth)' : ''} · ${formatPlayTime(f.playTime)}` })),
          file.number, (v) => { file = s.files[Number(v) - 1]; render(); })))
        : null,
      tabBar(TABS, tab, (id) => { tab = id; render(); }),
      tabPanel(TABS, tab, tab === 'party' ? partyTab() : tab === 'items' ? itemsTab() : gearTab()),
    ].filter((n): n is HTMLElement => n !== null));
  };

  // ---------- party ----------

  function partyWindow(onPick: () => void): { node: HTMLElement; paint: () => void } {
    const node = h('div', { class: 'lcd ff-party', role: 'group', 'aria-label': 'Party' });
    const paint = () => {
      clear(node);
      node.append(...file.party.map((c, i) => h('button', {
        class: i === who ? 'ff-member on' : 'ff-member', 'aria-pressed': String(i === who),
        'aria-label': `${c.name || `Character ${i + 1}`}. Edit`,
        onclick: () => { who = i; onPick(); },
      },
      portrait(c.portrait, ffPose(c.hp === 0, c.hp, c.maxHp)),
      h('span', { class: 'ff-name' }, c.name || '—'),
      h('span', { class: 'ff-hp' }, `HP ${c.hp}/${c.maxHp}`, ffHpBar(c.hp, c.maxHp)),
      h('span', { class: 'ff-class' }, `MP ${c.mp}/${c.maxMp}`, ffMpBar(c.mp, c.maxMp)))));
    };
    paint();
    return { node, paint };
  }

  function partyTab(): Node {
    const sheet = h('div', { class: 'stack' });
    const win = partyWindow(() => { win.paint(); drawSheet(); });
    const drawSheet = () => { clear(sheet); sheet.append(...characterSheet(file.party[who], win.paint)); };
    drawSheet();
    return h('div', { class: 'stack' }, win.node, file.canPickGuest ? guestCard() : null, sheet);
  }

  /** Who is in the fourth place. Picking someone shows their sheet. */
  function guestCard(): Node {
    return h('section', { class: 'card' },
      h('h3', {}, 'Fourth member'),
      guestBoard(GUESTS.map((id) => ({ id, name: GUEST_NAMES[id], sprite: portrait(s.format.portraits[id]) })), file.guest, (id) => {
        file.setGuest(id);
        who = id === null ? Math.min(who, 2) : 3;
        markDirty();
        render();
      }),
      h('p', { class: 'field-hint' }, 'The story swaps guests as it goes, so whoever joins next takes this place.'));
  }

  function characterSheet(c: Ff2GbaChar, repaint: () => void): Node[] {
    const edited = () => { markDirty(); repaint(); };
    const redraw = () => { markDirty(); render(); };
    const nameNote = h('span', { class: 'field-hint' });
    const name = textInput(c.name, NAME_LENGTH, (v) => {
      c.name = v;
      nameNote.textContent = asSaved(v) !== v ? `Saved as “${asSaved(v)}”: the name screen has letters, numbers and some punctuation, but no spaces.` : '';
      edited();
    }, { 'aria-label': 'Name' });

    const basics = h('section', { class: 'card' },
      h('h3', { class: 'ff-sheet-title' }, portrait(c.portrait, ffPose(c.hp === 0, c.hp, c.maxHp)), h('span', {}, c.name || `Character ${who + 1}`)),
      s.format.guestNamesFixed && !HEROES.includes(c.portrait)
        ? h('p', { class: 'field-hint' }, 'The game always calls guests by their own names, so only Firion, Maria, Guy and Leon can be renamed.')
        : h('div', { class: 'grid' }, h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Name'), name, nameNote)),
      h('div', { class: 'grid pair' },
        field('HP', numberInput(c.hp, 0, MAX_HP, (v) => { c.hp = v; edited(); })),
        field('Max HP', numberInput(c.maxHp, 1, MAX_HP, (v) => { c.maxHp = v; edited(); })),
        field('MP', numberInput(c.mp, 0, MAX_MP, (v) => { c.mp = v; edited(); })),
        field('Max MP', numberInput(c.maxMp, 0, MAX_MP, (v) => { c.maxMp = v; edited(); })),
      ),
      h('div', { class: 'subgroup' },
        h('h4', {}, 'Stats'),
        h('div', { class: 'grid compact' },
          STAT_KEYS.map((k) => field(STAT_LABELS[k], numberInput(c.stat(k), 1, MAX_STAT, (v) => { c.setStat(k, v); markDirty(); }))))),
      h('div', { class: 'subgroup' },
        h('h4', {}, 'Weapon skills'),
        h('div', { class: 'grid compact' },
          WEAPON_SKILLS.map((n, i) => field(n, numberInput(c.skill(i).level, 1, MAX_SKILL, (v) => { c.setSkillLevel(i, v); markDirty(); }))))),
      h('div', { class: 'button-row' },
        h('button', { onclick: () => { c.restore(); redraw(); } }, 'Restore HP and MP')),
    );
    return [basics, gearCard(c, redraw), magicCard(c, redraw)];
  }

  function gearCard(c: Ff2GbaChar, redraw: () => void): Node {
    const rows = GEAR_SLOTS.map((slot, g) => {
      const current = c.gear(g);
      const ids = GEAR_CHOICES[g].includes(current) || c.isEmpty(g) ? GEAR_CHOICES[g] : [current, ...GEAR_CHOICES[g]];
      const options = [{ value: g < 2 ? EMPTY_HAND : 0, label: '—' }, ...ids.map((id) => ({ value: id, label: ITEMS[id] || `Item ${id}` }))];
      return field(slot, ffItemPick(c.isEmpty(g) ? null : icon(current), selectInput(options, current, (v) => { c.setGear(g, Number(v)); redraw(); })));
    });
    return h('section', { class: 'card' },
      h('h3', {}, 'Equipped'),
      h('div', { class: 'grid' }, rows),
      h('p', { class: 'field-hint' }, 'Worn gear isn’t in the bag, so what you take off here is gone. Add it on the Weapons, armor and books tab if you want to keep it.'));
  }

  function magicCard(c: Ff2GbaChar, redraw: () => void): Node {
    const known = c.spells;
    const rows = known.map((sp) => h('div', { class: 'ff-spell-row' },
      field(SPELLS[sp.id - 1], numberInput(sp.level, 1, MAX_SKILL, (v) => { c.setSpellLevel(sp.id, v); markDirty(); })),
      h('button', { class: 'ff-forget', 'aria-label': `Forget ${SPELLS[sp.id - 1]}`, onclick: () => { c.forget(sp.id); redraw(); } }, 'Forget')));
    const unknown = SPELLS.map((n, i) => ({ value: i + 1, label: n })).filter((o) => !c.knows(o.value));
    const add = known.length < SPELL_SLOTS && unknown.length
      ? field('Learn a spell', selectInput([{ value: 0, label: 'Pick a spell…' }, ...unknown], 0, (v) => { if (Number(v)) { c.learn(Number(v)); redraw(); } }))
      : null;
    return h('section', { class: 'card' },
      h('h3', {}, 'Magic'),
      h('p', { class: 'muted card-note' }, `Up to ${SPELL_SLOTS} spells, each at level 1 to ${MAX_SKILL}.`),
      h('div', { class: 'ff2-spells' }, rows),
      ...(add ? [add] : []));
  }

  // ---------- items ----------

  function itemsTab(): Node {
    const countable = new Set([...KIND.item, ...KIND.weapon, ...KIND.shield, ...KIND.head, ...KIND.body, ...KIND.arms, ...KIND.tome]);
    const keyItems = file.bag.filter((x) => !countable.has(x.id) && x.id !== EMPTY_HAND);
    return h('div', { class: 'stack' },
      h('section', { class: 'card' },
        h('h3', {}, 'Gil and items'),
        h('div', { class: 'grid' }, field('Gil', numberInput(file.gil, 0, MAX_GIL, (v) => { file.gil = v; markDirty(); }))),
        countGrid(KIND.item),
        h('div', { class: 'button-row' },
          h('button', { onclick: () => { file.gil = MAX_GIL; KIND.item.forEach((id) => { if (ITEMS[id] && (file.count(id) || !file.bagFull)) file.setCount(id, MAX_ITEM); }); markDirty(); render(); } }, 'Max gil and items'))),
      keyItems.length
        ? h('section', { class: 'card' }, h('h3', {}, 'Key items'), h('p', {}, keyItems.map((x) => ITEMS[x.id]).join(', ')),
          h('p', { class: 'field-hint' }, 'Key items move the story on, so they can’t be changed here.'))
        : h('span'),
      keyTermsCard());
  }

  function keyTermsCard(): Node {
    const terms = file.keyTerms;
    if (!terms) return h('span');
    const toggles = (from: number, to: number) => h('div', { class: 'ff-toggles' }, terms.names.slice(from, to).map((n, k) =>
      ffToggle(n, terms.knows(from + k + 1), (on) => { terms.set(from + k + 1, on); markDirty(); })));
    return h('section', { class: 'card' },
      h('h3', {}, 'Key terms'),
      toggles(0, KEY_TERMS.length),
      // The PSP's extra terms are the words that break the Arcane Labyrinth's seals.
      terms.names.length > KEY_TERMS.length && [h('h4', {}, 'Arcane Labyrinth'), toggles(KEY_TERMS.length, terms.names.length)],
      h('p', { class: 'field-hint' }, 'Asking people about key terms moves the story on, so learning one early can skip ahead or leave a quest stuck.'));
  }

  function gearTab(): Node {
    return h('div', { class: 'stack' },
      h('section', { class: 'card' }, h('h3', {}, 'Weapons'), countGrid(KIND.weapon)),
      h('section', { class: 'card' }, h('h3', {}, 'Shields and armor'), countGrid([...KIND.shield, ...KIND.head, ...KIND.body, ...KIND.arms])),
      h('section', { class: 'card' }, h('h3', {}, 'Spell books'), countGrid(KIND.tome)));
  }

  function countGrid(ids: readonly number[]): Node {
    const note = h('p', { class: 'field-hint' }, file.bagFull ? `The bag holds ${BAG_SIZE} kinds of thing and is full: set something to 0 to make room.` : '');
    return h('div', {},
      h('div', { class: 'grid compact' }, ids.filter((id) => ITEMS[id]).map((id) =>
        ffItemField(ITEMS[id], icon(id), numberInput(file.count(id), 0, MAX_ITEM, (v) => { file.setCount(id, v); markDirty(); })))),
      note);
  }

  render();
};

export const mountFf2GbaEditor = makeFf2Editor(ff2Portrait);
export const mountFf2PspEditor = makeFf2Editor(ff2PspPortrait);
