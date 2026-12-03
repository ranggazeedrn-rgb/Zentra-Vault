import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  unique,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const environmentEnum = pgEnum('environment', [
  'development',
  'staging',
  'production',
]);

export const auditActionEnum = pgEnum('audit_action', [
  'CREATE_SECRET',
  'REVEAL_SECRET',
  'UPDATE_SECRET',
  'DELETE_SECRET',
  'EXPORT_ENV',
  'CREATE_PROJECT',
  'DELETE_PROJECT',
  'SIGNED_IN',
  'FAILED_LOGIN',
  'PASSWORD_CHANGED',
  'PASSKEY_ADDED',
  'EMAIL_VERIFIED',
  'TWO_FACTOR_ENABLED',
  'TWO_FACTOR_DISABLED',
  'RECOVERY_CODES_REGENERATED',
  'PASSKEY_REMOVED',
  'TWO_FACTOR_RESET',
  'TWO_FACTOR_RESET_REQUESTED',
  'TWO_FACTOR_RESET_CANCELLED',
  'SECURITY_NOTIFICATION_UPDATED',
  'IN_APP_NOTIFICATIONS_UPDATED',
  'NOTIFICATION_PREFERENCE_UPDATED',
  'ACCOUNT_DELETION_REQUESTED',
  'ACCOUNT_DELETION_CANCELLED',
  'ACCOUNT_DELETED',
]);

/* ============================================================
   Better-Auth Core & 2FA Tables
   ============================================================ */

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
});

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const twoFactors = pgTable('two_factors', {
  id: text('id').primaryKey(),
  secret: text('secret').notNull(),
  backupCodes: text('backup_codes').notNull(),
  verified: boolean('verified').notNull().default(false),
  failedVerificationCount: integer('failed_verification_count').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
});

/* ============================================================
   Application Tables: Projects, Secrets, Audit Logs
   ============================================================ */

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description').default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('projects_user_slug_idx').on(table.userId, table.slug),
  ]
);

export const secrets = pgTable(
  'secrets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    environment: environmentEnum('environment').notNull().default('development'),
    keyName: text('key_name').notNull(),
    /* Envelope Encryption: Secret encrypted with DEK, DEK wrapped with MASTER_ENCRYPTION_KEY */
    encryptedValue: text('encrypted_value').notNull(),
    iv: text('iv').notNull(),
    authTag: text('auth_tag').notNull(),
    wrappedDek: text('wrapped_dek').notNull(),
    dekIv: text('dek_iv').notNull(),
    dekAuthTag: text('dek_auth_tag').notNull(),
    description: text('description').default(''),
    createdBy: text('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('secrets_project_env_key_idx').on(
      table.projectId,
      table.environment,
      table.keyName
    ),
    index('secrets_project_env_idx').on(table.projectId, table.environment),
  ]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    secretId: uuid('secret_id').references(() => secrets.id, {
      onDelete: 'set null',
    }),
    secretKeyName: text('secret_key_name'),
    environment: environmentEnum('environment'),
    action: auditActionEnum('action').notNull(),
    metadata: text('metadata'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_user_created_idx').on(table.userId, table.createdAt),
    index('audit_logs_project_idx').on(table.projectId),
  ]
);

/* ============================================================
   Drizzle Relations
   ============================================================ */

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  auditLogs: many(auditLogs),
  accounts: many(accounts),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  secrets: many(secrets),
  auditLogs: many(auditLogs),
}));

export const secretsRelations = relations(secrets, ({ one }) => ({
  project: one(projects, {
    fields: [secrets.projectId],
    references: [projects.id],
  }),
  creator: one(users, {
    fields: [secrets.createdBy],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [auditLogs.projectId],
    references: [projects.id],
  }),
}));

export type Environment = (typeof environmentEnum.enumValues)[number];
export type AuditAction = (typeof auditActionEnum.enumValues)[number];

/* ============================================================
   Application Tables: Login Lockout
   ============================================================ */

export const loginAttempts = pgTable(
  'login_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identifier: text('identifier').notNull(), // email or IP
    ipAddress: text('ip_address'),
    success: boolean('success').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('login_attempts_identifier_idx').on(table.identifier),
    index('login_attempts_ip_idx').on(table.ipAddress),
    index('login_attempts_created_idx').on(table.createdAt),
  ]
);

/* ============================================================
   Application Tables: Password Reset
   ============================================================ */

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('password_reset_tokens_user_idx').on(table.userId),
    index('password_reset_tokens_token_idx').on(table.token),
  ]
);

/* ============================================================
   Application Tables: Project Members (Team)
   ============================================================ */

export const projectMembers = pgTable(
  'project_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['owner', 'admin', 'developer', 'viewer'] }).notNull().default('developer'),
    productionAccess: boolean('production_access').notNull().default(false),
    invitedBy: text('invited_by')
      .references(() => users.id, { onDelete: 'set null' }),
    invitedAt: timestamp('invited_at', { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  },
  (table) => [
    index('project_members_project_idx').on(table.projectId),
    index('project_members_user_idx').on(table.userId),
    unique('project_members_project_user_unique').on(table.projectId, table.userId),
  ]
);

/* ============================================================
   Application Tables: API Tokens (Service Tokens)
   ============================================================ */

export const apiTokens = pgTable(
  'api_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull(),
    tokenPrefix: text('token_prefix').notNull(),
    scope: text('scope', { enum: ['read', 'write'] }).notNull().default('read'),
    environment: environmentEnum('environment').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [
    index('api_tokens_project_idx').on(table.projectId),
    index('api_tokens_user_idx').on(table.userId),
    index('api_tokens_prefix_idx').on(table.tokenPrefix),
  ]
);

/* ============================================================
   Application Tables: Master Key Rotation
   ============================================================ */

export const masterKeyHistory = pgTable(
  'master_key_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    keyId: text('key_id').notNull().unique(),
    status: text('status', { enum: ['active', 'retired'] }).notNull().default('active'),
    wrappedCount: integer('wrapped_count').notNull().default(0),
    rotatedAt: timestamp('rotated_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('master_key_history_status_idx').on(table.status),
  ]
);

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id],
  }),
  inviter: one(users, {
    fields: [projectMembers.invitedBy],
    references: [users.id],
  }),
}));

export const apiTokensRelations = relations(apiTokens, ({ one }) => ({
  project: one(projects, {
    fields: [apiTokens.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [apiTokens.userId],
    references: [users.id],
  }),
}));

/* ============================================================
   Application Tables: Share Links
   ============================================================ */

export const shareLinks = pgTable(
  'share_links',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    secretId: uuid('secret_id')
      .notNull()
      .references(() => secrets.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    maxViews: integer('max_views').notNull().default(1),
    viewCount: integer('view_count').notNull().default(0),
    requireSignIn: boolean('require_sign_in').notNull().default(true),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [
    index('share_links_project_idx').on(table.projectId),
    index('share_links_token_idx').on(table.token),
    index('share_links_expires_idx').on(table.expiresAt),
  ]
);

export const shareLinksRelations = relations(shareLinks, ({ one }) => ({
  project: one(projects, {
    fields: [shareLinks.projectId],
    references: [projects.id],
  }),
  secret: one(secrets, {
    fields: [shareLinks.secretId],
    references: [secrets.id],
  }),
}));

/* ============================================================
   Application Tables: Approvals
   ============================================================ */

export const approvalStatusEnum = pgEnum('approval_status', [
  'pending',
  'approved',
  'rejected',
  'expired',
]);

export const approvals = pgTable(
  'approvals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    secretId: uuid('secret_id')
      .notNull()
      .references(() => secrets.id, { onDelete: 'cascade' }),
    requesterId: text('requester_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    approverId: text('approver_id').references(() => users.id, { onDelete: 'set null' }),
    oldValue: text('old_value'), // encrypted old value for comparison
    newValue: text('new_value'), // encrypted new value
    newValueIv: text('new_value_iv'),
    newValueAuthTag: text('new_value_auth_tag'),
    newValueWrappedDek: text('new_value_wrapped_dek'),
    newValueDekIv: text('new_value_dek_iv'),
    newValueDekAuthTag: text('new_value_dek_auth_tag'),
    reason: text('reason'),
    status: approvalStatusEnum('status').notNull().default('pending'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('approvals_project_idx').on(table.projectId),
    index('approvals_secret_idx').on(table.secretId),
    index('approvals_requester_idx').on(table.requesterId),
    index('approvals_status_idx').on(table.status),
    index('approvals_expires_idx').on(table.expiresAt),
  ]
);

export const approvalsRelations = relations(approvals, ({ one }) => ({
  project: one(projects, {
    fields: [approvals.projectId],
    references: [projects.id],
  }),
  secret: one(secrets, {
    fields: [approvals.secretId],
    references: [secrets.id],
  }),
  requester: one(users, {
    fields: [approvals.requesterId],
    references: [users.id],
  }),
  approver: one(users, {
    fields: [approvals.approverId],
    references: [users.id],
  }),
}));

/* ============================================================
   Application Tables: Email Change Requests
   ============================================================ */

export const emailChangeStatusEnum = pgEnum('email_change_status', [
  'pending',
  'old_confirmed',
  'new_confirmed',
  'completed',
  'expired',
]);

export const emailChanges = pgTable(
  'email_changes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    oldEmail: text('old_email').notNull(),
    newEmail: text('new_email').notNull(),
    oldToken: text('old_token').notNull().unique(),
    newToken: text('new_token').notNull().unique(),
    oldConfirmedAt: timestamp('old_confirmed_at', { withTimezone: true }),
    newConfirmedAt: timestamp('new_confirmed_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    status: emailChangeStatusEnum('status').notNull().default('pending'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('email_changes_user_idx').on(table.userId),
    index('email_changes_old_token_idx').on(table.oldToken),
    index('email_changes_new_token_idx').on(table.newToken),
    index('email_changes_expires_idx').on(table.expiresAt),
  ]
);

export const emailChangesRelations = relations(emailChanges, ({ one }) => ({
  user: one(users, {
    fields: [emailChanges.userId],
    references: [users.id],
  }),
}));

/* ============================================================
   Application Tables: Notifications
   ============================================================ */

export const notificationKindEnum = pgEnum('notification_kind', [
  'security',
  'rotation',
  'approval',
  'system',
]);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: notificationKindEnum('kind').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    metadata: jsonb('metadata'),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('notifications_user_idx').on(table.userId),
    index('notifications_user_read_idx').on(table.userId, table.readAt),
    index('notifications_user_kind_idx').on(table.userId, table.kind),
    index('notifications_created_idx').on(table.createdAt),
  ]
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

/* ============================================================
   Application Tables: Webhooks
   ============================================================ */

export const webhookEventEnum = pgEnum('webhook_event', [
  'secret.created',
  'secret.updated',
  'secret.deleted',
  'secret.revealed',
  'project.created',
  'project.deleted',
]);

export const webhookStatusEnum = pgEnum('webhook_status', [
  'active',
  'disabled',
  'failing',
]);

export const webhooks = pgTable(
  'webhooks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    secret: text('secret').notNull(), // HMAC secret
    events: webhookEventEnum('events').array().notNull(),
    status: webhookStatusEnum('status').notNull().default('active'),
    failureCount: integer('failure_count').notNull().default(0),
    lastDeliveryAt: timestamp('last_delivery_at', { withTimezone: true }),
    lastDeliveryStatus: integer('last_delivery_status'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('webhooks_project_idx').on(table.projectId),
    index('webhooks_user_idx').on(table.userId),
  ]
);

export const webhooksRelations = relations(webhooks, ({ one }) => ({
  project: one(projects, {
    fields: [webhooks.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [webhooks.userId],
    references: [users.id],
  }),
}));

/* ============================================================
   Application Tables: Webhook Deliveries
   ============================================================ */

export const webhookDeliveryStatusEnum = pgEnum('webhook_delivery_status', [
  'pending',
  'success',
  'failed',
  'retrying',
]);

export const webhookDeliveries = pgTable(
  'webhook_deliveries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    webhookId: uuid('webhook_id')
      .notNull()
      .references(() => webhooks.id, { onDelete: 'cascade' }),
    event: webhookEventEnum('event').notNull(),
    secretKeyName: text('secret_key_name'),
    environment: text('environment'),
    url: text('url').notNull(),
    payload: jsonb('payload').notNull(),
    responseStatus: integer('response_status'),
    responseBody: text('response_body'),
    durationMs: integer('duration_ms'),
    status: webhookDeliveryStatusEnum('status').notNull().default('pending'),
    error: text('error'),
    attempt: integer('attempt').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('webhook_deliveries_webhook_idx').on(table.webhookId),
    index('webhook_deliveries_status_idx').on(table.status),
    index('webhook_deliveries_created_idx').on(table.createdAt),
  ]
);

export const webhookDeliveriesRelations = relations(webhookDeliveries, ({ one }) => ({
  webhook: one(webhooks, {
    fields: [webhookDeliveries.webhookId],
    references: [webhooks.id],
  }),
}));
