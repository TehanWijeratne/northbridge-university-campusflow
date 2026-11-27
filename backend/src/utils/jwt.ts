import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import type { Role } from '../config/constants';

export interface TokenPayload {
  sub: string;
  role: Role;
  /** The user's tokenVersion when the token was issued. Tokens from before versioning count as 0. */
  ver?: number;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { algorithm: 'HS256', expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] });
}

export function verifyToken(token: string): TokenPayload {
  // Pin the algorithm so a token can't choose how it is verified.
  return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as unknown as TokenPayload;
}
