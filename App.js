import './src/i18n/i18n';
import React, { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View, ActivityIndicator, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import AppNavigator from './src/navigation/AppNavigator';
import { ThemeProvider } from './src/theme/ThemeContext';
import { initDatabase } from './src/utils/database';
import { createLogger } from './src/utils/logger';

const logger = createLogger('App');

export default function App() {
  const { t } = useTranslation();
  const [isDbReady, setIsDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    const initDb = async () => {
      try {
        await initDatabase();
        setIsDbReady(true);
      } catch (error) {
        logger.error('Database initialization failed:', error);
        setDbError(error.message);
      }
    };

    initDb();
  }, []);

  // Show loading while database initializes
  if (!isDbReady) {
    return (
      <View style={styles.loadingContainer}>
        {dbError ? (
          <Text style={styles.errorText}>{t('app.databaseError', { error: dbError })}</Text>
        ) : (
          <>
            <ActivityIndicator size="large" color="#ADFF2F" />
            <Text style={styles.loadingText}>{t('app.initializing')}</Text>
          </>
        )}
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F0F',
  },
  loadingText: {
    marginTop: 16,
    color: '#ADFF2F',
    fontSize: 16,
  },
  errorText: {
    color: '#FF5252',
    fontSize: 16,
    textAlign: 'center',
    padding: 20,
  },
});
