// Final Fantasy (WonderSwan Color, Japan) editor UI. Loaded lazily by the shell via the game module.

import {
  AILMENTS, CATEGORY_NAMES, CLASSES, GEAR_ORDER, GEAR_SLOTS, MAX_EXP, MAX_GIL, MAX_HP, MAX_ITEM, MAX_LEVEL, MAX_MP, MAX_STAT, ORB_NAMES,
  NAME_LENGTH, SPELLS_PER_LEVEL, STAT_KEYS, STAT_LABELS, armorFor, asSaved, canLearn, className, formatPlayTime,
  type Category, type Ff1WscChar, type Ff1WscFile, type Ff1WscSave,
} from '../../../core/ff1wsc/save.ts';
import { ARMOR, KEY_ITEMS, SPELLS, WEAPONS } from '../../../core/ff1wsc/tables.ts';
import type { MountEditor } from '../../../core/types.ts';
import { clear, field, h, numberInput, selectInput, textInput } from '../../dom.ts';
import { ff1ClassSprite, statusBadges, ffPose } from '../../sprites.ts';
import { ffItemField, ffItemIconFile, ffItemPick } from '../ff/itemIcons.ts';
import { tabBar, tabPanel } from '../../tabs.ts';
import { classBoard, ffHpBar, statusPicker } from '../ff/menu.ts';

type Tab = 'party' | 'items' | 'gear';
const TABS: { id: Tab; label: string }[] = [
  { id: 'party', label: 'Party' },
  { id: 'items', label: 'Items' },
  { id: 'gear', label: 'Weapons and armor' },
];

/** The sprite for a class: the save numbers the promoted classes from 8, the sprites follow straight on from the six. */
const wscSprite = (cls: number) => (cls >= 8 ? cls - 2 : cls);

export const mountFf1WscEditor: MountEditor<Ff1WscSave> = (container, s, host) => {
  let tab: Tab = 'party';
  let file: Ff1WscFile = s.usedFiles[0];
  let who = 0;
  const markDirty = () => host.markDirty();

  const render = () => {
    clear(container);
    const used = s.usedFiles;
    container.append(...[
      used.length > 1
        ? h('div', { class: 'grid' }, field('Save file', selectInput(
          used.map((f) => ({ value: f.index, label: `${f.label}: ${f.party[0].name || '—'} · ${formatPlayTime(f.playTime)}` })),
          file.index, (v) => { file = s.files[Number(v)]; render(); })))
        : null,
      tabBar(TABS, tab, (id) => { tab = id; render(); }),
      tabPanel(TABS, tab, tab === 'party' ? partyTab() : tab === 'items' ? itemsTab() : gearTab()),
    ].filter((n): n is HTMLElement => n !== null));
  };

  // ---------- party ----------

  /** The four party windows of the game's menu: name, class, level and HP. Tap one to edit that character. */
  function partyWindow(onPick: () => void): { node: HTMLElement; paint: () => void } {
    const node = h('div', { class: 'lcd ff-party', role: 'group', 'aria-label': 'Party' });
    const paint = () => {
      clear(node);
      node.append(...file.party.map((c, i) => h('button', {
        class: i === who ? 'ff-member on' : 'ff-member', 'aria-pressed': String(i === who),
        'aria-label': `${c.name || `Character ${i + 1}`}, ${className(c.cls)}, level ${c.level}. Edit`,
        onclick: () => { who = i; onPick(); },
      },
      ff1ClassSprite(wscSprite(c.cls), 'wsc', ffPose(c.ailment === 1, c.hp, c.maxHp)),
      h('span', { class: 'ff-name' }, c.name || '—', ...statusBadges(AILMENTS.find((a) => a.bit === c.ailment)?.label)),
      h('span', { class: 'ff-class' }, className(c.cls)),
      h('span', { class: 'ff-lv' }, `Lv ${c.level}`),
      h('span', { class: 'ff-hp' }, c.ailment ? AILMENTS.find((a) => a.bit === c.ailment)?.label ?? 'Ailing' : `HP ${c.hp}/${c.maxHp}`, ffHpBar(c.ailment === 1 ? 0 : c.hp, c.maxHp)))));
    };
    paint();
    return { node, paint };
  }

  function partyTab(): Node {
    const sheet = h('div', { class: 'stack' });
    const win = partyWindow(() => { win.paint(); drawSheet(); });
    const drawSheet = () => { clear(sheet); sheet.append(...characterSheet(file.party[who], win.paint)); };
    drawSheet();
    return h('div', { class: 'stack' }, win.node, sheet);
  }

  function characterSheet(c: Ff1WscChar, repaint: () => void): Node[] {
    const edited = () => { markDirty(); repaint(); };
    const redraw = () => { markDirty(); render(); };
    const nameNote = h('span', { class: 'field-hint' });
    const name = textInput(c.name, NAME_LENGTH, (v) => {
      c.name = v;
      nameNote.textContent = asSaved(v) !== v ? `Saved as “${asSaved(v)}”: up to four kana, letters or numbers, no spaces.` : '';
      edited();
    }, { 'aria-label': 'Name' });

    const basics = h('section', { class: 'card' },
      h('h3', { class: 'ff-sheet-title' }, ff1ClassSprite(wscSprite(c.cls), 'wsc', ffPose(c.ailment === 1, c.hp, c.maxHp)), h('span', {}, c.name || `Character ${who + 1}`)),
      h('div', { class: 'grid' },
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Name'), name, nameNote),
        field('Level', numberInput(c.level, 1, MAX_LEVEL, (v) => { c.level = v; edited(); })),
        field('Exp', numberInput(c.exp, 0, MAX_EXP, (v) => { c.exp = v; markDirty(); }), 'Extra Exp turns into level ups after your next battle.'),
      ),
      h('div', { class: 'grid pair' },
        field('HP', numberInput(c.hp, 0, MAX_HP, (v) => { c.hp = v; edited(); })),
        field('Max HP', numberInput(c.maxHp, 1, MAX_HP, (v) => { c.maxHp = v; edited(); })),
      ),
      h('div', { class: 'subgroup' },
        h('h4', {}, 'Stats'),
        h('div', { class: 'grid compact' },
          STAT_KEYS.map((k) => field(STAT_LABELS[k], numberInput(c.stat(k), 1, MAX_STAT, (v) => { c.setStat(k, v); markDirty(); }))))),
      h('div', { class: 'subgroup' },
        h('h4', {}, 'Ailment'),
        statusPicker(AILMENTS.map((a) => ({ value: a.bit, label: a.label })), c.ailment, (v) => { c.ailment = v; redraw(); })),
      h('div', { class: 'button-row' },
        h('button', { onclick: () => { c.restore(); redraw(); } }, 'Restore HP and MP')),
    );
    const classes = h('section', { class: 'card' }, h('h3', {}, 'Class'),
      classBoard(CLASSES, c.cls, (id) => ff1ClassSprite(wscSprite(id), 'wsc'), (id) => { c.cls = id; redraw(); }));
    const cards: Node[] = [basics, classes, gearCard(c, redraw)];
    const magic = magicCard(c, redraw);
    if (magic) cards.push(magic);
    return cards;
  }

  function gearCard(c: Ff1WscChar, redraw: () => void): Node {
    const rows = GEAR_ORDER.map((g) => {
      const slot = GEAR_SLOTS[g];
      const ids = g === 0 ? WEAPONS.map((_, i) => i + 1) : armorFor(g);
      const names = g === 0 ? WEAPONS : ARMOR;
      const options = [{ value: 0, label: '—' }, ...ids.map((id) => ({ value: id, label: c.canWear(g, id) ? names[id - 1] : `${names[id - 1]} (can’t equip)` }))];
      return field(slot, ffItemPick(c.gear(g) ? ffItemIconFile(names[c.gear(g) - 1] ?? '', g === 0 ? 'weapon' : 'armor', 'ff1') : null,
        selectInput(options, c.gear(g), (v) => { c.setGear(g, Number(v)); redraw(); })));
    });
    return h('section', { class: 'card' },
      h('h3', {}, 'Equipped'),
      h('div', { class: 'grid' }, rows),
      h('p', { class: 'field-hint' }, 'Worn gear isn’t in the bag, so what you take off here is gone. Add it on the Weapons and armor tab if you want to keep it.'));
  }

  function magicCard(c: Ff1WscChar, redraw: () => void): Node | null {
    const known = c.spells;
    const learnable = (sp: number) => canLearn(c.cls, sp);
    if (!known.length && !c.hasMp && !SPELLS.some((_, i) => learnable(i + 1))) return null;
    const rows = Array.from({ length: 8 }, (_, lv) => {
      const choices = [...[1, 2, 3, 4].map((k) => lv * 4 + k), ...[1, 2, 3, 4].map((k) => 32 + lv * 4 + k)]
        .filter((sp) => learnable(sp) || known.includes(sp));
      if (!choices.length) return null;
      const full = known.filter((sp) => choices.includes(sp)).length >= SPELLS_PER_LEVEL;
      return h('div', { class: 'ff-magic-row' },
        h('span', { class: 'ff-magic-lv' }, `L${lv + 1}`),

        h('div', { class: 'ff-toggles' }, choices.map((sp) => {
          const on = known.includes(sp);
          return h('button', {
            class: 'ff-toggle', 'aria-pressed': String(on), disabled: !on && full,
            onclick: () => { if (c.setKnows(sp, !on)) redraw(); },
          }, learnable(sp) ? SPELLS[sp - 1] : `${SPELLS[sp - 1]} (can’t learn)`);
        })),
        h('div', { class: 'ff-mp' },
          numberInput(c.mp(lv + 1), 0, MAX_MP, (v) => { c.setMp(lv + 1, v); markDirty(); }, { 'aria-label': `Level ${lv + 1} MP` }),
          h('span', { 'aria-hidden': 'true' }, '/'),
          numberInput(c.maxMp(lv + 1), 0, MAX_MP, (v) => { c.setMaxMp(lv + 1, v); markDirty(); }, { 'aria-label': `Level ${lv + 1} max MP` })));
    }).filter((n): n is HTMLElement => n !== null);
    return h('section', { class: 'card' },
      h('h3', {}, 'Magic'),
      h('p', { class: 'muted card-note' }, 'Three spells per level. MP is charges per level, up to 9.'),
      ...rows);
  }

  // ---------- items ----------

  function itemsTab(): Node {
    return h('div', { class: 'stack' },
      h('section', { class: 'card' },
        h('h3', {}, 'Gil and items'),
        h('div', { class: 'grid' }, field('Gil', numberInput(file.gil, 0, MAX_GIL, (v) => { file.gil = v; markDirty(); }))),
        countGrid('item'),
        h('div', { class: 'button-row' },
          h('button', { onclick: () => { file.gil = MAX_GIL; CATEGORY_NAMES.item.forEach((_, i) => file.setCount('item', i + 1, MAX_ITEM)); markDirty(); render(); } }, 'Max gil and items'))),
      h('section', { class: 'card' },
        h('h3', {}, 'Key items'),
        h('div', { class: 'ff-toggles' }, KEY_ITEMS.map((n, i) => toggle(n, file.hasKeyItem(i + 1), (on) => file.setKeyItem(i + 1, on)))),
        h('p', { class: 'field-hint' }, 'Key items move the story on when you use or hand them over, so adding one can skip ahead or leave a quest stuck.')),
      h('section', { class: 'card' },
        h('h3', {}, 'Orbs'),
        h('div', { class: 'ff-toggles' }, ORB_NAMES.map((n, i) => toggle(`${n} Orb`, file.orbLit(i), (on) => file.setOrb(i, on)))),
        h('p', { class: 'field-hint' }, 'Lit Orbs are what open the way to the end of the game.')));
  }

  function gearTab(): Node {
    return h('div', { class: 'stack' },
      h('section', { class: 'card' }, h('h3', {}, 'Weapons'), countGrid('weapon')),
      h('section', { class: 'card' }, h('h3', {}, 'Armor'), countGrid('armor')));
  }

  function countGrid(cat: Category): Node {
    return h('div', { class: 'grid compact' }, CATEGORY_NAMES[cat].map((n, i) =>
      ffItemField(n, ffItemIconFile(n, cat, 'ff1'), numberInput(file.count(cat, i + 1), 0, MAX_ITEM, (v) => { file.setCount(cat, i + 1, v); markDirty(); }))));
  }

  /** An on/off button, lit up as a game window when you have it. */
  function toggle(label: string, on: boolean, set: (on: boolean) => void): HTMLElement {
    const btn = h('button', { class: 'ff-toggle', 'aria-pressed': String(on) }, label);
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      set(next);
      btn.setAttribute('aria-pressed', String(next));
      markDirty();
    });
    return btn;
  }

  render();
};
