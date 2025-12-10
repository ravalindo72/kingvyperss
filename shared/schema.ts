import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, pgEnum, serial } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const keyStatusEnum = pgEnum("key_status", ["unused", "active", "expired", "blacklisted"]);

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const keys = pgTable("keys", {
  id: serial("id").primaryKey(),
  keyCode: varchar("key_code", { length: 19 }).notNull().unique(),
  durationMonths: integer("duration_months").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  status: keyStatusEnum("status").default("unused").notNull(),
  hwid: text("hwid"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  activatedAt: timestamp("activated_at"),
  expiresAt: timestamp("expires_at"),
  notes: text("notes"),
});

export const logs = pgTable("logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  keyId: integer("key_id").references(() => keys.id),
  details: text("details"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const keysRelations = relations(keys, ({ many }) => ({
  logs: many(logs),
}));

export const logsRelations = relations(logs, ({ one }) => ({
  key: one(keys, {
    fields: [logs.keyId],
    references: [keys.id],
  }),
}));

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});

export const insertKeySchema = createInsertSchema(keys).omit({
  id: true,
  keyCode: true,
  status: true,
  hwid: true,
  createdAt: true,
  activatedAt: true,
  expiresAt: true,
});

export const insertLogSchema = createInsertSchema(logs).omit({
  id: true,
  timestamp: true,
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const validateKeySchema = z.object({
  key: z.string().min(1, "Key is required"),
  hwid: z.string().min(1, "HWID is required"),
});

export const generateKeysSchema = z.object({
  durationMonths: z.number().min(1).max(12),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid price format"),
  quantity: z.number().min(1).max(100),
  notes: z.string().optional(),
});

export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Key = typeof keys.$inferSelect;
export type InsertKey = z.infer<typeof insertKeySchema>;
export type Log = typeof logs.$inferSelect;
export type InsertLog = z.infer<typeof insertLogSchema>;
