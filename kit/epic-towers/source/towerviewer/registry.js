// Written by build.mjs: which epic altars exist, each loaded only when picked.
export const ALTARS = [
  { key: "rosewild", n: 1, name: "The Rosewild Tower", short: "Rosewild Tower", land: "Home Isle", mood: "Romantic and cosy", load: { B: () => import('../baked/rosewild.js'), D: () => import('../altars/rosewild.js') } },
  { key: "starspire", n: 2, name: "The Star-Reader's Spire", short: "Star-Reader's Spire", land: "Frostcrown Peaks", mood: "Wondrous", load: { B: () => import('../baked/starspire.js'), D: () => import('../altars/starspire.js') } },
  { key: "moonmere", n: 3, name: "The Moonmere Tower", short: "Moonmere Tower", land: "Mirrormere", mood: "Dreamy and eerie", load: { B: () => import('../baked/moonmere.js'), D: () => import('../altars/moonmere.js') } },
  { key: "sunforge", n: 4, name: "The Sunforge Spire", short: "Sunforge Spire", land: "Red Mesas", mood: "Fierce and grand", load: { B: () => import('../baked/sunforge.js'), D: () => import('../altars/sunforge.js') } },
  { key: "stormbeacon", n: 5, name: "The Stormwall Beacon", short: "Stormwall Beacon", land: "The Stormwall", mood: "Mournful", load: { B: () => import('../baked/stormbeacon.js'), D: () => import('../altars/stormbeacon.js') } },
  { key: "bogmire", n: 6, name: "The Hag's Tower of Bogmire", short: "Hag's Tower of Bogmire", land: "Bogmire Fen", mood: "Creepiest", load: { B: () => import('../baked/bogmire.js'), D: () => import('../altars/bogmire.js') } },
];
