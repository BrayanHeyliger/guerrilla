// Switch for the "before / after" comparison of the December 2026 polish pass: one shared uniform (1 = new look, 0 =
// the look shipped in 1.0). ?antes=1 boots with the old one; __nx(0|1) flips it live, in the same frozen frame.
export const NX = { value: typeof location !== 'undefined' && new URLSearchParams(location.search).has('antes') ? 0 : 1 };
NX.boot = NX.value;   // what the map geometry was coloured with (that part cannot flip live)
if (typeof window !== 'undefined') window.__nx = (v) => { NX.value = v ? 1 : 0; };
