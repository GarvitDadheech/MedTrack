import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { AppState } from 'react-native';
import { Provider } from 'react-redux';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useNotifications } from '@/hooks/useNotifications';
import { store } from '@/store';
import Toast from 'react-native-toast-message';
import { toastConfig } from '@/components/ToastConfig';
import ApiService from '@/services/api';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  
  // Initialize notifications
  useNotifications();

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    const unsubscribe = ApiService.addAuthListener((authStatus) => {
      setIsAuthenticated(authStatus);
    });

    checkAuth();

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded && isAuthenticated !== null) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated === null) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inTabsGroup = segments[0] === '(tabs)';
    const allowedRoutes = ['add-medicine', 'medicine-details', 'dose-confirmation', 'modal'];
    const isAllowedRoute = segments[0] && allowedRoutes.includes(segments[0]);

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && !inTabsGroup && !isAllowedRoute && !inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, segments]);

  // Re-check auth when app comes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkAuth();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Re-check auth when segments change (navigation events)
  // But debounce it to avoid too many checks
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      checkAuth();
    }, 100);
    return () => clearTimeout(timeoutId);
  }, [segments]);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('@medtrack:token');
      
      if (!token) {
        setIsAuthenticated(false);
        return;
      }

      // Verify token by calling API
      try {
        const response = await ApiService.getCurrentUser();
        if (response.success && response.data) {
          setIsAuthenticated(true);
        } else {
          // User not found or invalid token
          await AsyncStorage.removeItem('@medtrack:token');
          setIsAuthenticated(false);
        }
      } catch (error) {
        // API call failed - token is invalid or user doesn't exist
        await AsyncStorage.removeItem('@medtrack:token');
        setIsAuthenticated(false);
      }
    } catch (error) {
      setIsAuthenticated(false);
    }
  };

  if (!fontsLoaded || isAuthenticated === null) {
    return null;
  }

  const theme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <Provider store={store}>
      <ThemeProvider value={theme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-medicine" />
          <Stack.Screen name="medicine-details" />
          <Stack.Screen name="dose-confirmation" />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
      <Toast config={toastConfig} />
    </Provider>
  );
}
