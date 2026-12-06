// Sprite images (credits in CREDITS.md). They are loaded from the separate artwork site (see art.ts). A file that
// can't be loaded hides its <img> instead of showing a broken-image icon, so the editor still works without them.

import { artUrl } from './art.ts';
import { h } from './dom.ts';
import { ICON_OFFSETS, ICON_SIZE } from './spriteOffsets.ts';

const BASE = artUrl('sprites');

/** `form` picks one of a species' other looks; only Unown has any ('b' to 'z', 'exclamation', 'question'; A is the plain icon). */
export const pokemonIconUrl = (dex: number, form = '', shiny = false) =>
  `${BASE}/pokemon/${shiny ? 'shiny/' : ''}${dex}${form ? `-${form}` : ''}.png`;
export const itemIconUrl = (path: string) => `${BASE}/items/${path}.png`;
export type BadgeRegion = 'kanto' | 'johto' | 'hoenn' | 'frlg';
export const badgeIconUrl = (n: number, region: BadgeRegion = 'kanto') => `${BASE}/badges/${region === 'kanto' ? '' : `${region}/`}${n}.png`;
/** The type icon for a type name ("Fire"); Gen 2's ??? type (Curse) has its own. */
export const typeIconUrl = (type: string) => `${BASE}/types/${type === '???' ? 'unknown' : type.toLowerCase()}.png`;

function icon(src: string, w: number, h_: number, cls: string): HTMLImageElement {
  const img = h('img', { class: `sprite ${cls}`, src, alt: '', width: w, height: h_, loading: 'lazy', decoding: 'async' });
  // h() skips `false`, so this can't go in the props. Without it the browser starts its own image drag, which
  // cancels the pointer and would break dragging Pokémon around.
  img.draggable = false;
  img.addEventListener('error', () => { img.hidden = true; });
  return img;
}

/**
 * The icons are drawn with their feet on a common baseline, so the art sits low in its canvas. Shift each one
 * by how far off-centre its visible pixels are (measured by scripts/measure-icons.mjs). Percentages are of the
 * image's own size, so it stays right however large CSS draws the icon.
 */
function centre(img: HTMLImageElement, dex: number): HTMLImageElement {
  const [dx, dy] = ICON_OFFSETS[dex] ?? [0, 0];
  if (dx || dy) img.style.transform = `translate(${(-dx / ICON_SIZE[0] * 100).toFixed(2)}%, ${(-dy / ICON_SIZE[1] * 100).toFixed(2)}%)`;
  return img;
}

/**
 * Pokémon box icon (68x56) by National Dex number, optionally in another form or in its shiny colours (same shape, so
 * the same centring). Dex 0 (glitch species) gets an empty spacer.
 */
export function pokemonIcon(dex: number, cls = '', form = '', shiny = false): HTMLElement {
  if (!dex) return h('span', { class: `sprite mon-icon empty ${cls}`.trim(), 'aria-hidden': 'true' });
  const img = icon(pokemonIconUrl(dex, form, shiny), ICON_SIZE[0], ICON_SIZE[1], `mon-icon ${cls}`.trim());
  // Without a shiny icon, show the plain one rather than nothing.
  if (shiny) img.addEventListener('error', () => setIconSrc(img, pokemonIconUrl(dex, form)), { once: true });
  return centre(img, dex);
}

/** An egg, the same size as a Pokémon box icon. */
export function eggIcon(cls = ''): HTMLElement {
  const img = icon(`${BASE}/pokemon/egg.png`, ICON_SIZE[0], ICON_SIZE[1], `mon-icon egg ${cls}`.trim());
  // Measured like the others (scripts/measure-icons.mjs): the egg's centre sits 0.5px right and 18px low.
  img.style.transform = `translate(${(-0.5 / ICON_SIZE[0] * 100).toFixed(2)}%, ${(-18 / ICON_SIZE[1] * 100).toFixed(2)}%)`;
  return img;
}

/** Every Final Fantasy I-III party picture is the Pixel Remaster's standing battle sprite (19x25 art pixels, one frame for
 * all), whichever version's save is open, so the three games and all their editors look alike. */
function prSprite(game: 'ff1' | 'ff2' | 'ff3', file: string, cls2: string): HTMLImageElement {
  // A fallen member lies down (30x17) and one low on HP kneels (26x23), as in the Pixel Remaster's battles.
  if (cls2.includes('fallen')) return icon(`${BASE}/${game}/pr/ko/${file}.png`, 30, 17, `job-sprite prk ${cls2}`);
  if (cls2.includes('weak')) return icon(`${BASE}/${game}/pr/weak/${file}.png`, 26, 23, `job-sprite prw ${cls2}`);
  return icon(`${BASE}/${game}/pr/jobs/${file}.png`, 19, 25, `job-sprite prj ${cls2}`.trim());
}

/** The pose for a party member's picture: 'fallen' when knocked out, 'weak' (kneeling) at a quarter of their HP or less,
 *  as the Pixel Remaster's battles draw them, else ''. */
export const ffPose = (fallen: boolean, hp: number, maxHp: number): string =>
  fallen ? 'fallen' : hp > 0 && maxHp > 0 && hp * 4 <= maxHp ? 'weak' : '';

/** File names of the twelve Final Fantasy classes' pictures, by class number (Warrior 0 ... Black Wizard 11). */
const FF1_CLASS_FILES = ['warrior', 'thief', 'monk', 'red-mage', 'white-mage', 'black-mage',
  'knight', 'ninja', 'master', 'red-wizard', 'white-wizard', 'black-wizard'];
/** A Final Fantasy class's picture. */
export type Ff1Platform = 'nes' | 'gba' | 'psp' | 'wsc';
export function ff1ClassSprite(cls: number, _platform: Ff1Platform, cls2 = ''): HTMLImageElement {
  return prSprite('ff1', FF1_CLASS_FILES[cls] ?? 'warrior', cls2);
}

/** A Final Fantasy II character's picture, by first name in lower case ("firion"), in a pose from ffPose. Every version of
 * the game uses it. */
export function ff2Portrait(who: string, pose = ''): HTMLImageElement { return prSprite('ff2', who, pose); }
export const ff2NesPortrait = ff2Portrait;
export const ff2WscPortrait = ff2Portrait;
export const ff2PspPortrait = ff2Portrait;

/** Final Fantasy III's jobs, by the Famicom job number (Onion Kid 0 ... Ninja 21), as Pixel Remaster file names. */
const FF3_NES_JOB_FILES = ['', 'warrior', 'monk', 'white-mage', 'black-mage', 'red-mage', 'ranger', 'knight', 'thief',
  'scholar', 'geomancer', 'dragoon', 'viking', 'black-belt', 'dark-knight', 'evoker', 'bard', 'magus', 'devout', 'summoner',
  'sage', 'ninja'];
/** The same, by the Nintendo DS and PSP job number (Freelancer 0, Onion Knight 1, Warrior 2 ... Ninja 22). */
const FF3_DS_JOB_FILES = ['', '', 'warrior', 'monk', 'white-mage', 'black-mage', 'red-mage', 'ranger', 'knight', 'thief',
  'scholar', 'geomancer', 'dragoon', 'viking', 'dark-knight', 'evoker', 'bard', 'black-belt', 'devout', 'magus', 'summoner',
  'sage', 'ninja'];
const onionKnight = (hero: number) => `onion-knight-${hero >= 0 && hero < 4 ? hero : 0}`;
/** A Final Fantasy III (Famicom) job's picture. The Onion Kid is the member's own Onion Knight (0 Luneth ... 3 Ingus). */
export function ff3NesJobSprite(job: number, member: number, cls2 = ''): HTMLImageElement {
  return prSprite('ff3', FF3_NES_JOB_FILES[job] || onionKnight(member), cls2);
}
/** A Final Fantasy III (Nintendo DS or PSP) job's picture. The Freelancer and the Onion Knight are the hero's Onion Knight. */
export function ff3DsJobSprite(job: number, hero: number, cls2 = ''): HTMLImageElement {
  return prSprite('ff3', FF3_DS_JOB_FILES[job] || onionKnight(hero), cls2);
}
/** A Final Fantasy III job's picture by its name ("Dark Knight"), for the Pixel Remaster, whose job numbers differ from
 *  the other versions'. The Onion Knight is the hero's own (0 Luneth ... 3 Ingus). */
export function ff3JobSpriteByName(job: string, hero: number, cls2 = ''): HTMLImageElement {
  const file = job.toLowerCase().replace(/[^a-z]+/g, '-');
  return prSprite('ff3', file === 'onion-knight' ? onionKnight(hero) : file, cls2);
}

/** Status icons (10x10, Pixel Remaster) for a party member's ailments, by the name the editor shows ("KO", "Poison"). The
 * ones without an icon are left out. Each icon is named after its status (alt and hover text, as the type icons are),
 * since Final Fantasy III's party window writes out only KO. */
const STATUS_FILES: Record<string, string> = { ko: 'ko', dead: 'ko', stone: 'stone', poison: 'poison', blind: 'blind', toad: 'toad',
  silence: 'silence', mini: 'mini' };
export function statusBadges(...names: (string | undefined)[]): HTMLImageElement[] {
  return names.flatMap((n) => {
    const img = statusIcon(n);
    if (!n || !img) return [];
    img.alt = n;
    img.title = n;
    return [img];
  });
}
/** The same icon unnamed, for a button or label that already says the status; null when the status has none. */
export function statusIcon(name: string | undefined): HTMLImageElement | null {
  const file = STATUS_FILES[(name ?? '').toLowerCase()];
  return file ? icon(`${BASE}/ff-status/${file}.png`, 10, 10, 'status-badge') : null;
}

/** A Final Fantasy item-type icon (12x12, Pixel Remaster) by file name ("sword", "potion"); see editors/ff/itemIcons.ts. */
export const ffIconUrl = (file: string) => `${BASE}/ff-items/${file}.png`;
export const ffIconImg = (file: string): HTMLImageElement => icon(ffIconUrl(file), 12, 12, 'ff-item-icon');

/** Item icon (32x32) from a "<category>/<name>" path. */
export function itemIcon(path: string, cls = ''): HTMLImageElement {
  return icon(itemIconUrl(path), 32, 32, `item-icon ${cls}`.trim());
}

/** Gym badge (16x16): Kanto 1 = Boulder ... 8 = Earth, Johto 1 = Zephyr ... 8 = Rising, Hoenn 1 = Stone ... 8 = Rain. Drawn with hard pixel edges. */
export function badgeIcon(n: number, cls = '', region: BadgeRegion = 'kanto'): HTMLImageElement {
  return icon(badgeIconUrl(n, region), 16, 16, `badge-icon ${cls}`.trim());
}

/** One of Emerald's seven Battle Frontier symbols (1 Tower to 7 Pyramid), in silver or gold. */
export function frontierSymbolIcon(n: number, metal: 'silver' | 'gold', cls = ''): HTMLImageElement {
  return icon(`${BASE}/frontier/${metal}-${n}.png`, 16, 16, `badge-icon ${cls}`.trim());
}

/** A Gen 3 Pokéblock (8x8) by the colour its save stores, 1 Red ... 14 Gold. */
export function pokeblockIcon(color: number, cls = ''): HTMLImageElement {
  return icon(pokeblockIconUrl(color), 8, 8, `pokeblock-icon ${cls}`.trim());
}
export const pokeblockIconUrl = (color: number) => `${BASE}/pokeblocks/${Math.min(Math.max(color, 1), 14)}.png`;

/** Every secret base metatile in one style's colours (red_cave ... shrub), 16 to a row; see scripts/extract-secret-bases.py. */
export const secretBaseTilesUrl = (kind: string) => `${BASE}/secret-bases/${kind}.png`;
/** A doll or cushion as it stands in a secret base, by decoration id. */
export const decorSpriteUrl = (id: number) => `${BASE}/secret-bases/dolls/${id}.png`;

/** A Gen 3 ribbon (32x32) by the game's ribbon id: 0 Champion, 1-20 the contest ribbons, 21-24 Winning to Effort, 25-31 the gift ribbons. */
export function gen3RibbonIcon(id: number, cls = ''): HTMLImageElement {
  return icon(`${BASE}/ribbons/gen3/${id}.png`, 32, 32, `ribbon-icon ${cls}`.trim());
}

/** The shiny mark the games have used since Sword and Shield (two sparkles), or a ★ if the artwork is missing. */
export function shinyIcon(): HTMLElement {
  const img = icon(`${BASE}/marks/shiny.svg`, 24, 24, 'shiny-icon');
  img.addEventListener('error', () => img.replaceWith('★'));
  return img;
}

/**
 * A type's icon (Sword and Shield's round ones, 128x128, drawn small). The name is the picture's alt text and tooltip,
 * and without the artwork the name shows as text.
 */
export function typeIcon(type: string, cls = ''): HTMLElement {
  const img = icon(typeIconUrl(type), 128, 128, `type-icon ${cls}`.trim());
  img.alt = type;
  img.title = type;
  img.addEventListener('error', () => img.replaceWith(h('span', { class: `type-text ${cls}`.trim() }, type)));
  return img;
}

/**
 * One of Pikachu's talk-to reactions, cut from sprites/pikachu.png in the artwork repository (one file: a row of two 40x40 frames
 * for each reaction, hard pixel edges). The stylesheet picks the row from `--row`. With `animated` it also holds
 * the second frame, which the stylesheet flips on and off (and leaves off for people who ask for less motion).
 * An empty `alt` marks the picture as decoration. Change it later with setPikachuPic.
 */
export function pikachuPic(row: number, alt: string, animated = false): HTMLElement {
  const frame = (cls: string) => h('span', { class: `pika-frame ${cls}`.trim(), 'aria-hidden': 'true' });
  const pic = h('span', { class: `pika-pic${animated ? ' animated' : ''}` },
    frame(''), animated ? frame('pika-frame-2') : null);
  setPikachuPic(pic, row, alt);
  return pic;
}

export function setPikachuPic(pic: HTMLElement, row: number, alt: string): void {
  pic.style.setProperty('--row', String(row));
  if (alt) { pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', alt); pic.removeAttribute('aria-hidden'); }
  else { pic.removeAttribute('role'); pic.removeAttribute('aria-label'); pic.setAttribute('aria-hidden', 'true'); }
}

/** Point an existing icon at another file (and un-hide it if the last one failed). */
export function setIconSrc(img: HTMLImageElement, src: string): void {
  img.hidden = false;
  img.src = src;
}

/** An icon from any path inside the artwork (used for the per-game pictures on the landing page). */
export function pictureIcon(path: string, w: number, h_: number, cls = ''): HTMLImageElement {
  const img = icon(artUrl(path), w, h_, cls);
  const dex = Number(path.match(/\/pokemon\/(\d+)\.png$/)?.[1]);
  return dex ? centre(img, dex) : img;
}
