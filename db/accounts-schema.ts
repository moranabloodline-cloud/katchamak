import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, primaryKey, index, check } from 'drizzle-orm/sqlite-core';
export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey(), email: text('email').notNull(), displayName: text('display_name').notNull().default(''),
  avatar: text('avatar').notNull().default(''), preferences: text('preferences').notNull().default('{}'),
  status: text('status').notNull().default('active'), createdAt: integer('created_at').notNull(), lastSeen: integer('last_seen').notNull(),
});
export const accountAccess = sqliteTable('account_access', {
  email: text('email').primaryKey(), displayName: text('display_name').notNull().default(''),
  status: text('status').notNull().default('active'), source: text('source').notNull().default('manual'),
  createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(), updatedBy: text('updated_by').notNull(),
});
export const licenses = sqliteTable('licenses', {
  email: text('email').primaryKey(), plan: text('plan').notNull(), expiresAt: integer('expires_at'),
  updatedAt: integer('updated_at').notNull(), updatedBy: text('updated_by').notNull(),
});
export const accountAudit = sqliteTable('account_audit', {
  id: text('id').primaryKey(), actor: text('actor').notNull(), target: text('target').notNull(),
  action: text('action').notNull(), detail: text('detail').notNull(), createdAt: integer('created_at').notNull(),
});
export const cloudLibraries = sqliteTable('cloud_libraries', {
  accountId: text('account_id').primaryKey().references(() => accounts.id),
  revision: integer('revision').notNull().default(0),
  snapshotKey: text('snapshot_key'),
  updatedAt: integer('updated_at').notNull().default(0),
});
export const projectApiKeys = sqliteTable('project_api_keys', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull().references(() => accounts.id),
  projectId: text('project_id').notNull(),
  source: text('source', {enum:['legacy','cloud']}).notNull(),
  ownerKind: text('owner_kind', {enum:['legacy','independent']}).notNull(),
  name: text('name').notNull(),
  prefix: text('prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  createdAt: integer('created_at').notNull(),
  readWindow: integer('read_window').notNull().default(0),
  readCount: integer('read_count').notNull().default(0),
}, table => [
  index('project_api_keys_owner_project').on(table.accountId, table.projectId, table.createdAt),
  check('project_api_key_source', sql`${table.source} in ('legacy', 'cloud')`),
  check('project_api_key_owner_kind', sql`${table.ownerKind} in ('legacy', 'independent')`),
]);
export const adminMailOauth=sqliteTable('admin_mail_oauth',{
  state:text('state').primaryKey(),actor:text('actor').notNull(),verifier:text('verifier').notNull(),expiresAt:integer('expires_at').notNull(),
});
export const adminMailConnection=sqliteTable('admin_mail_connection',{
  provider:text('provider').primaryKey(),email:text('email').notNull(),token:text('token').notNull(),updatedAt:integer('updated_at').notNull(),
});
export const adminMailSends=sqliteTable('admin_mail_sends',{
  requestId:text('request_id').primaryKey(),email:text('email').notNull(),status:text('status').notNull(),providerId:text('provider_id'),createdAt:integer('created_at').notNull(),
});

export const demoCatalog=sqliteTable('demo_catalog',{
  demoKey:text('demo_key').primaryKey(),objectKey:text('object_key').notNull(),title:text('title').notNull(),version:integer('version').notNull(),
});
export const accountDemos=sqliteTable('account_demos',{
  accountId:text('account_id').notNull(),demoKey:text('demo_key').notNull(),projectId:text('project_id').notNull(),createdAt:integer('created_at').notNull(),
},table=>[primaryKey({columns:[table.accountId,table.demoKey]})]);
