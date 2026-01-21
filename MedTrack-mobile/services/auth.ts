import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import ApiService from './api';

class AuthService {
  private webClientId: string;
  private androidClientId: string;

  constructor() {
    this.webClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
    this.androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '';
    
    // Configure Google Sign-In
    // For Android, we need webClientId for server-side token verification
    GoogleSignin.configure({
      webClientId: this.webClientId, // Required for getting ID token
      offlineAccess: false,
      forceCodeForRefreshToken: false,
    });
  }

  async signInWithGoogle(): Promise<{
    success: boolean;
    user?: { id: string; email: string; name: string };
    token?: string;
    error?: string;
  }> {
    try {
      // Check if Google Play Services are available
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

      // Sign in - this will show account picker if not already signed in
      // or use existing account if already signed in
      const signInResult = await GoogleSignin.signIn();
      
      if (!signInResult) {
        return {
          success: false,
          error: 'Sign in was cancelled',
        };
      }

      // Get tokens after sign in
      // Retry a few times if token is not immediately available
      let idToken: string | null = null;
      let retries = 3;
      
      while (!idToken && retries > 0) {
        try {
          const tokens = await GoogleSignin.getTokens();
          idToken = tokens.idToken || null;
          if (idToken) break;
        } catch {
          // Token not available yet, wait a bit and retry
        }
        
        if (!idToken) {
          await new Promise((resolve) => setTimeout(resolve, 200));
          retries--;
        }
      }

      if (!idToken) {
        return {
          success: false,
          error: 'No ID token received from Google. Please try again.',
        };
      }

      // Send ID token to backend
      const apiResponse = await ApiService.googleLogin(idToken);

      if (apiResponse.success) {
        return {
          success: true,
          user: apiResponse.data.user,
          token: apiResponse.data.token,
        };
      } else {
        return {
          success: false,
          error: 'Backend authentication failed',
        };
      }
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return {
          success: false,
          error: 'Sign in was cancelled',
        };
      } else if (error.code === statusCodes.IN_PROGRESS) {
        return {
          success: false,
          error: 'Sign in already in progress',
        };
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          success: false,
          error: 'Google Play Services not available',
        };
      } else {
        return {
          success: false,
          error: error.message || 'Sign in failed',
        };
      }
    }
  }

  async signOut(): Promise<void> {
    try {
      await GoogleSignin.revokeAccess();
      await GoogleSignin.signOut();
      await ApiService.removeToken();
    } catch {
      // Still remove token from storage even if Google sign out fails
      await ApiService.removeToken();
    }
  }

  async getCurrentUser() {
    try {
      const currentUser = await GoogleSignin.getCurrentUser();
      return currentUser;
    } catch {
      return null;
    }
  }
}

export default new AuthService();
