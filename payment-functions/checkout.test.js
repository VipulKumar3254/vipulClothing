// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const { priceOrder, startPayment, completePayment, isValidSignature } = require("./checkout");

/** Just enough of Firestore, held in memory. */
function fakeDb(seed = {}) {
  const docs = new Map(Object.entries(seed));
  let next = 0;
  const ref = (path) => ({
    path,
    id: path.split("/").pop(),
    get: async () => ({ exists: docs.has(path), data: () => docs.get(path) }),
    set: async (data) => docs.set(path, data),
  });
  const db = {
    docs,
    collection: (name) => ({
      doc: (id) => ref(`${name}/${id || `auto${++next}`}`),
      limit: () => ({ get: async () => ({ empty: ![...docs.keys()].some((k) => k.startsWith(`${name}/`)) }) }),
    }),
    runTransaction: (run) => run({
      get: (r) => r.get(),
      set: (r, data) => docs.set(r.path, data),
      update: (r, data) => docs.set(r.path, { ...docs.get(r.path), ...data }),
      delete: (r) => docs.delete(r.path),
    }),
  };
  return db;
}

const catalog = {
  "products/shirt": { title: "Shirt", price: 499, photo: ["shirt.jpg"] },
  "products/jeans": { title: "Jeans", price: 1000, photo: [{ url: "jeans.jpg" }] },
};
const delivery = { phone: "9800000000", street: "1 Main", city: "Sonipat", state: "Haryana", pincode: "131001" };
const deps = (db, sent = []) => ({
  db,
  serverTimestamp: () => "now",
  createRazorpayOrder: async (body) => { sent.push(body); return { id: "order_abc" }; },
});
const ordersIn = (db) => [...db.docs.keys()].filter((k) => k.startsWith("orders/"));

test("prices come from the product list, not the browser", async () => {
  const priced = await priceOrder(fakeDb(catalog), "u1", [{ productId: "shirt", quantity: 2, price: 1 }]);
  assert.deepStrictEqual([priced.subtotal, priced.shipping, priced.total], [998, 50, 1048]);
  assert.strictEqual(priced.products[0].price, 499);
});

test("shipping is free only above 999", async () => {
  const db = fakeDb({ ...catalog, "products/exact": { title: "x", price: 999 } });
  assert.strictEqual((await priceOrder(db, "u1", [{ productId: "exact", quantity: 1 }])).shipping, 50);
  assert.strictEqual((await priceOrder(db, "u1", [{ productId: "jeans", quantity: 1 }])).shipping, 0);
});

test("the coupon works on a first order only", async () => {
  const first = await priceOrder(fakeDb(catalog), "u1", [{ productId: "shirt", quantity: 1 }], "welcome5");
  assert.deepStrictEqual([first.discount, first.total], [24.95, 524.05]);
  const returning = fakeDb({ ...catalog, "users/u1/orders/old": {} });
  await assert.rejects(priceOrder(returning, "u1", [{ productId: "shirt", quantity: 1 }], "WELCOME5"), /first order/);
});

test("bad items are refused", async () => {
  const db = fakeDb(catalog);
  for (const item of [{ productId: "shirt", quantity: 0 }, { productId: "shirt", quantity: -2 }, { productId: "gone", quantity: 1 }, { productId: "../x", quantity: 1 }]) {
    await assert.rejects(priceOrder(db, "u1", [item]));
  }
});

test("starting a payment saves no order", async () => {
  const db = fakeDb(catalog);
  const sent = [];
  const result = await startPayment(deps(db, sent), "u1", { items: [{ productId: "shirt", quantity: 1 }], expectedTotal: 549, delivery });
  assert.strictEqual(result.amount, 54900);
  assert.strictEqual(sent[0].amount, 54900);
  assert.strictEqual(ordersIn(db).length, 0);
  assert.strictEqual([...db.docs.keys()].filter((k) => k.startsWith("users/")).length, 0);
});

test("a stale total is sent back instead of charged", async () => {
  const sent = [];
  const result = await startPayment(deps(fakeDb(catalog), sent), "u1", { items: [{ productId: "shirt", quantity: 1 }], expectedTotal: 449, delivery });
  assert.deepStrictEqual([result.changed, result.total, sent.length], [true, 549, 0]);
});

test("a paid order is saved once, and the bag is cleared", async () => {
  const db = fakeDb({ ...catalog, "users/u1/cart/c1": {}, "users/u1/cart/other": {} });
  await startPayment(deps(db), "u1", { items: [{ productId: "shirt", quantity: 1 }], cartIds: ["c1"], expectedTotal: 549, delivery });
  const first = await completePayment(deps(db), "order_abc", "pay_1", "u1");
  const again = await completePayment(deps(db), "order_abc", "pay_1"); // the webhook arriving after
  assert.strictEqual(first, again);
  assert.deepStrictEqual(ordersIn(db), [`orders/${first}`]);
  const order = db.docs.get(`orders/${first}`);
  assert.deepStrictEqual([order.paymentStatus, order.totalAmount, order.userId, order.address.city], ["Paid", 549, "u1", "Sonipat"]);
  assert.ok(db.docs.has(`users/u1/orders/${first}`));
  assert.ok(!db.docs.has("users/u1/cart/c1"));
  assert.ok(db.docs.has("users/u1/cart/other"));
});

test("another account cannot complete someone's payment", async () => {
  const db = fakeDb(catalog);
  await startPayment(deps(db), "u1", { items: [{ productId: "shirt", quantity: 1 }], expectedTotal: 549, delivery });
  await assert.rejects(completePayment(deps(db), "order_abc", "pay_1", "intruder"), /another account/);
  assert.strictEqual(ordersIn(db).length, 0);
});

test("only a correct signature is accepted", () => {
  const good = crypto.createHmac("sha256", "secret").update("order_abc|pay_1").digest("hex");
  assert.ok(isValidSignature("order_abc|pay_1", good, "secret"));
  assert.ok(!isValidSignature("order_abc|pay_2", good, "secret"));
  assert.ok(!isValidSignature("order_abc|pay_1", "forged", "secret"));
  assert.ok(!isValidSignature("order_abc|pay_1", undefined, "secret"));
});
