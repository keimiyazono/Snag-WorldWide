import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDataDir } from "./storage-dir";
import type {
  AdminPaymentSummary,
  CollectionTag,
  FulfillmentStatus,
  GoogleFormPrefillEntries,
  OrderItemRecord,
  OrderRecord,
  PaymentMethodCode,
  PaymentMethodConfig,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductColor,
  ProductImages,
  ProductReview,
  ProductReviewStats,
  StoreSettings,
} from "./types";

interface SQLiteStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

interface SQLiteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SQLiteStatement;
}

let dbInstance: SQLiteDatabase | null = null;

function getDb(): SQLiteDatabase {
  if (dbInstance) return dbInstance;
  const sqliteMod = process.getBuiltinModule("node:sqlite") as
    | { DatabaseSync: new (path: string) => SQLiteDatabase }
    | undefined;
  if (!sqliteMod?.DatabaseSync) {
    throw new Error("Node built-in node:sqlite module is unavailable.");
  }
  const { DatabaseSync } = sqliteMod;
  const dataDir = getDataDir();
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, "snag.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrateAndSeed(db);
  dbInstance = db;
  return db;
}

function migrateAndSeed(db: SQLiteDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      collections TEXT NOT NULL,
      price_php INTEGER NOT NULL,
      description TEXT NOT NULL,
      details TEXT NOT NULL,
      sizes TEXT NOT NULL,
      colors TEXT NOT NULL,
      images TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      is_placeholder INTEGER NOT NULL DEFAULT 1,
      featured_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_methods (
      code TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      requires_qr INTEGER NOT NULL DEFAULT 1,
      account_name TEXT NOT NULL DEFAULT '',
      account_number TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      qr_image_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_ref TEXT UNIQUE NOT NULL,
      idempotency_key TEXT UNIQUE,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_province TEXT NOT NULL,
      shipping_postal TEXT NOT NULL,
      delivery_notes TEXT NOT NULL DEFAULT '',
      subtotal_php INTEGER NOT NULL,
      shipping_fee_php INTEGER NOT NULL,
      total_php INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      receipt_source TEXT,
      receipt_transaction_ref TEXT,
      receipt_payment_date TEXT,
      receipt_amount_paid INTEGER,
      receipt_url TEXT,
      receipt_submitted_at TEXT,
      admin_notes TEXT NOT NULL DEFAULT '',
      verified_at TEXT,
      fulfillment_status TEXT NOT NULL DEFAULT 'Order Placed',
      courier_name TEXT NOT NULL DEFAULT '',
      tracking_number TEXT NOT NULL DEFAULT '',
      tracking_url TEXT NOT NULL DEFAULT '',
      shipped_at TEXT,
      delivered_at TEXT,
      shipping_update_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      selected_size TEXT NOT NULL,
      selected_color TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price_php INTEGER NOT NULL,
      line_total_php INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      order_ref TEXT NOT NULL,
      reviewer_name TEXT NOT NULL,
      rating INTEGER,
      comment TEXT NOT NULL DEFAULT '',
      image_urls TEXT NOT NULL DEFAULT '[]',
      video_url TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(order_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe schema migration for existing databases
  const orderCols = db
    .prepare("PRAGMA table_info(orders)")
    .all()
    .map((c) => String(c.name));
  const addOrderColumn = (name: string, def: string) => {
    if (!orderCols.includes(name)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${def};`);
    }
  };
  addOrderColumn(
    "fulfillment_status",
    "TEXT NOT NULL DEFAULT 'Order Placed'"
  );
  addOrderColumn("courier_name", "TEXT NOT NULL DEFAULT ''");
  addOrderColumn("tracking_number", "TEXT NOT NULL DEFAULT ''");
  addOrderColumn("tracking_url", "TEXT NOT NULL DEFAULT ''");
  addOrderColumn("shipped_at", "TEXT");
  addOrderColumn("delivered_at", "TEXT");
  addOrderColumn("shipping_update_note", "TEXT NOT NULL DEFAULT ''");

  const reviewCols = db
    .prepare("PRAGMA table_info(product_reviews)")
    .all()
    .map((c) => String(c.name));
  if (!reviewCols.includes("image_urls")) {
    db.exec(
      "ALTER TABLE product_reviews ADD COLUMN image_urls TEXT NOT NULL DEFAULT '[]';"
    );
  }
  if (!reviewCols.includes("video_url")) {
    db.exec("ALTER TABLE product_reviews ADD COLUMN video_url TEXT;");
  }

  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM products").get();
  if ((countRow?.cnt as number) === 0) {
    seedInitialData(db);
  }
}

function seedInitialData(db: SQLiteDatabase): void {
  const now = new Date().toISOString();

  // Starter replaceable studio slots: structured so the store owner can replace titles, specs, and upload actual inventory photos in /admin.
  const starterProducts: Omit<Product, "createdAt">[] = [
    {
      id: "prod-tee-01",
      slug: "graphic-tee-slot-01",
      name: "Heavyweight Boxy Tee — Slot 01",
      subtitle: "300GSM Studio Placeholder • Replace via Admin",
      category: "t-shirts",
      collections: ["new-arrivals", "best-sellers", "limited-drops"],
      pricePhp: 1890,
      description:
        "Replaceable starter product slot for your flagship heavyweight graphic T-shirt. Structured for front-and-back photography, gold-accented print close-ups, and full S–XXL sizing.",
      details: [
        "300gsm 100% combed ring-spun cotton (editable in Admin)",
        "Drop-shoulder boxy streetwear cut",
        "High-density ribbed crew collar",
        "Upload your actual front, back, detail, and model photography in Admin",
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Obsidian Black", hex: "#0C0C0C" },
        { name: "Washed Charcoal", hex: "#232323" },
      ],
      images: {
        front: "/placeholders/tee-front.svg",
        back: "/placeholders/tee-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-01.svg",
      },
      stock: 20,
      isPlaceholder: true,
      featuredOrder: 1,
    },
    {
      id: "prod-tee-02",
      slug: "oversized-tee-slot-02",
      name: "Oversized Graphic Tee — Slot 02",
      subtitle: "Limited Capsule Slot • Replace via Admin",
      category: "t-shirts",
      collections: ["new-arrivals", "limited-drops"],
      pricePhp: 2150,
      description:
        "Replaceable studio placeholder for a limited drop oversized graphic tee. Designed to showcase bold front artwork with minimalist script or woven branding on the back.",
      details: [
        "Heavyweight oversized drape silhouette",
        "Double-needle sleeve and bottom hem",
        "Replace product copy & upload real studio photography in Admin",
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: [{ name: "Deep Black", hex: "#080808" }],
      images: {
        front: "/placeholders/tee-front.svg",
        back: "/placeholders/tee-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-01.svg",
      },
      stock: 12,
      isPlaceholder: true,
      featuredOrder: 2,
    },
    {
      id: "prod-cap-01",
      slug: "structured-cap-slot-01",
      name: "Structured 6-Panel Cap — Slot 01",
      subtitle: "Embroidered Headwear Slot • Replace via Admin",
      category: "caps",
      collections: ["new-arrivals", "best-sellers"],
      pricePhp: 1290,
      description:
        "Replaceable studio placeholder for a structured 6-panel streetwear cap. Structured for front crown, side/back strap, and embroidery macro photography.",
      details: [
        "Heavy brushed cotton twill crown",
        "Antique brass clasp adjustable strap",
        "One Size (Adjustable 55–61cm)",
        "Upload actual front, back, and detail photos in Admin",
      ],
      sizes: ["One Size (Adjustable)"],
      colors: [{ name: "Jet Black / Antique Gold", hex: "#111111" }],
      images: {
        front: "/placeholders/cap-front.svg",
        back: "/placeholders/cap-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-02.svg",
      },
      stock: 18,
      isPlaceholder: true,
      featuredOrder: 3,
    },
    {
      id: "prod-tee-03",
      slug: "atelier-tee-slot-03",
      name: "Signature Script Tee — Slot 03",
      subtitle: "Core Collection Slot • Replace via Admin",
      category: "t-shirts",
      collections: ["best-sellers"],
      pricePhp: 1790,
      description:
        "Replaceable studio placeholder for a core streetwear tee featuring subtle chest detailing and signature back script placement.",
      details: [
        "Pre-shrunk heavyweight cotton jersey",
        "Relaxed boxy streetwear proportions",
        "Editable SKU details & photo uploader available in Admin",
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Obsidian Black", hex: "#0A0A0A" },
        { name: "Off-White", hex: "#F5F3EE" },
      ],
      images: {
        front: "/placeholders/tee-front.svg",
        back: "/placeholders/tee-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-01.svg",
      },
      stock: 25,
      isPlaceholder: true,
      featuredOrder: 4,
    },
    {
      id: "prod-cap-02",
      slug: "limited-cap-slot-02",
      name: "Limited Drop Cap — Slot 02",
      subtitle: "Capsule Headwear Slot • Replace via Admin",
      category: "caps",
      collections: ["limited-drops", "new-arrivals"],
      pricePhp: 1450,
      description:
        "Replaceable studio placeholder for a limited-edition streetwear cap drop. Supports adjustable or fitted sizing options configurable in Admin.",
      details: [
        "Structured front buckram panels",
        "Tonal under-visor finish",
        "Replace with real inventory photography in Admin",
      ],
      sizes: ["One Size (Adjustable)"],
      colors: [{ name: "Matte Black", hex: "#0C0C0C" }],
      images: {
        front: "/placeholders/cap-front.svg",
        back: "/placeholders/cap-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-02.svg",
      },
      stock: 6,
      isPlaceholder: true,
      featuredOrder: 5,
    },
    {
      id: "prod-tee-04",
      slug: "archive-tee-slot-04",
      name: "Archive Drop Tee — Slot 04",
      subtitle: "Limited Edition Slot • Replace via Admin",
      category: "t-shirts",
      collections: ["limited-drops", "best-sellers"],
      pricePhp: 2290,
      description:
        "Replaceable studio placeholder for an archive graphic release. Update pricing, stock count, and front/back studio photos directly from the Admin catalog manager.",
      details: [
        "Heavyweight boxy fit",
        "Reinforced taped neck & shoulders",
        "Editable in Admin Catalog Manager",
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: [{ name: "Obsidian Black", hex: "#080808" }],
      images: {
        front: "/placeholders/tee-front.svg",
        back: "/placeholders/tee-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model: "/placeholders/campaign-look-01.svg",
      },
      stock: 9,
      isPlaceholder: true,
      featuredOrder: 6,
    },
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (
      id, slug, name, subtitle, category, collections, price_php,
      description, details, sizes, colors, images, stock, is_placeholder, featured_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of starterProducts) {
    insertProd.run(
      p.id,
      p.slug,
      p.name,
      p.subtitle,
      p.category,
      JSON.stringify(p.collections),
      p.pricePhp,
      p.description,
      JSON.stringify(p.details),
      JSON.stringify(p.sizes),
      JSON.stringify(p.colors),
      JSON.stringify(p.images),
      p.stock,
      p.isPlaceholder ? 1 : 0,
      p.featuredOrder,
      now
    );
  }

  const methods: Omit<PaymentMethodConfig, "updatedAt">[] = [
    {
      code: "gcash",
      label: "GCash",
      enabled: true,
      requiresQr: true,
      accountName: "SNAG WORLDWIDE PH (Configure in Admin)",
      accountNumber: "",
      instructions:
        "Open your GCash app, tap QR / Scan QR, scan the uploaded store QR code, and pay the exact order total. Keep your reference number and screenshot for receipt submission.",
      qrImageUrl: "",
    },
    {
      code: "maya",
      label: "Maya",
      enabled: true,
      requiresQr: true,
      accountName: "SNAG WORLDWIDE PH (Configure in Admin)",
      accountNumber: "",
      instructions:
        "Open your Maya app, select Scan to Pay, scan the uploaded store QR code, and transfer the exact order total. Save your receipt screenshot for verification.",
      qrImageUrl: "",
    },
    {
      code: "bank_transfer",
      label: "Bank Transfer",
      enabled: true,
      requiresQr: true,
      accountName: "SNAG WORLDWIDE PH (Configure in Admin)",
      accountNumber: "",
      instructions:
        "Scan the InstaPay / PESONet QR code using your banking app (BDO, BPI, UnionBank, Metrobank, etc.) and send the exact order total. Submit your transfer receipt below.",
      qrImageUrl: "",
    },
    {
      code: "cod",
      label: "Cash on Delivery",
      enabled: false,
      requiresQr: false,
      accountName: "Cash on Delivery (Metro Manila & Select Areas)",
      accountNumber: "",
      instructions:
        "Pay in cash upon courier arrival. Orders are confirmed via SMS/call before dispatch.",
      qrImageUrl: "",
    },
  ];

  const insertPm = db.prepare(`
    INSERT INTO payment_methods (
      code, label, enabled, requires_qr, account_name, account_number, instructions, qr_image_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of methods) {
    insertPm.run(
      m.code,
      m.label,
      m.enabled ? 1 : 0,
      m.requiresQr ? 1 : 0,
      m.accountName,
      m.accountNumber,
      m.instructions,
      m.qrImageUrl,
      now
    );
  }

  const webhookSecret = crypto.randomBytes(24).toString("hex");
  const defaultSettings: Record<string, string> = {
    shipping_fee_php: "180",
    free_shipping_threshold_php: "5000",
    google_form_url: "",
    google_sheet_url: "",
    google_form_prefill_entries: JSON.stringify({
      orderRef: "",
      fullName: "",
      email: "",
      paymentMethod: "",
      amountPaid: "",
    } satisfies GoogleFormPrefillEntries),
    google_form_requires_signin: "true",
    webhook_secret: webhookSecret,
    hero_image_url: "/placeholders/hero-campaign.svg",
    campaign_image_1_url: "/placeholders/campaign-look-01.svg",
    campaign_image_2_url: "/placeholders/campaign-look-02.svg",
    about_image_url: "/placeholders/about-atelier.svg",
  };

  const insertSetting = db.prepare(
    "INSERT INTO store_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    subtitle: String(row.subtitle ?? ""),
    category: String(row.category) as ProductCategory,
    collections: JSON.parse(String(row.collections)) as CollectionTag[],
    pricePhp: Number(row.price_php),
    description: String(row.description),
    details: JSON.parse(String(row.details)) as string[],
    sizes: JSON.parse(String(row.sizes)) as string[],
    colors: JSON.parse(String(row.colors)) as ProductColor[],
    images: JSON.parse(String(row.images)) as ProductImages,
    stock: Number(row.stock),
    isPlaceholder: Boolean(row.is_placeholder),
    featuredOrder: Number(row.featured_order ?? 0),
    createdAt: String(row.created_at),
  };
}

export function listProducts(): Product[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products ORDER BY featured_order ASC, created_at DESC")
    .all();
  return rows.map(mapProductRow);
}

export function getProductBySlug(slug: string): Product | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM products WHERE slug = ?").get(slug);
  return row ? mapProductRow(row) : null;
}

export function getProductById(id: string): Product | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  return row ? mapProductRow(row) : null;
}

export function upsertProduct(
  input: Omit<Product, "createdAt"> & { createdAt?: string }
): Product {
  const db = getDb();
  const existing = getProductById(input.id);
  const createdAt = existing?.createdAt || input.createdAt || new Date().toISOString();

  if (existing) {
    db.prepare(`
      UPDATE products SET
        slug = ?, name = ?, subtitle = ?, category = ?, collections = ?,
        price_php = ?, description = ?, details = ?, sizes = ?, colors = ?,
        images = ?, stock = ?, is_placeholder = ?, featured_order = ?
      WHERE id = ?
    `).run(
      input.slug,
      input.name,
      input.subtitle,
      input.category,
      JSON.stringify(input.collections),
      Math.round(input.pricePhp),
      input.description,
      JSON.stringify(input.details),
      JSON.stringify(input.sizes),
      JSON.stringify(input.colors),
      JSON.stringify(input.images),
      Math.max(0, Math.round(input.stock)),
      input.isPlaceholder ? 1 : 0,
      input.featuredOrder,
      input.id
    );
  } else {
    db.prepare(`
      INSERT INTO products (
        id, slug, name, subtitle, category, collections, price_php,
        description, details, sizes, colors, images, stock, is_placeholder, featured_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.id,
      input.slug,
      input.name,
      input.subtitle,
      input.category,
      JSON.stringify(input.collections),
      Math.round(input.pricePhp),
      input.description,
      JSON.stringify(input.details),
      JSON.stringify(input.sizes),
      JSON.stringify(input.colors),
      JSON.stringify(input.images),
      Math.max(0, Math.round(input.stock)),
      input.isPlaceholder ? 1 : 0,
      input.featuredOrder,
      createdAt
    );
  }

  return getProductById(input.id)!;
}

export function deleteProduct(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM products WHERE id = ?").run(id);
  return res.changes > 0;
}

function mapPaymentMethodRow(row: Record<string, unknown>): PaymentMethodConfig {
  return {
    code: String(row.code) as PaymentMethodCode,
    label: String(row.label),
    enabled: Boolean(row.enabled),
    requiresQr: Boolean(row.requires_qr),
    accountName: String(row.account_name ?? ""),
    accountNumber: String(row.account_number ?? ""),
    instructions: String(row.instructions ?? ""),
    qrImageUrl: String(row.qr_image_url ?? ""),
    updatedAt: String(row.updated_at),
  };
}

export function listPaymentMethods(onlyEnabled = false): PaymentMethodConfig[] {
  const db = getDb();
  const rows = onlyEnabled
    ? db.prepare("SELECT * FROM payment_methods WHERE enabled = 1").all()
    : db.prepare("SELECT * FROM payment_methods").all();
  return rows.map(mapPaymentMethodRow);
}

export function getPaymentMethod(
  code: PaymentMethodCode
): PaymentMethodConfig | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM payment_methods WHERE code = ?")
    .get(code);
  return row ? mapPaymentMethodRow(row) : null;
}

export function updatePaymentMethod(
  code: PaymentMethodCode,
  patch: Partial<
    Pick<
      PaymentMethodConfig,
      "enabled" | "accountName" | "accountNumber" | "instructions" | "qrImageUrl" | "label"
    >
  >
): PaymentMethodConfig | null {
  const db = getDb();
  const current = getPaymentMethod(code);
  if (!current) return null;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE payment_methods SET
      label = ?, enabled = ?, account_name = ?, account_number = ?, instructions = ?, qr_image_url = ?, updated_at = ?
    WHERE code = ?
  `).run(
    patch.label ?? current.label,
    (patch.enabled ?? current.enabled) ? 1 : 0,
    patch.accountName ?? current.accountName,
    patch.accountNumber ?? current.accountNumber,
    patch.instructions ?? current.instructions,
    patch.qrImageUrl ?? current.qrImageUrl,
    now,
    code
  );

  return getPaymentMethod(code);
}

export function getStoreSettings(): StoreSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM store_settings").all();
  const map = new Map<string, string>();
  for (const r of rows) {
    map.set(String(r.key), String(r.value));
  }

  let prefill: GoogleFormPrefillEntries = {
    orderRef: "",
    fullName: "",
    email: "",
    paymentMethod: "",
    amountPaid: "",
  };
  try {
    const parsed = JSON.parse(map.get("google_form_prefill_entries") || "{}");
    prefill = { ...prefill, ...parsed };
  } catch {
    // keep defaults
  }

  return {
    shippingFeePhp: Number(map.get("shipping_fee_php") ?? 180),
    freeShippingThresholdPhp: Number(
      map.get("free_shipping_threshold_php") ?? 5000
    ),
    googleFormUrl: map.get("google_form_url") ?? "",
    googleSheetUrl: map.get("google_sheet_url") ?? "",
    googleFormPrefillEntries: prefill,
    googleFormRequiresSignin:
      (map.get("google_form_requires_signin") ?? "true") === "true",
    webhookSecret: map.get("webhook_secret") ?? "",
    heroImageUrl:
      map.get("hero_image_url") || "/placeholders/hero-campaign.svg",
    campaignImage1Url:
      map.get("campaign_image_1_url") || "/placeholders/campaign-look-01.svg",
    campaignImage2Url:
      map.get("campaign_image_2_url") || "/placeholders/campaign-look-02.svg",
    aboutImageUrl:
      map.get("about_image_url") || "/placeholders/about-atelier.svg",
  };
}

export function updateStoreSettings(
  patch: Partial<StoreSettings>
): StoreSettings {
  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO store_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  if (patch.shippingFeePhp !== undefined) {
    upsert.run("shipping_fee_php", String(Math.max(0, Math.round(patch.shippingFeePhp))));
  }
  if (patch.freeShippingThresholdPhp !== undefined) {
    upsert.run(
      "free_shipping_threshold_php",
      String(Math.max(0, Math.round(patch.freeShippingThresholdPhp)))
    );
  }
  if (patch.googleFormUrl !== undefined) {
    upsert.run("google_form_url", patch.googleFormUrl.trim());
  }
  if (patch.googleSheetUrl !== undefined) {
    upsert.run("google_sheet_url", patch.googleSheetUrl.trim());
  }
  if (patch.googleFormPrefillEntries !== undefined) {
    upsert.run(
      "google_form_prefill_entries",
      JSON.stringify(patch.googleFormPrefillEntries)
    );
  }
  if (patch.googleFormRequiresSignin !== undefined) {
    upsert.run(
      "google_form_requires_signin",
      patch.googleFormRequiresSignin ? "true" : "false"
    );
  }
  if (patch.heroImageUrl !== undefined) {
    upsert.run("hero_image_url", patch.heroImageUrl);
  }
  if (patch.campaignImage1Url !== undefined) {
    upsert.run("campaign_image_1_url", patch.campaignImage1Url);
  }
  if (patch.campaignImage2Url !== undefined) {
    upsert.run("campaign_image_2_url", patch.campaignImage2Url);
  }
  if (patch.aboutImageUrl !== undefined) {
    upsert.run("about_image_url", patch.aboutImageUrl);
  }

  return getStoreSettings();
}

function generateOrderRef(db: SQLiteDatabase): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  for (let i = 0; i < 8; i++) {
    const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
    const ref = `SNAG-${datePart}-${rand}`;
    const exists = db
      .prepare("SELECT id FROM orders WHERE order_ref = ?")
      .get(ref);
    if (!exists) return ref;
  }
  return `SNAG-${datePart}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

function mapOrderRow(
  db: SQLiteDatabase,
  row: Record<string, unknown>
): OrderRecord {
  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(String(row.id))
    .map(
      (item): OrderItemRecord => ({
        id: String(item.id),
        orderId: String(item.order_id),
        productId: String(item.product_id),
        productSlug: String(item.product_slug),
        productName: String(item.product_name),
        productImage: String(item.product_image),
        selectedSize: String(item.selected_size),
        selectedColor: String(item.selected_color),
        quantity: Number(item.quantity),
        unitPricePhp: Number(item.unit_price_php),
        lineTotalPhp: Number(item.line_total_php),
      })
    );

  return {
    id: String(row.id),
    orderRef: String(row.order_ref),
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    shippingAddress: String(row.shipping_address),
    shippingCity: String(row.shipping_city),
    shippingProvince: String(row.shipping_province),
    shippingPostal: String(row.shipping_postal),
    deliveryNotes: String(row.delivery_notes ?? ""),
    subtotalPhp: Number(row.subtotal_php),
    shippingFeePhp: Number(row.shipping_fee_php),
    totalPhp: Number(row.total_php),
    paymentMethod: String(row.payment_method) as PaymentMethodCode,
    paymentStatus: String(row.payment_status) as PaymentStatus,
    receiptSource: (row.receipt_source as OrderRecord["receiptSource"]) ?? null,
    receiptTransactionRef: row.receipt_transaction_ref
      ? String(row.receipt_transaction_ref)
      : null,
    receiptPaymentDate: row.receipt_payment_date
      ? String(row.receipt_payment_date)
      : null,
    receiptAmountPaid:
      row.receipt_amount_paid !== null && row.receipt_amount_paid !== undefined
        ? Number(row.receipt_amount_paid)
        : null,
    receiptUrl: row.receipt_url ? String(row.receipt_url) : null,
    receiptSubmittedAt: row.receipt_submitted_at
      ? String(row.receipt_submitted_at)
      : null,
    adminNotes: String(row.admin_notes ?? ""),
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
    fulfillmentStatus: (String(
      row.fulfillment_status || "Order Placed"
    ) as FulfillmentStatus),
    courierName: String(row.courier_name ?? ""),
    trackingNumber: String(row.tracking_number ?? ""),
    trackingUrl: String(row.tracking_url ?? ""),
    shippedAt: row.shipped_at ? String(row.shipped_at) : null,
    deliveredAt: row.delivered_at ? String(row.delivered_at) : null,
    shippingUpdateNote: String(row.shipping_update_note ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items,
  };
}

export interface CreateOrderInput {
  idempotencyKey?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingProvince: string;
  shippingPostal: string;
  deliveryNotes?: string;
  paymentMethod: PaymentMethodCode;
  items: {
    productId: string;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
  }[];
}

export function createOrder(input: CreateOrderInput): OrderRecord {
  const db = getDb();

  if (input.idempotencyKey) {
    const existing = db
      .prepare("SELECT * FROM orders WHERE idempotency_key = ?")
      .get(input.idempotencyKey);
    if (existing) {
      return mapOrderRow(db, existing);
    }
  }

  const method = getPaymentMethod(input.paymentMethod);
  if (!method || !method.enabled) {
    throw new Error("Selected payment method is currently unavailable.");
  }

  if (!input.items.length) {
    throw new Error("Your cart is empty.");
  }

  const settings = getStoreSettings();
  const resolvedItems: Omit<OrderItemRecord, "id" | "orderId">[] = [];
  let subtotalPhp = 0;

  db.exec("BEGIN IMMEDIATE;");
  try {
    for (const item of input.items) {
      const prod = getProductById(item.productId);
      if (!prod) {
        throw new Error(`Product not found (${item.productId}).`);
      }
      const qty = Math.floor(item.quantity);
      if (qty < 1 || qty > 50) {
        throw new Error(`Invalid quantity for ${prod.name}.`);
      }
      if (prod.stock < qty) {
        throw new Error(
          `Insufficient stock for ${prod.name}. Only ${prod.stock} left.`
        );
      }

      const lineTotal = prod.pricePhp * qty;
      subtotalPhp += lineTotal;
      resolvedItems.push({
        productId: prod.id,
        productSlug: prod.slug,
        productName: prod.name,
        productImage: prod.images.front,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        quantity: qty,
        unitPricePhp: prod.pricePhp,
        lineTotalPhp: lineTotal,
      });

      db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?").run(
        qty,
        prod.id
      );
    }

    const shippingFeePhp =
      subtotalPhp >= settings.freeShippingThresholdPhp
        ? 0
        : settings.shippingFeePhp;
    const totalPhp = subtotalPhp + shippingFeePhp;
    const now = new Date().toISOString();
    const orderId = crypto.randomUUID();
    const orderRef = generateOrderRef(db);

    // QR payment orders start in "Awaiting Payment" (and move to "Awaiting Receipt" once QR viewed or ready for receipt).
    const initialStatus: PaymentStatus =
      method.requiresQr ? "Awaiting Payment" : "Awaiting Payment";

    db.prepare(`
      INSERT INTO orders (
        id, order_ref, idempotency_key, customer_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_province, shipping_postal, delivery_notes,
        subtotal_php, shipping_fee_php, total_php, payment_method, payment_status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      orderRef,
      input.idempotencyKey || null,
      input.customerName.trim(),
      input.customerEmail.trim().toLowerCase(),
      input.customerPhone.trim(),
      input.shippingAddress.trim(),
      input.shippingCity.trim(),
      input.shippingProvince.trim(),
      input.shippingPostal.trim(),
      (input.deliveryNotes || "").trim(),
      subtotalPhp,
      shippingFeePhp,
      totalPhp,
      input.paymentMethod,
      initialStatus,
      now,
      now
    );

    const insertItem = db.prepare(`
      INSERT INTO order_items (
        id, order_id, product_id, product_slug, product_name, product_image,
        selected_size, selected_color, quantity, unit_price_php, line_total_php
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const ri of resolvedItems) {
      insertItem.run(
        crypto.randomUUID(),
        orderId,
        ri.productId,
        ri.productSlug,
        ri.productName,
        ri.productImage,
        ri.selectedSize,
        ri.selectedColor,
        ri.quantity,
        ri.unitPricePhp,
        ri.lineTotalPhp
      );
    }

    db.exec("COMMIT;");
    return getOrderByRef(orderRef)!;
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function getOrderByRef(orderRef: string): OrderRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_ref) = UPPER(?)")
    .get(orderRef.trim());
  return row ? mapOrderRow(db, row) : null;
}

export function getOrderByRefAndEmail(
  orderRef: string,
  email: string
): OrderRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT * FROM orders WHERE UPPER(order_ref) = UPPER(?) AND LOWER(customer_email) = LOWER(?)"
    )
    .get(orderRef.trim(), email.trim());
  return row ? mapOrderRow(db, row) : null;
}

export function markOrderAwaitingReceipt(orderRef: string): OrderRecord | null {
  const db = getDb();
  const order = getOrderByRef(orderRef);
  if (!order) return null;
  if (order.paymentStatus === "Awaiting Payment") {
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?"
    ).run("Awaiting Receipt", now, order.id);
    return getOrderByRef(orderRef);
  }
  return order;
}

export function recordOrderReceipt(params: {
  orderRef: string;
  source: "google_form" | "direct_upload";
  transactionRef: string;
  paymentDate: string;
  amountPaid: number;
  receiptUrl: string;
}): OrderRecord | null {
  const db = getDb();
  const order = getOrderByRef(params.orderRef);
  if (!order) return null;

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE orders SET
      payment_status = ?,
      receipt_source = ?,
      receipt_transaction_ref = ?,
      receipt_payment_date = ?,
      receipt_amount_paid = ?,
      receipt_url = ?,
      receipt_submitted_at = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    "Payment Verification",
    params.source,
    params.transactionRef.trim(),
    params.paymentDate.trim(),
    Math.round(params.amountPaid),
    params.receiptUrl.trim(),
    now,
    now,
    order.id
  );

  return getOrderByRef(params.orderRef);
}

export function listOrders(filters?: {
  status?: string;
  search?: string;
}): OrderRecord[] {
  const db = getDb();
  let query = "SELECT * FROM orders WHERE 1=1";
  const params: unknown[] = [];

  if (filters?.status && filters.status !== "ALL") {
    query += " AND payment_status = ?";
    params.push(filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    query +=
      " AND (order_ref LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR receipt_transaction_ref LIKE ?)";
    params.push(q, q, q, q);
  }

  query += " ORDER BY created_at DESC";
  const rows = db.prepare(query).all(...params);
  return rows.map((r) => mapOrderRow(db, r));
}

export function getPaymentSummary(): AdminPaymentSummary {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT payment_status, COUNT(*) as cnt, COALESCE(SUM(total_php), 0) as sum_php FROM orders GROUP BY payment_status"
    )
    .all();

  const summary: AdminPaymentSummary = {
    totalOrders: 0,
    awaitingPayment: 0,
    awaitingReceipt: 0,
    forVerification: 0,
    confirmedPayments: 0,
    rejectedPayments: 0,
    totalVerifiedRevenuePhp: 0,
  };

  for (const r of rows) {
    const status = String(r.payment_status) as PaymentStatus;
    const cnt = Number(r.cnt);
    const sum = Number(r.sum_php);
    summary.totalOrders += cnt;
    if (status === "Awaiting Payment") summary.awaitingPayment = cnt;
    if (status === "Awaiting Receipt") summary.awaitingReceipt = cnt;
    if (status === "Payment Verification") summary.forVerification = cnt;
    if (status === "Payment Confirmed") {
      summary.confirmedPayments = cnt;
      summary.totalVerifiedRevenuePhp = sum;
    }
    if (status === "Payment Rejected") summary.rejectedPayments = cnt;
  }

  return summary;
}

export function updateOrderVerification(params: {
  orderRef: string;
  paymentStatus?: PaymentStatus;
  adminNotes?: string;
  fulfillmentStatus?: FulfillmentStatus;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  shippingUpdateNote?: string;
}): OrderRecord | null {
  const db = getDb();
  const order = getOrderByRef(params.orderRef);
  if (!order) return null;

  const now = new Date().toISOString();
  const nextPaymentStatus = params.paymentStatus ?? order.paymentStatus;
  const verifiedAt =
    nextPaymentStatus === "Payment Confirmed" ||
    nextPaymentStatus === "Payment Rejected"
      ? order.verifiedAt || now
      : order.verifiedAt;

  const nextFulfillment = params.fulfillmentStatus ?? order.fulfillmentStatus;
  const shippedAt =
    nextFulfillment === "Shipped" ||
    nextFulfillment === "Out for Delivery" ||
    nextFulfillment === "Delivered"
      ? order.shippedAt || now
      : order.shippedAt;
  const deliveredAt =
    nextFulfillment === "Delivered"
      ? order.deliveredAt || now
      : order.deliveredAt;

  db.prepare(`
    UPDATE orders SET
      payment_status = ?,
      admin_notes = ?,
      verified_at = ?,
      fulfillment_status = ?,
      courier_name = ?,
      tracking_number = ?,
      tracking_url = ?,
      shipped_at = ?,
      delivered_at = ?,
      shipping_update_note = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    nextPaymentStatus,
    params.adminNotes !== undefined ? params.adminNotes : order.adminNotes,
    verifiedAt,
    nextFulfillment,
    params.courierName !== undefined
      ? params.courierName.trim()
      : order.courierName,
    params.trackingNumber !== undefined
      ? params.trackingNumber.trim()
      : order.trackingNumber,
    params.trackingUrl !== undefined
      ? params.trackingUrl.trim()
      : order.trackingUrl,
    shippedAt,
    deliveredAt,
    params.shippingUpdateNote !== undefined
      ? params.shippingUpdateNote.trim()
      : order.shippingUpdateNote,
    now,
    order.id
  );

  return getOrderByRef(params.orderRef);
}

function mapReviewRow(row: Record<string, unknown>): ProductReview {
  let imageUrls: string[] = [];
  try {
    const parsed = JSON.parse(String(row.image_urls || "[]"));
    if (Array.isArray(parsed)) {
      imageUrls = parsed.filter((u): u is string => typeof u === "string");
    }
  } catch {
    imageUrls = [];
  }

  return {
    id: String(row.id),
    productId: String(row.product_id),
    productName: row.product_name ? String(row.product_name) : undefined,
    productSlug: row.product_slug ? String(row.product_slug) : undefined,
    orderRef: String(row.order_ref),
    reviewerName: String(row.reviewer_name),
    rating:
      row.rating !== null && row.rating !== undefined
        ? Number(row.rating)
        : null,
    comment: String(row.comment ?? ""),
    imageUrls,
    videoUrl: row.video_url ? String(row.video_url) : null,
    verifiedPurchase: true,
    createdAt: String(row.created_at),
  };
}

export function listProductReviews(productId: string): {
  reviews: ProductReview[];
  stats: ProductReviewStats;
} {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC"
    )
    .all(productId);

  const reviews = rows.map(mapReviewRow);
  const rated = reviews.filter((r) => r.rating !== null);
  const averageRating =
    rated.length > 0
      ? Math.round(
          (rated.reduce((sum, r) => sum + (r.rating || 0), 0) / rated.length) *
            10
        ) / 10
      : null;

  return {
    reviews,
    stats: {
      totalReviews: reviews.length,
      ratedCount: rated.length,
      averageRating,
    },
  };
}

export function listOrderReviews(orderRef: string): ProductReview[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM product_reviews WHERE UPPER(order_ref) = UPPER(?) ORDER BY created_at DESC"
    )
    .all(orderRef.trim());
  return rows.map(mapReviewRow);
}

export function listAllReviewsForAdmin(): ProductReview[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT r.*, p.name AS product_name, p.slug AS product_slug
      FROM product_reviews r
      LEFT JOIN products p ON p.id = r.product_id
      ORDER BY r.created_at DESC
    `)
    .all();
  return rows.map(mapReviewRow);
}

export function deleteProductReview(reviewId: string): boolean {
  const db = getDb();
  const res = db
    .prepare("DELETE FROM product_reviews WHERE id = ?")
    .run(reviewId);
  return res.changes > 0;
}

export function submitVerifiedProductReview(params: {
  productId: string;
  orderRef: string;
  email?: string;
  skipEmailCheck?: boolean;
  rating: number | null;
  comment: string;
  imageUrls?: string[];
  videoUrl?: string | null;
}): ProductReview {
  const db = getDb();
  const order = params.skipEmailCheck
    ? getOrderByRef(params.orderRef)
    : getOrderByRefAndEmail(params.orderRef, params.email || "");

  if (!order) {
    throw new Error(
      "No matching order found. Please verify your Order Reference Number and checkout email."
    );
  }
  if (
    order.paymentStatus === "Payment Rejected" ||
    order.fulfillmentStatus === "Cancelled"
  ) {
    throw new Error(
      "Reviews are unavailable for cancelled or rejected orders."
    );
  }
  if (order.fulfillmentStatus !== "Delivered") {
    throw new Error(
      "You can only submit product feedback after your parcel has been marked as Delivered."
    );
  }

  const boughtProduct = order.items.some(
    (item) => item.productId === params.productId
  );
  if (!boughtProduct) {
    throw new Error(
      "This order does not include the selected product. Only verified buyers of this item can review it."
    );
  }

  let normalizedRating: number | null = null;
  if (params.rating !== null && params.rating !== undefined) {
    const r = Math.round(Number(params.rating));
    if (!Number.isFinite(r) || r < 1 || r > 5) {
      throw new Error("Star rating must be between 1 and 5, or left unselected.");
    }
    normalizedRating = r;
  }

  const cleanImages = (params.imageUrls || []).slice(0, 2);
  const cleanVideo = params.videoUrl ? params.videoUrl.trim() : null;
  const trimmedComment = params.comment.trim();
  if (
    normalizedRating === null &&
    trimmedComment.length === 0 &&
    cleanImages.length === 0 &&
    !cleanVideo
  ) {
    throw new Error(
      "Please write feedback, attach media, or select an optional star rating."
    );
  }

  const now = new Date().toISOString();
  const existing = db
    .prepare(
      "SELECT id FROM product_reviews WHERE order_id = ? AND product_id = ?"
    )
    .get(order.id, params.productId);

  if (existing) {
    db.prepare(
      "UPDATE product_reviews SET rating = ?, comment = ?, image_urls = ?, video_url = ?, created_at = ? WHERE id = ?"
    ).run(
      normalizedRating,
      trimmedComment,
      JSON.stringify(cleanImages),
      cleanVideo,
      now,
      String(existing.id)
    );
    const updated = db
      .prepare("SELECT * FROM product_reviews WHERE id = ?")
      .get(String(existing.id))!;
    return mapReviewRow(updated);
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO product_reviews (
      id, product_id, order_id, order_ref, reviewer_name, rating, comment, image_urls, video_url, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.productId,
    order.id,
    order.orderRef,
    order.customerName,
    normalizedRating,
    trimmedComment,
    JSON.stringify(cleanImages),
    cleanVideo,
    now
  );

  const inserted = db
    .prepare("SELECT * FROM product_reviews WHERE id = ?")
    .get(id)!;
  return mapReviewRow(inserted);
}

export function subscribeNewsletter(email: string): {
  subscribed: boolean;
  alreadyExists: boolean;
} {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT id FROM newsletter_subscribers WHERE email = ?")
    .get(normalized);
  if (existing) {
    return { subscribed: true, alreadyExists: true };
  }
  db.prepare(
    "INSERT INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)"
  ).run(crypto.randomUUID(), normalized, new Date().toISOString());
  return { subscribed: true, alreadyExists: false };
}
