import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import BottomNav from '../components/BottomNav';

export default function IngredientsScreen({ navigation }) {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState('ingredients');

  const handleTabPress = (tabId) => {
    setActiveTab(tabId);
    const routes = { planner: 'Diet', cart: 'Cart', dishes: 'Dishes', ingredients: 'Ingredients', home: 'Dashboard' };
    if (routes[tabId]) navigation.navigate(routes[tabId]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Ingredients</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Coming soon</Text>
      </View>
      <BottomNav activeTab={activeTab} onTabPress={handleTabPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16 },
});
