import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import ApiService from './api';

// Complete the auth session for web
WebBrowser.maybeCompleteAuthSession();

// Google OAuth Configuration
const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://www.googleapis.com/oauth2/v4/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

class AuthService {
  private clientId: string;

  constructor() {
    // You'll need to set this from your environment or config
    // For now, using a placeholder - should be set from .env or config
    this.clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
  }

  async signInWithGoogle(): Promise<{
    success: boolean;
    user?: { id: string; email: string; name: string };
    token?: string;
    error?: string;
  }> {
    try {
      const request = new AuthSession.AuthRequest({
        clientId: this.clientId,
        scopes: ['openid', 'profile', 'email'],
        responseType: AuthSession.ResponseType.IdToken,
        redirectUri: AuthSession.makeRedirectUri({
          scheme: 'medtrackmobile',
          path: 'auth',
        }),
      });

      const result = await request.promptAsync(discovery);

      if (result.type === 'success' && result.params.id_token) {
        const idToken = result.params.id_token;
        const response = await ApiService.googleLogin(idToken);

        if (response.success) {
          return {
            success: true,
            user: response.data.user,
            token: response.data.token,
          };
        } else {
          return {
            success: false,
            error: 'Authentication failed',
          };
        }
      } else {
        return {
          success: false,
          error: 'Authentication cancelled',
        };
      }
    } catch (error) {
      console.error('Google sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async signOut(): Promise<void> {
    await ApiService.removeToken();
  }
}

export default new AuthService();
