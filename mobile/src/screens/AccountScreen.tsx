import { RefreshScrollView as ScrollView } from '../components/PageRefresh';
import { CustomerHistory } from '../components/CustomerHistory';
import { Text } from '../components/AppText';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { accountReturn, ensureCustomerLogin } from '../ensureCustomerLogin';
import type { RootStackParamList } from '../navigation/types';
import { Card, Muted, PrimaryButton, ScreenWrap, SecondaryButton, Title } from '../ui';
import { APP_VERSION } from '../appVersion';
import { checkForOtaUpdate, getOtaUpdateStatus } from '../ota';
import { useEffect, useState } from 'react';

export function AccountScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { customer, logout } = useAuth();
  const { colors } = useAppTheme();
  const [checking, setChecking] = useState(false);
  const [updateText, setUpdateText] = useState('');
  useEffect(() => { void getOtaUpdateStatus().then(status => setUpdateText(status.available ? `Update ${status.latest} available` : 'You have the latest version')); }, []);
  const checkUpdate = async () => {
    if (checking) return;
    setChecking(true);
    setUpdateText('Checking for updates…');
    const status = await getOtaUpdateStatus();
    if (!status.available) setUpdateText('You have the latest version');
    else {
      const installed = await checkForOtaUpdate();
      if (installed) {
        setUpdateText(`Update ${status.latest} downloaded. Applying now…`);
        Alert.alert('Update ready', 'The latest update was downloaded. The app will restart to apply it.');
      } else {
        setUpdateText('Update could not be downloaded. Please try again.');
      }
    }
    setChecking(false);
  };
  return <ScreenWrap><ScrollView contentContainerStyle={styles.pad}>

    <Card>
      <Title>{customer?.name || 'Welcome'}</Title>
      {customer ? <Muted>{customer.email}</Muted> : <Muted>Login to manage your account.</Muted>}
    </Card>
    {customer ? <>
      <PrimaryButton label="Check phone score" onPress={() => navigation.navigate('Tabs', { screen: 'HealthCheck' })} />
      <SecondaryButton label="Book a repair" onPress={() => navigation.navigate('Repair')} />
      <CustomerHistory key={customer.email} />
    </> : null}
    <Card>
      <Text style={[styles.label, { color: colors.ink }]}>App version {APP_VERSION}</Text>
      <Muted>{updateText || 'Checking update status…'}</Muted>
      <View style={styles.updateButton}>
        {checking ? <ActivityIndicator color={colors.accent} /> : <SecondaryButton label="Check for updates" onPress={() => void checkUpdate()} />}
      </View>
    </Card>
    {customer ? <SecondaryButton label="Logout" onPress={() => void logout()} /> :
      <PrimaryButton label="Login / Register" onPress={() => ensureCustomerLogin(customer, navigation, accountReturn())} />}
  </ScrollView></ScreenWrap>;
}
const styles = StyleSheet.create({
  pad: { padding: 20, gap: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 16, fontWeight: '700' },
  updateButton: { marginTop: 10 },
});
