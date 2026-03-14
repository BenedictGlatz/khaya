import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import Button from '../components/Button';

export default function WelcomeScreen({ navigation }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.primary }]}>Fit Fuel</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Nutrition Planner</Text>
      <View style={styles.buttons}>
        <Button title="Get Started" onPress={() => navigation.navigate('ProfileSetup')} />
        <Button title="Login" variant="outline" onPress={() => navigation.navigate('Dashboard')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 36, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 18, marginBottom: 40 },
  buttons: { width: '100%', gap: 12 },
});
