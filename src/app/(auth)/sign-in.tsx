import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';

export default function SignIn() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Sign in</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.colors.bg },
  title: { fontSize: tokens.font.title, fontWeight: '700', color: tokens.colors.text },
});
