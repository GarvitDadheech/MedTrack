import { OAuth2Client } from 'google-auth-library';
import db from '../../config/database';
import { User } from '../../models';
import { JWTUtil } from '../../utils/jwt';
import logger from '../../utils/logger';
import env from '../../config/env';

export interface GoogleTokenPayload {
  sub: string;
  email: string;
  name: string;
}

export class AuthService {
  private googleClient: OAuth2Client;

  constructor() {
    this.googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  }

  async verifyGoogleToken(idToken: string): Promise<GoogleTokenPayload> {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new Error('Invalid Google token');
      }

      return {
        sub: payload.sub,
        email: payload.email || '',
        name: payload.name || '',
      };
    } catch (error) {
      logger.error('Google token verification failed', error);
      throw new Error('Invalid Google token');
    }
  }

  async findOrCreateUser(googlePayload: GoogleTokenPayload): Promise<User> {
    try {
      // Check if user exists
      const existingUser = await db.query(
        'SELECT * FROM users WHERE google_id = $1',
        [googlePayload.sub]
      );

      if (existingUser.rows.length > 0) {
        // Update user info if needed
        const user = existingUser.rows[0];
        if (user.email !== googlePayload.email || user.name !== googlePayload.name) {
          await db.query(
            'UPDATE users SET email = $1, name = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
            [googlePayload.email, googlePayload.name, user.id]
          );
          return {
            ...user,
            email: googlePayload.email,
            name: googlePayload.name,
          };
        }
        return user;
      }

      // Create new user
      const result = await db.query(
        `INSERT INTO users (google_id, email, name)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [googlePayload.sub, googlePayload.email, googlePayload.name]
      );

      return result.rows[0];
    } catch (error) {
      logger.error('Error finding or creating user', error);
      throw error;
    }
  }

  generateJWT(user: User): string {
    return JWTUtil.generateToken({
      userId: user.id,
      email: user.email,
    });
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const result = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
      if (result.rows.length === 0) {
        return null;
      }
      return result.rows[0];
    } catch (error) {
      logger.error('Error fetching user by ID', error);
      throw error;
    }
  }
}
