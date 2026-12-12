// Written by build.mjs: which epic altars exist, each loaded only when picked.
export const ALTARS = [
  { key: "bower", n: 1, name: "The Lovers' Bower", short: "Lovers' Bower", land: "Home Isle", mood: "Romantic", load: { B: () => import('../baked/bower.js'), D: () => import('../altars/bower.js') } },
  { key: "mirror", n: 2, name: "The Moonmere Mirror", short: "Moonmere Mirror", land: "Mirrormere", mood: "Dreamy", load: { B: () => import('../baked/mirror.js'), D: () => import('../altars/mirror.js') } },
  { key: "bells", n: 3, name: "The Bell of Vows", short: "Bell of Vows", land: "The Heartwood", mood: "Tender and solemn", load: { B: () => import('../baked/bells.js'), D: () => import('../altars/bells.js') } },
  { key: "hourglass", n: 4, name: "The Hourglass Reliquary", short: "Hourglass Reliquary", land: "Glass Desert", mood: "Mysterious", load: { B: () => import('../baked/hourglass.js'), D: () => import('../altars/hourglass.js') } },
  { key: "sunshrine", n: 5, name: "The Sun Shrine of the Mesas", short: "Sun Shrine of the Mesas", land: "Red Mesas", mood: "Fierce and grand", load: { B: () => import('../baked/sunshrine.js'), D: () => import('../altars/sunshrine.js') } },
  { key: "reaping", n: 6, name: "The Reaping Hearth", short: "Reaping Hearth", land: "Harvest Downs", mood: "Warm, turning uneasy", load: { B: () => import('../baked/reaping.js'), D: () => import('../altars/reaping.js') } },
  { key: "frost", n: 7, name: "The Frostcrown Oracle", short: "Frostcrown Oracle", land: "Frostcrown Peaks", mood: "Lonely and cold", load: { B: () => import('../baked/frost.js'), D: () => import('../altars/frost.js') } },
  { key: "wreck", n: 8, name: "The Wrecklight Shrine", short: "Wrecklight Shrine", land: "The Stormwall", mood: "Mournful", load: { B: () => import('../baked/wreck.js'), D: () => import('../altars/wreck.js') } },
  { key: "rookery", n: 9, name: "The Midnight Rookery", short: "Midnight Rookery", land: "Northwood", mood: "Creepy", load: { B: () => import('../baked/rookery.js'), D: () => import('../altars/rookery.js') } },
  { key: "fen", n: 10, name: "The Drowned Lamp of the Fen", short: "Drowned Lamp of the Fen", land: "Bogmire Fen", mood: "Creepiest", load: { B: () => import('../baked/fen.js'), D: () => import('../altars/fen.js') } },
];
