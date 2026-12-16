import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const workspaces = sqliteTable('workspaces', {
 id: text('id').primaryKey(), data: text('data').notNull(), revision: integer('revision').notNull().default(0),
});
export const chainIndexes = sqliteTable('chain_indexes', {
 scope: text('scope').primaryKey(), payload: text('payload').notNull(), revision: integer('revision').notNull().default(0),
});
export const chainSales = sqliteTable('chain_sales', {
 id: text('id').primaryKey(), scope: text('scope').notNull(), block: integer('block').notNull(), payload: text('payload').notNull(),
});
