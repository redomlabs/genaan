import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/** Plants and trees. Indoor plants and palms make up business bundles; fruit and ornamental trees are sold for planting. */
export const catalogItems = pgTable(
  "catalog_items",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    kind: text("kind", { enum: ["indoor", "palm", "fruit", "ornamental", "seed"] }).notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionAr: text("description_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    sizeAr: text("size_ar").notNull().default(""),
    sizeEn: text("size_en").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    /** EGP per plant or tree. Required for trees sold one by one. */
    price: integer("price"),
    /** EGP to plant one tree. Null uses the store-wide planting fee. */
    plantingFee: integer("planting_fee"),
    /** Square metres one tree needs, used to estimate tree counts from an area. */
    areaPerUnit: real("area_per_unit"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("catalog_items_kind").on(t.kind, t.isActive, t.sortOrder)],
);

export const bundles = pgTable(
  "bundles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    service: text("service", { enum: ["business", "planting"] }).notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionAr: text("description_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    price: integer("price").notNull(),
    /** Suggested area in square metres. */
    areaMin: integer("area_min").notNull().default(0),
    areaMax: integer("area_max").notNull().default(0),
    /** Who the bundle suits: business types or land types. */
    audiences: jsonb("audiences").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    extrasAr: jsonb("extras_ar").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    extrasEn: jsonb("extras_en").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("bundles_service").on(t.service, t.isActive, t.sortOrder)],
);

export const bundleItems = pgTable(
  "bundle_items",
  {
    bundleId: integer("bundle_id")
      .notNull()
      .references(() => bundles.id, { onDelete: "cascade" }),
    itemId: integer("item_id")
      .notNull()
      .references(() => catalogItems.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
  },
  (t) => [primaryKey({ columns: [t.bundleId, t.itemId] })],
);

export const deliveryZones = pgTable("delivery_zones", {
  id: serial("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  fee: integer("fee").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    /** Unguessable token used in the customer's order link. */
    token: text("token").notNull().unique(),
    /** Short reference the customer reads out on the phone. */
    code: text("code").notNull().unique(),
    status: text("status", {
      enum: ["new", "confirmed", "scheduled", "completed", "cancelled"],
    })
      .notNull()
      .default("new"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull().default(""),
    zoneId: integer("zone_id"),
    zoneNameAr: text("zone_name_ar").notNull(),
    zoneNameEn: text("zone_name_en").notNull(),
    address: text("address").notNull(),
    preferredDate: text("preferred_date").notNull().default(""),
    notes: text("notes").notNull().default(""),
    paymentMethod: text("payment_method", { enum: ["cod", "transfer"] }).notNull(),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    plantingFee: integer("planting_fee").notNull(),
    total: integer("total").notNull(),
    lang: text("lang").notNull().default("ar"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("orders_status").on(t.status, t.createdAt), index("orders_phone").on(t.phone, t.createdAt)],
);

export type OrderLineContent = { nameAr: string; nameEn: string; quantity: number };

export const orderLines = pgTable("order_lines", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["bundle", "item"] }).notNull(),
  refId: integer("ref_id").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  withPlanting: boolean("with_planting").notNull(),
  plantingFee: integer("planting_fee").notNull(),
  lineTotal: integer("line_total").notNull(),
  contents: jsonb("contents").$type<OrderLineContent[]>().notNull().default(sql`'[]'::jsonb`),
});

export const enquiries = pgTable("enquiries", {
  id: serial("id").primaryKey(),
  topic: text("topic", { enum: ["business", "planting", "other"] }).notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull().default(""),
  area: integer("area"),
  message: text("message").notNull().default(""),
  status: text("status", { enum: ["new", "handled"] }).notNull().default("new"),
  createdAt: createdAt(),
});

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Increments on password change to sign out every other session. */
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: createdAt(),
});

export const media = pgTable("media", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  /** Base64-encoded image data (stored as text since pg-core has no bytea in this drizzle version). */
  data: text("data").notNull(),
  createdAt: createdAt(),
});

/** Past work shown on the landing page when the admin turns the section on. */
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  service: text("service", { enum: ["business", "planting"] }).notNull(),
  titleAr: text("title_ar").notNull(),
  titleEn: text("title_en").notNull(),
  clientAr: text("client_ar").notNull().default(""),
  clientEn: text("client_en").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  images: jsonb("images").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});
