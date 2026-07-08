import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';

const AdminApprovals = () => {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
    >
      <Text style={styles.text}>Pending Approvals</Text>
      <View style={styles.placeholder}>
        <Text>Farmer and Store applications will appear here.</Text>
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

export default AdminApprovals;
