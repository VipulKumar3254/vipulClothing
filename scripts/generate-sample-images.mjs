// Writes one drawing per sample product to public/sample-products/.
// Run with: node scripts/generate-sample-images.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { SAMPLE_PRODUCTS, garmentSvg } from "../src/data/sampleProducts.mjs";

const dir = new URL("../public/sample-products/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const product of SAMPLE_PRODUCTS) writeFileSync(new URL(`${product.id}.svg`, dir), garmentSvg(product));
console.log(`Wrote ${SAMPLE_PRODUCTS.length} images to public/sample-products/`);
