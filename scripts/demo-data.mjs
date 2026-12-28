import { localTarget } from "../src/lib/local/config.ts";
import { adminPool } from "./lib/local-admin.mjs";

// Sample data for showing the app: a small invented shop for computer
// accessories. It is synthetic and says so in every movement. It only adds;
// nothing that is already there is changed, and a second run is refused.
// The app itself cannot record the past, so this runs offline as the local
// database administrator: scripts/local-auth.ps1 -Action Demo.
const NOTE = "Örnek veri";
const HISTORY = 44;
const pool = await adminPool();

/** EAN-13 of the range that shops may use for themselves (starts with 2). */
const barcode = (sku) => {
  const digits = `200000${sku.slice(3).padStart(6, "0")}`;
  const sum = [...digits].reduce(
    (total, digit, at) => total + Number(digit) * (at % 2 ? 3 : 1),
    0,
  );
  return `${digits}${(10 - (sum % 10)) % 10}`;
};

// issued: normal issues in the last 30 completed days; stock: today's balance.
const products = [
  {
    sku: "SM-1001",
    name: "Kablosuz Mouse",
    category: "Bilgisayar Aksesuarları",
    supplier: 0,
    shelf: "A-1",
    buy: 18_000,
    sell: 29_990,
    minimum: 8,
    lead: 7,
    safety: 3,
    stock: 20,
    issued: 45,
  },
  {
    sku: "SM-1002",
    name: "Mekanik Klavye",
    category: "Bilgisayar Aksesuarları",
    supplier: 0,
    shelf: "A-2",
    buy: 95_000,
    sell: 149_990,
    minimum: 10,
    lead: 7,
    safety: 3,
    stock: 15,
    issued: 90,
  },
  {
    sku: "SM-1003",
    name: "USB-C Kablo",
    category: "Kablolar",
    supplier: 1,
    shelf: "B-1",
    buy: 4_500,
    sell: 11_990,
    minimum: 30,
    lead: 5,
    safety: 3,
    stock: 185,
    issued: 126,
  },
  {
    sku: "SM-1004",
    name: "USB Bellek 64 GB",
    category: "Depolama",
    supplier: 0,
    shelf: "C-1",
    buy: 14_000,
    sell: 22_990,
    minimum: 15,
    lead: 7,
    safety: 3,
    stock: 60,
    issued: 36,
  },
  {
    sku: "SM-1005",
    name: "Kablosuz Kulaklık",
    category: "Ses ve Görüntü",
    supplier: 0,
    shelf: "C-2",
    buy: 62_000,
    sell: 99_990,
    minimum: 6,
    lead: 7,
    safety: 3,
    stock: 26,
    issued: 24,
  },
  {
    sku: "SM-1006",
    name: "HDMI Kablo",
    category: "Kablolar",
    supplier: 1,
    shelf: "B-2",
    buy: 6_000,
    sell: 14_990,
    minimum: 10,
    lead: 5,
    safety: 3,
    stock: 5,
    issued: 33,
  },
  {
    sku: "SM-1007",
    name: "VGA Kablo",
    category: "Kablolar",
    supplier: 1,
    shelf: "B-3",
    buy: 5_500,
    sell: 9_990,
    minimum: 5,
    lead: 5,
    safety: 3,
    stock: 40,
    issued: 0,
  },
  {
    sku: "SM-1008",
    name: "Webcam HD",
    category: "Ses ve Görüntü",
    supplier: 0,
    shelf: "C-3",
    buy: 48_000,
    sell: 79_990,
    minimum: 5,
    lead: 10,
    safety: 4,
    stock: 9,
    issued: 21,
  },
  {
    sku: "SM-1009",
    name: "Mouse Pad",
    category: "Bilgisayar Aksesuarları",
    supplier: 0,
    shelf: "A-3",
    buy: 3_500,
    sell: 8_990,
    minimum: 20,
    lead: 7,
    safety: 3,
    stock: 75,
    issued: 30,
  },
  {
    // Added three days ago: shows "not enough data" instead of a guess.
    sku: "SM-1010",
    name: "Laptop Standı",
    category: "Bilgisayar Aksesuarları",
    supplier: 0,
    shelf: "A-4",
    buy: 27_000,
    sell: 44_990,
    minimum: 4,
    lead: 7,
    safety: 3,
    stock: 12,
    issued: 0,
    age: 3,
  },
];
const suppliers = [
  ["Örnek Teknoloji Dağıtım", "Satış masası", "0212 555 01 01"],
  ["Örnek Kablo Toptan", "Sipariş hattı", "0212 555 01 02"],
];

/** The same total every time, spread unevenly like real days. */
function spread(total, days, seed) {
  const weights = Array.from(
    { length: days },
    (_, day) => 2 + ((day * 7 + seed * 5) % 5) + (day % 7 === 2 ? 4 : 0),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  let before = 0;
  let done = 0;
  return weights.map((weight) => {
    before += weight;
    const now = Math.round((total * before) / sum);
    const part = now - done;
    done = now;
    return part;
  });
}

/** Movements from the oldest to the newest; the last balance is the stock. */
function history(product, seed) {
  if (product.age)
    return [{ back: product.age, type: "opening", quantity: product.stock }];
  const older = HISTORY - 1 - 30;
  const issues = [
    ...spread(Math.round((product.issued * older) / 30), older, seed + 1),
    ...spread(product.issued, 30, seed),
  ].map((quantity, index) => ({
    back: HISTORY - 1 - index,
    type: "out",
    quantity,
  }));
  const total = issues.reduce((sum, { quantity }) => sum + quantity, 0);
  // One delivery in the middle brings half of what was sold.
  const delivery = Math.floor(total / 2);
  const all = [
    {
      back: HISTORY,
      type: "opening",
      quantity: product.stock + total - delivery,
    },
    ...issues,
    { back: 24, type: "in", quantity: delivery },
  ].filter(({ quantity }) => quantity > 0);
  all.sort((a, b) => b.back - a.back || (a.type === "in" ? -1 : 1));
  let balance = 0;
  for (const { type, quantity } of all) {
    balance += type === "out" ? -quantity : quantity;
    if (balance < 0) throw new Error(`Negative history: ${product.sku}`);
  }
  if (balance !== product.stock) throw new Error(`Balance: ${product.sku}`);
  return all;
}

const client = await pool.connect();
try {
  await client.query("begin");
  const one = async (sql, params) => (await client.query(sql, params)).rows[0];
  const admin = await one(
    "select user_id from public.allowed_users where is_active",
  );
  if (!admin) throw new Error("Önce yönetici hesabını kurun (CreateAdmin).");
  const { count } = await one(
    "select count(*)::integer as count from public.products where sku = any($1)",
    [products.map(({ sku }) => sku)],
  );
  if (count > 0)
    throw new Error("Örnek ürün kodları zaten var; hiçbir şey eklenmedi.");

  const supplierIds = [];
  for (const [name, contact, phone] of suppliers) {
    await client.query(
      `insert into public.suppliers (name, contact, phone, note)
       values ($1, $2, $3, $4) on conflict do nothing`,
      [name, contact, phone, `${NOTE}: gerçek firma değildir.`],
    );
    supplierIds.push(
      (
        await one(
          "select id from public.suppliers where lower(name) = lower($1)",
          [name],
        )
      ).id,
    );
  }
  const ids = new Map();
  for (const [seed, product] of products.entries()) {
    await client.query(
      "insert into public.categories (name) values ($1) on conflict do nothing",
      [product.category],
    );
    const { id } = await one(
      `insert into public.products (category_id, sku, name, minimum_stock,
         lead_time_days, safety_days, supplier_id, barcode, shelf,
         purchase_price, sale_price, current_stock, tracking_started_at,
         created_at)
       select c.id, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
         start, start
       from public.categories c,
         (select date_trunc('day', now() at time zone 'Europe/Istanbul')
            at time zone 'Europe/Istanbul'
            - make_interval(days => $13) + interval '9 hours' as start) s
       where lower(c.name) = lower($1) returning id`,
      [
        product.category,
        product.sku,
        product.name,
        product.minimum,
        product.lead,
        product.safety,
        supplierIds[product.supplier],
        barcode(product.sku),
        product.shelf,
        product.buy,
        product.sell,
        product.stock,
        product.age ?? HISTORY,
      ],
    );
    ids.set(product.sku, id);
    for (const [index, item] of history(product, seed).entries())
      await client.query(
        `insert into public.stock_movements (request_id, product_id,
           created_by, movement_type, quantity, reason, occurred_at, created_at)
         select gen_random_uuid(), $1, $2, $3, $4, $5, at, now()
         from (select date_trunc('day', now() at time zone 'Europe/Istanbul')
           at time zone 'Europe/Istanbul' - make_interval(days => $6)
           + interval '10 hours' + make_interval(mins => $7) as at) t`,
        [
          id,
          admin.user_id,
          item.type,
          item.quantity,
          NOTE,
          item.back,
          (index * 13 + seed * 41) % 480,
        ],
      );
  }

  // One order on its way and one draft, so that both states can be shown.
  for (const [supplier, status, days, lines] of [
    [0, "ordered", 2, [["SM-1008", 20]]],
    [1, "draft", null, [["SM-1006", 25]]],
  ]) {
    const { id } = await one(
      `insert into public.purchase_orders (id, supplier_id, status,
         expected_on, note, created_by, ordered_at)
       values (gen_random_uuid(), $1, $2,
         (now() at time zone 'Europe/Istanbul')::date + $3::integer, $4, $5,
         case when $2 = 'ordered' then now() end) returning id`,
      [supplierIds[supplier], status, days, NOTE, admin.user_id],
    );
    for (const [sku, quantity] of lines)
      await client.query(
        `insert into public.purchase_order_lines
           (order_id, product_id, quantity, unit_price) values ($1, $2, $3, $4)`,
        [
          id,
          ids.get(sku),
          quantity,
          products.find((product) => product.sku === sku).buy,
        ],
      );
  }
  await client.query(
    `update public.business_settings set name = 'Örnek Aksesuar Mağazası'
     where name = 'İşletmem'`,
  );
  const { wrong } = await one(
    `select count(*)::integer as wrong from public.products p
     where p.current_stock <> (
       select coalesce(sum(public.stock_movement_sign(movement_type) * quantity), 0)
       from public.stock_movements where product_id = p.id)`,
  );
  if (wrong > 0) throw new Error("Stok ile hareket toplamı uyuşmuyor.");
  await client.query("commit");
  console.log(
    `Örnek veri eklendi (${localTarget().name}): ${products.length} ürün, ${suppliers.length} tedarikçi, 2 sipariş.`,
  );
} catch (error) {
  await client.query("rollback");
  console.error(
    "Örnek veri eklenmedi:",
    error.code ? `${error.code} ${error.constraint ?? ""}` : error.message,
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
