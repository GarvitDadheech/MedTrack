import jwt, { SignOptions } from 'jsonwebtoken';
import env from '../config/env';

export interface JWTPayload {
  userId: string;
  email: string;
}

export class JWTUtil {
  static generateToken(payload: JWTPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    } as SignOptions);
  }

  static verifyToken(token: string): JWTPayload {
    try {
      const secret: string = env.JWT_SECRET;
      return jwt.verify(token, secret) as JWTPayload;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }
}
