import { Request, Response } from 'express';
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

      // Verify Google token
      const googlePayload = await this.authService.verifyGoogleToken(idToken);

      // Find or create user
      const user = await this.authService.findOrCreateUser(googlePayload);

      // Generate JWT
      const token = this.authService.generateJWT(user);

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
}
