"use client";

import { useState } from "react";

export const COLOR_HEX = { "cocoa brown": "#694839", "sage olive": "#68734d", black: "#242522", olive: "#68734d", "off white": "#eee9dd", white: "#f5f2ea", navy: "#26384d", blue: "#536e8d", brown: "#765846", beige: "#c9b89e", red: "#b3261e", green: "#3f6b3a", grey: "#8e9094", gray: "#8e9094", maroon: "#6e2f3a", mustard: "#c79a3b", cream: "#e8dfc9", khaki: "#b5a47a", charcoal: "#3b3e42" };

export const swatch = (name, custom = {}) => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(name) ? name : custom[name] || COLOR_HEX[String(name).toLowerCase()] || "#c8c8c0");

/** Closest named colour to a picked hex, used to suggest a name. */
const nearestName = (hex) => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  let best = "", bestD = Infinity;
  for (const [name, h] of Object.entries(COLOR_HEX)) {
    const m = parseInt(h.slice(1), 16), d = (r - (m >> 16)) ** 2 + (g - ((m >> 8) & 255)) ** 2 + (b - (m & 255)) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best.replace(/\b\w/g, (c) => c.toUpperCase());
};

/** Colour picker: choose a shade, confirm or edit its name, then add it. */
export default function ColorPicker({ onAdd }) {
  const [hex, setHex] = useState("#68734d");
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const label = touched ? name : nearestName(hex);
  const commit = () => {
    const v = label.trim();
    if (!v) return;
    onAdd(v, hex);
    setName(""); setTouched(false);
  };
  return (
    <span className="pdpe-picker">
      <label className="pdpe-picker-well" style={{ background: hex }} title="Pick a colour">
        <input type="color" value={hex} aria-label="Pick a colour" onChange={(e) => { setHex(e.target.value); setTouched(false); }} />
      </label>
      <input
        className="pdpe-picker-name"
        aria-label="Colour name"
        placeholder="Colour name"
        value={label}
        onChange={(e) => { setName(e.target.value); setTouched(true); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
      />
      <button type="button" className="pdpe-picker-add" onClick={commit}><i className="bi bi-plus-lg" aria-hidden="true" /> Add</button>
    </span>
  );
}
