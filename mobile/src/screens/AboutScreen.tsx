import { RefreshScrollView as ScrollView } from '../components/PageRefresh';
import { Text } from '../components/AppText';
import {
  Image,
  Pressable,

  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AboutCard } from '../components/AboutCard';
import { HeaderActions } from '../components/HeaderActions';
import { useStore } from '../context/StoreContext';
import { useAppTheme } from '../context/ThemeContext';
import type { RootStackParamList, TabParamList } from '../navigation/types';

const logoMark = require('../assets/rm-logo.png');
export function AboutScreen() {
  const navigation = useNavigation<
    CompositeNavigationProp<BottomTabNavigationProp<TabParamList, 'About'>, NativeStackNavigationProp<RootStackParamList>>
  >();
  const { store } = useStore();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.page, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image source={logoMark} style={styles.headerLogo} />
            <Text style={[styles.brandName, { color: colors.ink }]}>{store?.name || 'RM Mobile Hub'}</Text>
          </View>
          <HeaderActions onCart={() => navigation.navigate('Cart')} onAccount={() => navigation.navigate('Account')} />
        </View>

        <ScrollView contentContainerStyle={styles.pad} showsVerticalScrollIndicator>
          <AboutCard onShop={() => navigation.navigate('Shop')} onRepair={() => navigation.navigate('Repairs')} />
          <Pressable onPress={() => navigation.navigate('Contact')} style={[styles.btn, { backgroundColor: colors.accent }]}>
            <Text style={styles.btnText}>Direct support →</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 4,
    marginBottom: 6,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  headerLogo: { width: 42, height: 42, borderRadius: 13 },
  brandName: { fontSize: 16, fontWeight: '800' },
  pad: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 104, gap: 16 },
  btn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
