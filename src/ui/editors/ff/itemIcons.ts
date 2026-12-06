// The Pixel Remaster's item-type icons (12x12, sprites/ff-items) for item names in every Final Fantasy I-III editor. The
// Remasters tag each item's name with its icon (<IC_SRD>Longsword); the older versions' names differ, so the icon is
// picked from the name's words, with the kind of thing (weapon, armor, item) to fall back on.

import { h } from '../../dom.ts';
import { ffIconImg } from '../../sprites.ts';

export type FfGame = 'ff1' | 'ff2' | 'ff3';
export type FfItemKind = 'weapon' | 'armor' | 'item' | 'tome' | 'key';

const has = (name: string, re: RegExp) => re.test(name);

function weaponIcon(n: string, game: FfGame): string {
  if (has(n, /arrow/)) return 'arrow';
  if (has(n, /bow\b|yoichi|artemis/)) return 'bow';
  if (has(n, /boomerang|chakram|rising sun|moonring|full moon/)) return 'boomerang';
  if (has(n, /shuriken|fuma/)) return 'shuriken';
  if (has(n, /harp|lute|lyre/)) return 'harp';
  if (has(n, /\bbell\b/)) return 'bell';
  if (game === 'ff3' && has(n, /claw|knuckle|fang/)) return 'claw';
  if (game === 'ff3' && has(n, /\bbook\b|tome/)) return 'book';
  if (game === 'ff3' && has(n, /\brod\b|omnirod/)) return 'rod';
  if (has(n, /nunchuc?k|nunchaku|tonfa/)) return 'nunchaku';
  if (has(n, /\baxe|axe\b|tomahawk|haken|ogrekiller|gigantaxe/)) return 'axe';
  if (has(n, /hammer|mallet|mj[oö]llnir/)) return 'hammer';
  if (has(n, /spear|lance|trident|javelin|halberd|gungnir|longinus|partisan|pike/)) return 'spear';
  if (has(n, /katana|masa?mune|murasame|muramasa|murakumo|kotetsu|ichimonji|ashura|asura|scimi?tar|falcho?ion|sasuke|heaven's cloud/)) return 'katana';
  if (has(n, /knife|dagger|gauche|kunai|gladius|ripper|mage masher|orichalcum|cat ?claw/)) return 'knife';
  if (game === 'ff2' && has(n, /werebuster/)) return 'staff';
  if (has(n, /staff|wand|crosier|mace|cane|club|\brod\b/)) return 'staff';
  return 'sword';
}

function armorIcon(n: string): string {
  if (has(n, /shield|buckler|aegis/)) return 'shield';
  if (has(n, /helm|\bcap\b|hat\b|hood|cowl|band\b|bandana|headband|ribbon|circlet|crown|mitre|mask|tiara|beret/)) return 'helmet';
  if (has(n, /armlet|bracer|bracelet|bangle/)) return 'armlet';
  if (has(n, /glove|gauntlet|mitten|\bring\b|proring/)) return 'gloves';
  if (has(n, /robe|cloth|shirt|garb|vest|\bgi\b|dogi|kenpogi|tunic|suit|cloak|cape|jacket|surplice|gear|leotard|coat/)) return 'clothes';
  return 'armor';
}

function itemIcon(n: string, game: FfGame): string {
  if (has(n, /potion|ether|elixir|megalixir/) && !has(n, /pure|soft/)) return 'potion';
  if (game !== 'ff3' && has(n, /\btent\b|cottage|cabin|house|sleeping bag/)) return 'tent';
  return 'bag';
}

/** The icon's file name (sprites/ff-items/<name>.png) for an item called `name`. */
export function ffItemIconFile(name: string, kind: FfItemKind, game: FfGame): string {
  const n = name.toLowerCase();
  switch (kind) {
    case 'weapon': return weaponIcon(n, game);
    case 'armor': return armorIcon(n);
    case 'tome': return /cure|life|basuna|esuna|barrier|blink|protect|shell|wall|dispel|mini|silence|sap|fog|slow|swap|fear|holy|teleport/.test(n) ? 'white-tome' : 'black-tome';
    case 'key': return 'key-item';
    default: return itemIcon(n, game);
  }
}

/** Final Fantasy III (Famicom) draws its own kind icon before each name (ITEM_KINDS); the Remaster's icon for each. */
const FF3_NES_KINDS: Record<string, string> = {
  claw: 'claw', nunchuck: 'nunchaku', rod: 'rod', staff: 'staff', hammer: 'hammer', axe: 'axe', spear: 'spear', knife: 'knife',
  sword: 'sword', katana: 'katana', book: 'book', boomerang: 'boomerang', shuriken: 'shuriken', bell: 'bell', harp: 'harp',
  bow: 'bow', arrow: 'arrow', shield: 'shield', helm: 'helmet', robe: 'clothes', armor: 'armor', ring: 'armlet', glove: 'gloves',
  black: 'black-magic', white: 'white-magic', summon: 'summon-magic',
};
export const ff3NesKindIcon = (kind: string | undefined): string | undefined => (kind ? FF3_NES_KINDS[kind] : undefined);

/** Final Fantasy III (DS, PSP) weapon types (WEAPONS' third column) as icons. */
const FF3_DS_WEAPON_TYPES: Record<number, string> = {
  1: 'knife', 2: 'sword', 5: 'staff', 6: 'rod', 7: 'bow', 8: 'arrow', 9: 'book', 10: 'claw', 11: 'hammer', 12: 'axe', 13: 'spear',
  14: 'boomerang', 15: 'bell', 16: 'harp', 17: 'katana', 18: 'shuriken',
};
export const ff3DsWeaponIcon = (type: number): string | undefined => FF3_DS_WEAPON_TYPES[type];

/** The icon on its own, from its file name, hidden from screen readers (the name beside it says what it is). */
export const ffIcon = ffIconImg;

/** A field whose label is the item's icon and name, as the game's item menu lists it. */
export function ffItemField(name: string, file: string, control: Node): HTMLLabelElement {
  return h('label', { class: 'field' }, h('span', { class: 'field-label ff-item-name' }, ffIcon(file), name), control);
}

/** A picker with the picked item's icon in front of it (no icon for an empty place). */
export function ffItemPick(file: string | null, select: HTMLElement): HTMLElement {
  return h('span', { class: 'ff-item-pick' }, file ? ffIcon(file) : null, select);
}

/** What kind of thing item `id` is, from a game's KIND lists (Final Fantasy II's and III's). */
export function ffKindOf(id: number, kinds: { readonly [k: string]: readonly number[] }): FfItemKind {
  const is = (k: string) => kinds[k]?.includes(id);
  if (is('weapon') || is('arrow')) return 'weapon';
  if (is('shield') || is('head') || is('body') || is('arms')) return 'armor';
  if (is('tome')) return 'tome';
  if (is('key')) return 'key';
  return 'item';
}

/** Final Fantasy III (DS, PSP): the icon for an item from its kind and type (itemKind in core/ff3ds). */
export function ff3DsIconFile(name: string, info: { kind: string; type: number } | undefined): string {
  if (!info) return 'bag';
  switch (info.kind) {
    case 'weapon': return ff3DsWeaponIcon(info.type) ?? ffItemIconFile(name, 'weapon', 'ff3');
    case 'armor': return info.type === 0 ? 'shield' : info.type === 1 ? 'helmet' : ffItemIconFile(name, 'armor', 'ff3');
    case 'spell': return ['white-magic', 'black-magic', 'summon-magic'][info.type] ?? 'white-magic';
    case 'key': return 'key-item';
    default: return ffItemIconFile(name, 'item', 'ff3');
  }
}
