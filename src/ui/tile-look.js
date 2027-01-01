import { SUITS } from '../game/character-style.js';
// What a locker card shows, and what picking it puts on. Anything worn that would hide the card's own item
// (a costume over shorts, a shop helmet over hair) comes off, so no two cards of a section look alike.
const CLOTHES = new Set(['outfit', 'pants', 'top', 'shoe']);
const SUIT_HATS = (i) => !!SUITS[i | 0]?.hood;
const HEAD = new Set(['hair', 'hat', 'brows', 'hood', 'gorro']);

/** the look drawn on the card for option i of section `key` */
export function cardLook(key, i, style) {
  const s = { ...style, [key]: i };
  if (CLOTHES.has(key)) { s.suit = 0; s.helm = 0; }
  if (key === 'outfit') { s.top = 0; s.pants = 0; }
  if (key === 'suit') { s.helm = 0; s.hood = 0; s.gorro = 0; s.mask = 0; }
  if (key === 'helm') s.gorro = 0;
  if (key === 'mask') { s.helm = 0; s.gorro = 0; s.hood = 0; }   // the mask sits on the face: nothing over it
  if (HEAD.has(key)) s.helm = 0;
  if (key === 'hair' || key === 'hat' || key === 'brows') s.hood = 0;
  return s;
}

/** the look after picking it: the same rule, so the piece shows on the surfer too */
export function pickLook(key, i, style) {
  const s = { ...style, [key]: i };
  if (CLOTHES.has(key)) s.suit = 0;
  if (key === 'outfit') { s.top = 0; s.pants = 0; }
  if (key === 'hood' || (key === 'suit' && i) || CLOTHES.has(key)) s.helm = 0;
  if ((key === 'gorro' || key === 'mask') && i) { s.helm = 0; s.hood = 0; }   // the hat or mask shows: off with the helmet
  if (key === 'suit' && SUIT_HATS(i)) { s.gorro = 0; s.mask = 0; }
  if (key === 'helm' && i) s.gorro = 0;
  if (key === 'suit' && i) s.hood = 0;   // the costume comes with its own hat, as on its card
  return s;
}
