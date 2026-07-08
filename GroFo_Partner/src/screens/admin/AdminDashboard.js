import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';

const AdminDashboard = () => {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
    >
      <Text style={styles.text}>Admin Overview</Text>
      <View style={styles.placeholder}>
        <Text>Analytics and stats will appear here.</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 24, alignItems: 'center' },
  text: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  placeholder: { padding: 40, backgroundColor: Colors.white, borderRadius: 20, width: '100%', alignItems: 'center' }
});

export default AdminDashboard;
