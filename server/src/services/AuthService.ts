import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';

import { config } from '../config.js';
import { memoryDb, pool } from '../db/pool.js';
import { hasPostgres } from '../config.js';

export interface AuthUser {
  id: string;
  email: string;
  tier: string;
  displayName?: string;
}

export class AuthService {
  async register(email: string, password: string, displayName?: string): Promise<AuthUser> {
    const hash = await bcrypt.hash(password, 10);
    const id = uuid();

    if (hasPostgres && pool) {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, display_name) VALUES ($1, $2, $3, $4)`,
        [id, email.toLowerCase(), hash, displayName ?? null],
      );
    } else {
      memoryDb.users.set(id, {
        id,
        email: email.toLowerCase(),
        password_hash: hash,
        tier: 'free',
        display_name: displayName,
      });
    }

    return { id, email: email.toLowerCase(), tier: 'free', displayName };
  }

  async login(email: string, password: string): Promise<{ user: AuthUser; token: string } | null> {
    let row: Record<string, unknown> | undefined;

    if (hasPostgres && pool) {
      const res = await pool.query(`SELECT * FROM users WHERE email = $1`, [
        email.toLowerCase(),
      ]);
      row = res.rows[0];
    } else {
      row = [...memoryDb.users.values()].find(
        u => u.email === email.toLowerCase(),
      ) as Record<string, unknown> | undefined;
    }

    if (!row) return null;
    const ok = await bcrypt.compare(password, String(row.password_hash));
    if (!ok) return null;

    const user: AuthUser = {
      id: String(row.id),
      email: String(row.email),
      tier: String(row.tier ?? 'free'),
      displayName: row.display_name ? String(row.display_name) : undefined,
    };

    const token = jwt.sign({ sub: user.id, email: user.email, tier: user.tier }, config.JWT_SECRET, {
      expiresIn: '30d',
    });

    return { user, token };
  }

  verifyToken(token: string): { userId: string; email: string } | null {
    try {
      const payload = jwt.verify(token, config.JWT_SECRET) as { sub: string; email: string };
      return { userId: payload.sub, email: payload.email };
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
