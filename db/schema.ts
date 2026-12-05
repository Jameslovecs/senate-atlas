import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";

export const analyticsDaily = sqliteTable("analytics_daily", {
  day: text("day").notNull(),
  page: text("page").notNull(),
  language: text("language").notNull(),
  site: text("site").notNull(),
  views: integer("views").notNull().default(0),
  firstSeen: text("first_seen").notNull(),
  lastSeen: text("last_seen").notNull(),
}, (t) => [primaryKey({ columns: [t.day, t.page, t.language, t.site] })]);

// Random receipt IDs deduplicate retries, never identify a visitor. They expire
// after 48 hours; no path, IP, user agent, referrer or account is stored here.
export const analyticsReceipts = sqliteTable("analytics_receipts", {
  id: text("id").primaryKey(),
  receivedAt: integer("received_at").notNull(),
}, (t) => [index("analytics_receipts_received_at_idx").on(t.receivedAt)]);
