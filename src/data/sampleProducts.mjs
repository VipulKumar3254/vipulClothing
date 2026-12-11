/**
 * Sample catalog: 10 products for each storefront category (50 in total).
 * Every record has isSample: true and an id starting with "sample-", so the
 * whole set can be added or removed from /adminPanel/sampleData in one click.
 *
 * Note: the Jackets page lists the "winterCollection" category, so jackets use it.
 */

export const COLOR_HEX = {
  black: "#222224", white: "#f2efe8", navy: "#27384f", olive: "#68734d", charcoal: "#3b3e42", beige: "#cdbb9a",
  cocoa: "#694839", "sky blue": "#8fb0d0", indigo: "#2f4068", "light wash": "#93add0", "mid wash": "#5f7fa6",
  "dark wash": "#2c405c", grey: "#8e9094", maroon: "#6e2f3a", mustard: "#c79a3b", sage: "#9aa78a",
  "forest green": "#3f5a3c", tan: "#b8946a", khaki: "#b5a47a", stone: "#bfb8a8", rust: "#a4512f", brown: "#5b4636",
  "heather grey": "#a9abae", cream: "#e8dfc9", "denim blue": "#4a6b94",
};

const LETTER_SIZES = ["S", "M", "L", "XL", "XXL"];
const JEAN_SIZES = ["28", "30", "32", "34", "36", "38"];

const SPEC = {
  tshirts: {
    label: "T-Shirts", shape: "tshirt", category: ["tshirts"], sizes: LETTER_SIZES, tags: ["tshirt", "tee", "cotton"],
    stockPhoto: "category-tshirts.jpg",
    desc: [["Fabric", "Soft cotton jersey that stays comfortable through the day."], ["Fit", "Cut to sit easily through the shoulders and body."], ["Care", "Machine wash cold with similar colours and dry in the shade."]],
    items: [
      ["Essential Crew Neck Tee", 349, ["black", "white", "navy"]], ["Heavyweight Boxy Tee", 549, ["stone", "black"]],
      ["Pocket Tee", 399, ["olive", "cream"]], ["Oversized Drop Shoulder Tee", 599, ["charcoal", "sky blue"]],
      ["Ribbed Henley Tee", 649, ["cocoa", "navy"]], ["Striped Breton Tee", 499, ["navy", "white"]],
      ["Slub Cotton Tee", 449, ["rust", "sage"]], ["Everyday V-Neck Tee", 299, ["white", "grey"]],
      ["Washed Vintage Tee", 579, ["mustard", "charcoal"]], ["Textured Polo Tee", 699, ["forest green", "beige"]],
    ],
  },
  shirts: {
    label: "Shirts", shape: "shirt", category: ["shirts"], sizes: LETTER_SIZES, tags: ["shirt", "shirts"],
    stockPhoto: "category-shirts.jpg",
    desc: [["Fabric", "Breathable woven cotton with a clean, crisp hand."], ["Fit", "A regular fit with room to layer."], ["Care", "Wash separately, cool iron on the reverse."]],
    items: [
      ["Linen Camp Collar Shirt", 899, ["cream", "sage"]], ["Oxford Button-Down Shirt", 1099, ["sky blue", "white"]],
      ["Classic Poplin Shirt", 799, ["white", "navy"]], ["Chambray Work Shirt", 999, ["denim blue"]],
      ["Printed Resort Shirt", 849, ["rust", "forest green"]], ["Mandarin Collar Shirt", 949, ["black", "stone"]],
      ["Checked Flannel Shirt", 1199, ["maroon", "navy"]], ["Cuban Collar Shirt", 749, ["mustard", "olive"]],
      ["Mercerized Cotton Shirt", 1049, ["beige", "charcoal"]], ["Tailored Ivory Dress Shirt", 1299, ["cream"]],
    ],
  },
  jeans: {
    label: "Jeans", shape: "jeans", category: ["jeans"], sizes: JEAN_SIZES, tags: ["jeans", "denim"],
    stockPhoto: "category-jeans.jpg",
    desc: [["Fabric", "Mid-weight denim with a little stretch for movement."], ["Fit", "True to size with a five-pocket cut."], ["Care", "Wash inside out in cold water to keep the colour."]],
    items: [
      ["Slim Fit Dark Wash Jeans", 1299, ["dark wash"]], ["Straight Fit Indigo Jeans", 1399, ["indigo"]],
      ["Relaxed Fit Light Wash Jeans", 1199, ["light wash"]], ["Tapered Black Jeans", 1349, ["black"]],
      ["Raw Selvedge Jeans", 1799, ["indigo"]], ["Stone Wash Regular Jeans", 1099, ["mid wash"]],
      ["Cargo Utility Jeans", 1499, ["khaki", "olive"]], ["Distressed Skinny Jeans", 1249, ["mid wash", "black"]],
      ["Carpenter Wide Leg Jeans", 1599, ["denim blue"]], ["Stretch Comfort Jeans", 999, ["dark wash", "grey"]],
    ],
  },
  joggers: {
    label: "Joggers", shape: "jogger", category: ["joggers"], sizes: LETTER_SIZES, tags: ["jogger", "joggers", "lowers"],
    stockPhoto: "category-joggers.jpg",
    desc: [["Fabric", "Soft brushed fabric with a stretch waistband."], ["Fit", "Tapered leg with ribbed cuffs at the ankle."], ["Care", "Machine wash cold, tumble dry low."]],
    items: [
      ["Olive Utility Joggers", 799, ["olive"]], ["Fleece Lounge Joggers", 899, ["charcoal", "navy"]],
      ["Cotton Terry Joggers", 749, ["heather grey", "black"]], ["Tapered Track Joggers", 699, ["navy", "black"]],
      ["Cargo Pocket Joggers", 999, ["khaki", "olive"]], ["Linen Blend Joggers", 1099, ["stone", "sage"]],
      ["Ribbed Cuff Joggers", 649, ["cocoa", "charcoal"]], ["Everyday Jersey Joggers", 549, ["black", "grey"]],
      ["Zip Pocket Sport Joggers", 849, ["forest green", "black"]], ["Heather Grey Joggers", 599, ["heather grey"]],
    ],
  },
  jackets: {
    label: "Jackets", shape: "jacket", category: ["winterCollection"], sizes: LETTER_SIZES, tags: ["jacket", "jackets", "winter", "outerwear"],
    stockPhoto: "category-jackets.jpg",
    desc: [["Fabric", "Structured outer fabric with a smooth inner lining."], ["Fit", "Cut with room for a sweater underneath."], ["Care", "Spot clean or dry clean; do not tumble dry."]],
    items: [
      ["Raw Selvedge Denim Jacket", 2299, ["indigo"]], ["Quilted Bomber Jacket", 2499, ["olive", "black"]],
      ["Waxed Cotton Field Jacket", 2899, ["brown", "forest green"]], ["Suede Finish Trucker Jacket", 2699, ["tan", "cocoa"]],
      ["Lightweight Harrington Jacket", 1799, ["navy", "khaki"]], ["Wool Blend Overcoat", 2999, ["charcoal", "tan"]],
      ["Padded Winter Jacket", 2199, ["black", "maroon"]], ["Corduroy Chore Jacket", 1999, ["rust", "brown"]],
      ["Hooded Windcheater", 1499, ["navy", "mustard"]], ["Fleece Zip Jacket", 1699, ["heather grey", "forest green"]],
    ],
  },
};

// Small deterministic generator so the sample data is the same every time
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const SAMPLE_CATEGORY_NAMES = ["tshirts", "shirts", "jeans", "joggers", "winterCollection"];

function buildAll() {
  const out = [];
  let seq = 0;
  const base = Date.UTC(2026, 10, 1);
  for (const [key, spec] of Object.entries(SPEC)) {
    spec.items.forEach(([title, price, colors], index) => {
      seq += 1;
      const random = rng(seq * 7919);
      const id = `sample-${key}-${String(index + 1).padStart(2, "0")}`;
      const stock = {};
      colors.forEach((c) => { stock[c] = {}; spec.sizes.forEach((s) => { stock[c][s] = 3 + Math.floor(random() * 18); }); });
      out.push({
        id,
        title,
        subTitle: `${spec.label.replace(/s$/, "")} in ${colors.slice(0, 2).join(" and ")}`,
        price,
        category: spec.category,
        sizes: spec.sizes,
        color: colors,
        tags: [...new Set([...spec.tags, ...colors.map((c) => c.replace(/\s+/g, "")), ...slug(title).split("-").filter((w) => w.length > 3)])],
        desc: spec.desc.map(([t, d]) => ({ title: t, desc: d })),
        photo: [
          { url: `/sample-products/${id}.svg`, path: "", alt: title },
          { url: `/stitch-assets/hd/desktop/${spec.stockPhoto}`, path: "", alt: `${spec.label} collection` },
        ],
        stock,
        isDeal: index % 5 === 1,
        isNewArrival: index % 4 === 0,
        isOutOfStock: false,
        isSample: true,
        createdAt: base + seq * 86400000,
        sku: `KFS-S${String(seq).padStart(3, "0")}`,
        _shape: spec.shape,
      });
    });
  }
  return out;
}

export const SAMPLE_PRODUCTS = buildAll();

/** The Firestore document for a sample product (without the id and the drawing hint). */
export function toDocument(product) {
  const { id, _shape, ...doc } = product; // eslint-disable-line no-unused-vars
  return doc;
}

/* ------------------------------------------------------------------ images */

const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amount < 0 ? v * amount : (255 - v) * amount))));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

const SHAPES = {
  tshirt: {
    body: "M215 140 L130 185 L95 290 L160 315 L190 262 L190 690 L410 690 L410 262 L440 315 L505 290 L470 185 L385 140 Q300 215 215 140 Z",
    detail: (d) => `<path d="M215 140 Q300 215 385 140" fill="none" stroke="${d}" stroke-width="7" opacity=".55"/><path d="M227 152 Q300 224 373 152" fill="none" stroke="${d}" stroke-width="2" opacity=".35"/><path d="M110 272 L173 302 M490 272 L427 302 M190 672 L410 672" stroke="${d}" stroke-width="2.5" opacity=".4" fill="none"/>`,
  },
  shirt: {
    body: "M205 150 L120 195 L90 300 L160 322 L190 270 L190 700 L410 700 L410 270 L440 322 L510 300 L480 195 L395 150 L300 200 Z",
    detail: (d) => `<path d="M212 138 L300 232 L262 270 L196 170 Z M388 138 L300 232 L338 270 L404 170 Z" fill="${d}" opacity=".3" stroke="${d}" stroke-width="2.5"/><path d="M300 232 L300 700" stroke="${d}" stroke-width="2.5" opacity=".5"/>${[300, 360, 420, 480, 540, 600, 660].map((y) => `<circle cx="300" cy="${y}" r="5" fill="${d}" opacity=".55"/>`).join("")}<path d="M335 330 h58 v66 l-29 14 l-29 -14 z" fill="none" stroke="${d}" stroke-width="2.5" opacity=".45"/><path d="M110 282 L172 310 M490 282 L428 310" stroke="${d}" stroke-width="2.5" opacity=".4" fill="none"/>`,
  },
  jeans: {
    body: "M190 120 L410 120 L428 712 L318 712 L300 335 L282 712 L172 712 Z",
    detail: (d) => `<path d="M190 120 L410 120 L410 168 L190 168 Z" fill="${d}" opacity=".25" stroke="${d}" stroke-width="2.5"/><path d="M215 108 v70 M300 108 v70 M385 108 v70" stroke="${d}" stroke-width="9" opacity=".35"/><path d="M300 168 L300 335 M300 168 Q342 195 336 262" stroke="${d}" stroke-width="2.5" opacity=".55" fill="none" stroke-dasharray="7 5"/><path d="M196 170 Q214 255 262 268 M404 170 Q386 255 338 268" stroke="${d}" stroke-width="2.5" opacity=".5" fill="none" stroke-dasharray="7 5"/><path d="M176 692 L284 692 M316 692 L424 692" stroke="${d}" stroke-width="2.5" opacity=".45" fill="none" stroke-dasharray="7 5"/>`,
  },
  jogger: {
    body: "M195 130 L405 130 L442 520 L424 652 L330 652 L300 365 L270 652 L176 652 L158 520 Z",
    detail: (d) => `<path d="M195 130 L405 130 L407 175 L193 175 Z" fill="${d}" opacity=".25" stroke="${d}" stroke-width="2.5"/><path d="M288 175 Q282 235 270 262 M312 175 Q318 235 330 262" stroke="${d}" stroke-width="4" opacity=".55" fill="none"/><circle cx="270" cy="266" r="5" fill="${d}" opacity=".6"/><circle cx="330" cy="266" r="5" fill="${d}" opacity=".6"/><path d="M176 652 L270 652 L272 702 L178 702 Z M330 652 L424 652 L422 702 L328 702 Z" fill="${d}" opacity=".45" stroke="${d}" stroke-width="2"/><path d="M300 175 L300 365" stroke="${d}" stroke-width="2.5" opacity=".45" fill="none"/><path d="M200 330 Q215 400 190 470 M400 330 Q385 400 410 470" stroke="${d}" stroke-width="2" opacity=".3" fill="none"/>`,
  },
  jacket: {
    body: "M220 130 L150 160 L70 520 L130 542 L190 330 L190 692 L410 692 L410 330 L470 542 L530 520 L450 160 L380 130 L300 178 Z",
    detail: (d) => `<path d="M220 130 L300 195 L380 130 L365 104 Q300 136 235 104 Z" fill="${d}" opacity=".4" stroke="${d}" stroke-width="2.5"/><path d="M300 195 L300 692" stroke="${d}" stroke-width="3" opacity=".6" stroke-dasharray="3 6"/><path d="M215 520 L268 520 M385 520 L332 520" stroke="${d}" stroke-width="4" opacity=".5"/><path d="M76 492 L136 514 M524 492 L464 514 M190 672 L410 672" stroke="${d}" stroke-width="2.5" opacity=".4" fill="none"/>`,
  },
};

/** A flat-lay drawing of the garment in the product's main colour. No text. */
export function garmentSvg(product) {
  const shape = SHAPES[product._shape];
  const fill = COLOR_HEX[product.color[0]] || "#8e9094";
  const dark = shade(fill, -0.45);
  const light = shade(fill, 0.22);
  const gid = `g${product.id.replace(/[^a-z0-9]/gi, "")}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" role="img" aria-label="${product.title}">
<defs>
<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
</defs>
<rect width="600" height="800" fill="#f1ede4"/>
<ellipse cx="300" cy="738" rx="190" ry="16" fill="#000" opacity=".08"/>
<path d="${shape.body}" fill="${fill}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
<path d="${shape.body}" fill="url(#${gid})"/>
${shape.detail(dark)}
<path d="${shape.body}" fill="none" stroke="${light}" stroke-width="1.5" opacity=".35" transform="translate(2 2)"/>
</svg>
`;
}
