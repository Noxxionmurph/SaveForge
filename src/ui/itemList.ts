// One bag pocket (or the PC's item storage) as a card, for every generation: a row per item with its picture, a picker,
// a quantity and a Remove button, then an add button. Each editor says which items the pocket can hold.

import type { BagItem } from '../core/bytes.ts';
import { clear, h, lazySelect, numberInput, refocusAfterRemove } from './dom.ts';
import { pickOption } from './picker.ts';
import { ffIconImg, ffIconUrl, itemIcon, itemIconUrl, setIconSrc } from './sprites.ts';

export interface ItemListSpec {
  title: string;
  /** The pocket's items, edited in place. */
  items: BagItem[];
  /** How many different items fit, and how many of one item. */
  slots: number;
  maxCount: number;
  /** The items the picker offers. One the file holds that isn't among them is added for its row. */
  options: { value: number; label: string }[];
  nameOf(id: number): string;
  /** The item's picture; leave it out for a game without item pictures. */
  spritePath?(id: number): string;
  /** Final Fantasy: the Pixel Remaster item-type icon's file name (sprites/ff-items), drawn small, instead of a picture. */
  ffIcon?(id: number): string;
  /** Unused now that the player picks the item; callers still pass it. */
  fresh?(): number;
  /** Items the pocket can only hold once: the add picker leaves out the ones already there. */
  unique?: boolean;
  markDirty(): void;
}

export function itemList(spec: ItemListSpec): HTMLElement {
  const { title, items, slots, options } = spec;
  const wrap = h('section', { class: 'card' });
  const draw = () => {
    clear(wrap);
    wrap.append(
      h('h3', {}, title, h('span', { class: 'muted count' }, `${items.length}/${slots}`)),
      ...items.map((it, i) => {
        const sprite = spec.spritePath;
        const ff = spec.ffIcon;
        const icon = sprite ? itemIcon(sprite(it.id)) : ff ? ffIconImg(ff(it.id)) : null;
        return h('div', { class: ff ? 'item-row ff-icon' : icon ? 'item-row' : 'item-row no-icon' },
          icon,
          lazySelect(options.some((c) => c.value === it.id) ? options : [{ value: it.id, label: spec.nameOf(it.id) }, ...options],
            it.id, (v) => {
              it.id = Number(v);
              if (icon && sprite) setIconSrc(icon, itemIconUrl(sprite(it.id)));
              if (icon && ff) setIconSrc(icon, ffIconUrl(ff(it.id)));
              spec.markDirty();
            },
            { 'aria-label': `${title}, item ${i + 1}` }),
          numberInput(it.count, 1, Math.max(spec.maxCount, it.count), (v) => { it.count = v; spec.markDirty(); }, { 'aria-label': `Quantity of item ${i + 1}` }),
          h('button', {
            class: 'icon', 'aria-label': `Remove item ${i + 1}`,
            onclick: () => { items.splice(i, 1); spec.markDirty(); draw(); refocusAfterRemove(wrap, (n) => `Remove item ${n + 1}`, i); },
          }, '✕'),
        );
      }),
      h('button', {
        disabled: items.length >= slots,
        onclick: async () => {
          // The player picks the item first; a row only appears once they have.
          const has = (id: number) => items.some((it) => it.id === id);
          const id = await pickOption(`Add to ${title}`, spec.unique ? options.filter((o) => !has(o.value)) : options);
          if (id === null || items.length >= slots) return;
          items.push({ id, count: 1 });
          spec.markDirty(); draw();
          wrap.querySelectorAll<HTMLElement>('.item-row')[items.length - 1]?.scrollIntoView({ block: 'nearest' });
        },
      }, items.length >= slots ? `Full (${slots} of ${slots})` : '+ Add item'),
    );
  };
  draw();
  return wrap;
}
