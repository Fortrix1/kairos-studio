import { int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Anonymous browsing sessions. One row per browser session_id
 * (random ID in localStorage — no login, no cookies).
 */
export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  demo: varchar("demo", { length: 32 }).notNull().default("roofing"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastSeenAt: timestamp("lastSeenAt").defaultNow().onUpdateNow().notNull(),
});

export type Session = typeof sessions.$inferSelect;

/**
 * Silent click events: every product/service click in a demo,
 * appended with the session_id. This is the "click trail" the
 * personalized emails are built from.
 */
export const clicks = mysqlTable("clicks", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  demo: varchar("demo", { length: 32 }).notNull(),
  itemId: varchar("itemId", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Click = typeof clicks.$inferSelect;
export type InsertClick = typeof clicks.$inferInsert;

export interface LeadEmail {
  label: string;
  delay: string;
  subject: string;
  body: string;
}

/**
 * Recovered leads: created when a browsing session submits the
 * email-capture slide-in. The session's click trail is joined
 * onto the lead at capture time.
 */
export const leads = mysqlTable("leads", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(),
  demo: varchar("demo", { length: 32 }).notNull(),
  name: varchar("name", { length: 320 }),
  email: varchar("email", { length: 320 }).notNull(),
  primaryItemId: varchar("primaryItemId", { length: 64 }),
  similarItemId: varchar("similarItemId", { length: 64 }),
  viewedItemIds: json("viewedItemIds").$type<string[]>(),
  respondedInSec: int("respondedInSec"),
  status: varchar("status", { length: 32 }).notNull().default("sequence-sent"),
  emails: json("emails").$type<LeadEmail[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

/**
 * Contact / audit requests from the pitch page contact form.
 * This is how Kairos Studio itself collects emails and enquiries.
 */
export const contactRequests = mysqlTable("contactRequests", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 320 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  businessType: varchar("businessType", { length: 64 }),
  website: varchar("website", { length: 320 }),
  message: text("message"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContactRequest = typeof contactRequests.$inferSelect;
export type InsertContactRequest = typeof contactRequests.$inferInsert;
