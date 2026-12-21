import { Alert, Image, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { Text } from './AppText';
import { useStore } from '../context/StoreContext';
import { resolveMediaUrl } from '../media';
import { isValidWhatsAppNumber, normalizeWhatsAppNumber, openWhatsApp } from '../whatsapp';

const aboutHeroFallback = require('../assets/about-hub-hero.png');

const SOCIAL_META: {
  key: 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'twitter' | 'website';
  label: string;
  icon: string;
}[] = [
  { key: 'instagram', label: 'Instagram', icon: 'logo-instagram' },
  { key: 'facebook', label: 'Facebook', icon: 'logo-facebook' },
  { key: 'tiktok', label: 'TikTok', icon: 'logo-tiktok' },
  { key: 'youtube', label: 'YouTube', icon: 'logo-youtube' },
  { key: 'twitter', label: 'X / Twitter', icon: 'logo-twitter' },
  { key: 'website', label: 'Website', icon: 'globe-outline' },
];

function openLink(url: string) {
  void Linking.openURL(url).catch(() => Alert.alert('Unable to open link', 'Please try again.'));
}

export function AboutCard({ onShop, onRepair }: { onShop: () => void; onRepair: () => void }) {
  const { store } = useStore();
  const image = resolveMediaUrl(store?.aboutImage || '');
  const name = store?.name || 'RM Mobile Hub';
  const phone = normalizeWhatsAppNumber(store?.contactPhone?.trim() || store?.whatsappNumber || '');
  const email = store?.contactEmail?.trim();
  const address = store?.contactAddress?.trim();
  const directions = () => {
    const destination = encodeURIComponent(address || '');
    const url = Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${destination}&dirflg=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
    Alert.alert('Directions to store', 'Open your maps app for directions?', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Continue', onPress: () => openLink(url) },
    ]);
  };
  const contacts = [
    { label: 'Call us', icon: 'call-outline', available: phone, press: () => openLink(`tel:+${phone}`) },
    { label: 'Email', icon: 'mail-outline', available: email, press: () => openLink(`mailto:${email}`) },
    { label: 'Directions', icon: 'location-outline', available: address, press: directions },
    { label: 'WhatsApp', icon: 'logo-whatsapp', available: isValidWhatsAppNumber(store?.whatsappNumber),
      press: () => void openWhatsApp(store?.whatsappNumber, `Hello ${name}, I would like to know more.`) },
  ].filter(item => item.available);
  const socials = SOCIAL_META.map(item => ({ ...item, url: store?.socialLinks?.[item.key]?.trim() || '' }))
    .filter(item => /^https?:\/\//i.test(item.url));

  return <View style={styles.card}>
    <Image source={image ? { uri: image } : aboutHeroFallback} style={styles.photo} resizeMode="cover" />
    <Text style={styles.label}>About {name}</Text>
    <Text style={styles.title}>{store?.aboutTitle || `Meet ${name}.`}</Text>
    <Text style={styles.description} numberOfLines={3}>{store?.aboutDescription || store?.description || 'Accessories, phone check and doorstep repair.'}</Text>
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" onPress={onShop} style={styles.link}><Text style={styles.text}>Shop accessories →</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={onRepair} style={styles.link}><Text style={styles.text}>Book repair →</Text></Pressable>
    </View>
    {contacts.length > 0 && <View style={styles.grid}>
      {contacts.map(item => <Pressable key={item.label} accessibilityRole="link" onPress={item.press} style={styles.contact}>
        <Icon name={item.icon} size={17} color="#87EAFF" />
        <Text style={styles.text}>{item.label}</Text>
      </Pressable>)}
    </View>}
    {socials.length > 0 && <View style={styles.socials}>
      {socials.map(item => <Pressable key={item.key} accessibilityRole="link" accessibilityLabel={item.label}
        onPress={() => openLink(item.url)} style={styles.social}>
        <Icon name={item.icon} size={21} color="#87EAFF" />
      </Pressable>)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  card: { minHeight: 290, backgroundColor: '#061D34', padding: 18, borderRadius: 20, overflow: 'hidden', gap: 8 },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', opacity: 0.34 },
  label: { color: '#87EAFF', fontWeight: '800', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: '#FFFFFF', fontSize: 23, lineHeight: 27, fontWeight: '800' },
  description: { color: '#DCEBF7', fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', columnGap: 16, flexWrap: 'wrap' },
  link: { minHeight: 44, justifyContent: 'center' },
  text: { color: 'white', fontWeight: '700', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  contact: { flexBasis: '47%', flexGrow: 1, minHeight: 46, flexDirection: 'row', gap: 7, alignItems: 'center',
    borderRadius: 12, borderWidth: 1, borderColor: '#FFFFFF36', backgroundColor: '#FFFFFF0F', paddingHorizontal: 10 },
  socials: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  social: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
