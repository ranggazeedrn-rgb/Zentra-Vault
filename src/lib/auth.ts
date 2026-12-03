import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { twoFactor } from 'better-auth/plugins';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/db';
import * as schema from '@/db/schema';

const trustedOrigins = [
  'http://localhost:3000',
  'https://zentra-vault-cfwl.vercel.app',
  'https://*.vercel.app',
  ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
];

export const auth = betterAuth({
  appName: 'Zentra Secrets',
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
      twoFactor: schema.twoFactors,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  plugins: [
    twoFactor({
      issuer: 'Zentra Secrets',
    }),
    nextCookies(),
  ],
});

export async function verifyPassword(userId: string, password: string): Promise<boolean> {
  try {
    const result = await auth.api.verifyPassword({
      body: { password },
      headers: new Headers({ 'x-user-id': userId }),
    });
    return result?.success === true;
  } catch {
    return false;
  }
}
