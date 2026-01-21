import { Request, Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { AuthService } from '../services/auth.service';
import { HTTP_STATUS } from '../../constants';
import logger from '../../utils/logger';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  googleLogin = async (req: Request, res: Response): Promise<void> => {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'Google ID token is required',
        });
        return;
      }

      logger.info('Google login attempt', {
        hasToken: !!idToken,
      });

      // Verify Google token
      const googlePayload = await this.authService.verifyGoogleToken(idToken);

      logger.info('Google token verified', {
        email: googlePayload.email,
      });

      // Find or create user
      const user = await this.authService.findOrCreateUser(googlePayload);

      logger.info('User authenticated', {
        userId: user.id,
        email: user.email,
        isNewUser: user.created_at === user.updated_at,
      });

      // Generate JWT
      const token = this.authService.generateJWT(user);

      logger.info('Google login successful', {
        userId: user.id,
        email: user.email,
      });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
          token,
        },
      });
    } catch (error) {
      logger.error('Google login error', error);
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: error instanceof Error ? error.message : 'Authentication failed',
      });
    }
  };

  getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const user = await this.authService.getUserById(req.user.userId);

      if (!user) {
        res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: 'User not found',
        });
        return;
      }

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      });
    } catch (error) {
      logger.error('Get current user error', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Failed to fetch user',
      });
    }
  };
}
