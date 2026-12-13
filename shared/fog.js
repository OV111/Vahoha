// Fog rules shared by the /fog page and (later) the backend that derives fog
// states from learnerMastery. Defined once so both sides agree on when a
// proven skill starts fading.

export const FOG_STATES = Object.freeze(["lit", "weak", "fading", "fog"]);

// A proven skill with no solo proof for this many days starts fading.
export const FADE_AFTER_DAYS = 45;
