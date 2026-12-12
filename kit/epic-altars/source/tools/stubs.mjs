// Just enough of a browser for the altar builders to run in node (no pictures are decoded here).
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
  : k === 'measureText' ? () => ({ width: 10 }) : typeof k === 'string' && /^(fill|stroke|draw|clear|begin|move|line|arc|close|save|restore|translate|rotate|scale|set|put|quadratic|bezier|rect|ellipse|clip|create)/.test(k) ? () => ({ addColorStop() {} }) : undefined, set: () => true });
globalThis.document = globalThis.document || { createElement: () => ({ width: 1, height: 1, getContext: () => ctx2d, style: {} }) };
globalThis.Image = globalThis.Image || class { set src(v) { this._s = v; } };
