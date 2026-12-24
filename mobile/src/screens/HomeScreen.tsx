import { RefreshScrollView as ScrollView } from '../components/PageRefresh';
import { Text } from '../components/AppText';
import { usePageEffect } from '../hooks/usePageEffect';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AccessibilityInfo,
  Image,
  ImageBackground,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useIsFocused, useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchProducts } from '../api';
import { useStore } from '../context/StoreContext';
import { useAppTheme } from '../context/ThemeContext';
import { AboutCard } from '../components/AboutCard';
import { HeaderActions } from '../components/HeaderActions';
import { resolveMediaUrl } from '../media';
import { formatMoney } from '../money';
import Icon from 'react-native-vector-icons/Ionicons';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { calculateProductPrice, getReferencePrice } from '../pricing';
import type { Product } from '../types';
import { isValidWhatsAppNumber, openWhatsApp } from '../whatsapp';

const heroArt = require('../assets/home-hero.jpg');
const logoMark = require('../assets/rm-logo.png');

type HomeNavTarget =
  | { kind: 'tab'; screen: keyof TabParamList }
  | { kind: 'stack'; screen: 'Contact' | 'Cart' }
  | { kind: 'whatsapp' };

type JourneyItem = {
  step: string;
  title: string;
  blurb: string;
  target: HomeNavTarget;
};

const JOURNEY: (JourneyItem & { icon: string })[] = [
  { step: '01', title: 'Choose', blurb: 'Browse accessories or start phone check / repair.', icon: 'flash-outline', target: { kind: 'tab', screen: 'Shop' } },
  { step: '02', title: 'Confirm', blurb: 'Checkout online or message us on WhatsApp.', icon: 'chatbubble-ellipses-outline', target: { kind: 'stack', screen: 'Cart' } },
  { step: '03', title: 'Receive', blurb: 'COD delivery, or doorstep repair at your address.', icon: 'bicycle-outline', target: { kind: 'tab', screen: 'Repairs' } },
];

const services = [
  { title: 'Phone condition score', description: 'Check your iPhone condition before you buy or sell.', action: 'Check my phone', screen: 'HealthCheck', art: require('../assets/feature-score.jpg') },
  { title: 'Doorstep iPhone repair', description: 'Book a technician to repair your iPhone at home.', action: 'Book a repair', screen: 'Repairs', art: require('../assets/feature-repair.jpg') },
] as const;

export function HomeScreen() {
  const navigation = useNavigation<
    CompositeNavigationProp<BottomTabNavigationProp<TabParamList, 'Home'>, NativeStackNavigationProp<RootStackParamList>>
  >();
  const { store, currency } = useStore();
  const { colors, isDark } = useAppTheme();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [featured, setFeatured] = useState<Product[]>([]);

  usePageEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    fetchProducts({ sortBy: 'newest' })
      .then(data => { if (active) setFeatured((data.products || []).slice(0, 4)); })
      .catch(() => { if (active) setLoadFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const heroTitle = store?.heroTitle || 'Protection and power for every iPhone.';
  const ctaLabel = store?.heroCtaLabel || 'Shop accessories';
  const slides = [
    { title: heroTitle, description: store?.description || 'Protection, chargers and accessories for your everyday iPhone setup.', action: ctaLabel, screen: 'Shop', art: heroArt },
    ...services,
    { title: 'Power up with USB-C.', description: 'Compact charging for your iPhone.', action: 'Shop chargers', screen: 'Shop', art: require('../assets/hero-adapter.jpg') },
    { title: 'Charge without the clutter.', description: 'Keep your iPhone ready with a clean magnetic charging setup.', action: 'Explore charging', screen: 'Shop', art: require('../assets/hero-wireless.jpg') },
  ] as const;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const focused = useIsFocused();
  const slide = slides[active];
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted && value) setPaused(true); });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setPaused);
    return () => { mounted = false; sub.remove(); };
  }, []);
  useEffect(() => {
    if (!focused || paused) return;
    const timer = setTimeout(() => setActive((active + 1) % slides.length), 5000);
    return () => clearTimeout(timer);
  }, [active, focused, paused, slides.length]);
  const openTarget = (target: HomeNavTarget) => {
    if (target.kind === 'tab') {
      navigation.navigate(target.screen);
      return;
    }
    if (target.kind === 'stack') {
      navigation.navigate(target.screen);
      return;
    }
    if (isValidWhatsAppNumber(store?.whatsappNumber)) {
      void openWhatsApp(store?.whatsappNumber, `Hello ${store?.name || 'RM Mobile Hub'}, I need help.`);
      return;
    }
    navigation.navigate('Contact');
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image source={logoMark} style={styles.logo} />
            <Text style={[styles.brandName, { color: colors.ink }]}>{store?.name || 'RM Mobile Hub'}</Text>
          </View>
          <HeaderActions onCart={() => navigation.navigate('Cart')} onAccount={() => navigation.navigate('Account')} />
        </View>

        {loading && <ActivityIndicator accessibilityLabel="Loading home" color={colors.accent} />}
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator>
          <View style={styles.hero}>
            <ImageBackground source={slide.art} style={styles.heroImage} resizeMode="cover" imageStyle={styles.heroImageArtwork} />
            <View style={styles.heroShade} />
            <View style={styles.heroCopy}>
              <Text style={styles.heroLabel}>{store?.name || 'RM Mobile Hub'}</Text>
              <Text style={styles.heroTitle} numberOfLines={2}>{slide.title}</Text>
              <Text style={styles.heroDescription} numberOfLines={2}>{slide.description}</Text>
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate(slide.screen)} style={[styles.primaryBtn, styles.heroButton, { backgroundColor: colors.accent }]}>
                <Text style={[styles.primaryText, styles.heroButtonText]}>{slide.action} →</Text>
              </Pressable>
            </View>
            <View style={styles.controls}>
              {slides.map((item, i) => (
                <Pressable key={item.art} accessibilityRole="button" accessibilityLabel={item.title}
                  accessibilityState={{ selected: active === i }} onPress={() => setActive(i)} style={styles.control}>
                  <View style={[styles.indicator, active === i && styles.current]} />
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>iPhone services</Text>
            {services.map(item => (
              <Pressable key={item.screen} accessibilityRole="button" onPress={() => navigation.navigate(item.screen)}>
                <View style={styles.service}>
                  <Image source={item.art} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
                  <View style={styles.serviceCopy}>
                    <Text style={styles.serviceTitle}>{item.title}</Text>
                    <Text style={styles.heroLabel}>{item.action} →</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                  Featured <Text style={[styles.accent, { color: colors.accentSoft }]}>essentials</Text>
                </Text>
              </View>
              <Pressable onPress={() => navigation.navigate('Shop')}>
                <Text style={[styles.link, { color: colors.accentSoft }]}>View all →</Text>
              </Pressable>
            </View>
            {featured.length === 0 ? (
              <Text style={[styles.empty, { color: colors.muted }]}>{loading ? 'Loading products…' : loadFailed ? 'Could not load products. Pull down to retry.' : 'No products yet.'}</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredRow}>
                {featured.map(product => {
                  const sale = calculateProductPrice(product.price, product.discount);
                  const compare = getReferencePrice(product.price, product.comparePrice, product.discount);
                  const thumb = resolveMediaUrl(product.thumbnail || product.images?.[0] || '');
                  return (
                    <Pressable
                      key={product.id}
                      style={[
                        styles.productCard,
                        { backgroundColor: colors.card, borderColor: colors.cardBorder },
                      ]}
                      onPress={() => navigation.navigate('Product', { productId: product.id })}>
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={[styles.productThumb, { backgroundColor: colors.bg }]} resizeMode="cover" />
                      ) : (
                        <View style={[styles.productThumb, { backgroundColor: isDark ? '#08182F' : '#E6F6FF' }]} />
                      )}
                      <Text style={[styles.productName, { color: colors.ink }]} numberOfLines={2}>
                        {product.name}
                      </Text>
                      <Text style={[styles.productPrice, { color: colors.accentSoft }]}>{formatMoney(sale, currency)}</Text>
                      {compare > sale ? (
                        <View style={styles.productCompareRow}>
                          <Text style={styles.productWas}>Was</Text>
                          <View style={styles.productCompare}>
                            <Text style={styles.productCompareText}>{formatMoney(compare, currency)}</Text>
                            <View pointerEvents="none" style={styles.productCompareStrike} />
                          </View>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          <View style={styles.section}>
            <AboutCard onShop={() => navigation.navigate('Shop')} onRepair={() => navigation.navigate('Repairs')} />
          </View>

          <View style={styles.section}>
            <Text style={[styles.kicker, { color: colors.accentSoft }]}>HOW IT WORKS</Text>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              Shop, check or repair —{' '}
              <Text style={[styles.accent, { color: colors.accentSoft }]}>simple steps.</Text>
            </Text>
            <Text style={[styles.sectionSub, { color: colors.muted }]}>
              Pick what you need, confirm online or on WhatsApp, and get help at your door.
            </Text>
            <View style={styles.journeyStack}>
              {JOURNEY.map(item => (
                <Pressable
                  key={item.title}
                  onPress={() => openTarget(item.target)}
                  style={[
                    styles.journeyCard,
                    { backgroundColor: colors.card, borderColor: colors.cardBorder },
                  ]}>
                  <Text style={[styles.journeyWatermark, { color: colors.accent }]}>{item.step}</Text>
                  <View style={[styles.journeyIcon, { backgroundColor: colors.accent }]}>
                    <Icon name={item.icon as 'flash-outline'} size={18} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.journeyTitle, { color: colors.ink }]}>{item.title}</Text>
                  <Text style={[styles.journeyBlurb, { color: colors.muted }]}>{item.blurb}</Text>
                  <Text style={[styles.journeyGo, { color: colors.accentSoft }]}>Continue →</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View
            style={[
              styles.section,
              styles.ctaCard,
              { backgroundColor: colors.card, borderColor: colors.cardBorder },
            ]}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              Shop or <Text style={[styles.accent, { color: colors.accentSoft }]}>book a repair</Text>
            </Text>
            <View style={styles.ctaRow}>
              <Pressable
                onPress={() => navigation.navigate('Shop')}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
                <Text style={styles.primaryText}>Shop</Text>
                <Text style={styles.arrow}>→</Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Repairs')}
                style={[
                  styles.secondaryBtn,
                  {
                    borderColor: colors.cardBorder,
                    backgroundColor: isDark ? 'rgba(8, 28, 58, 0.55)' : '#F0F9FF',
                  },
                ]}>
                <Text style={[styles.secondaryText, { color: colors.ink }]}>Repairs</Text>
                <Text style={[styles.arrowMuted, { color: colors.accentSoft }]}>→</Text>
              </Pressable>
              {isValidWhatsAppNumber(store?.whatsappNumber) ? (
                <Pressable
                  style={styles.ctaWhatsApp}
                  accessibilityRole="button"
                  accessibilityLabel="Chat on WhatsApp"
                  onPress={() =>
                    void openWhatsApp(
                      store?.whatsappNumber,
                      `Hello ${store?.name || 'RM Mobile Hub'}, I need help.`,
                    )
                  }>
                  <Icon name="logo-whatsapp" size={22} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#050E24' },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 4,
    marginBottom: 4,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 44, height: 44, borderRadius: 14 },
  brandName: { color: '#F4F8FF', fontSize: 17, fontWeight: '800' },
  scroll: { paddingBottom: 120 },
  // Keep every slide at one predictable mobile height; the old minHeight let
  // absolute artwork stretch into a very tall cropped banner on some devices.
  hero: { marginHorizontal: 16, height: 250, borderRadius: 22, overflow: 'hidden', backgroundColor: '#061D34', position: 'relative' },
  heroImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', backgroundColor: '#061D34' },
  heroImageArtwork: { resizeMode: 'cover' },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(4, 22, 43, 0.54)' },
  heroCopy: { position: 'absolute', top: '50%', right: 16, left: 16, transform: [{ translateY: -54 }], alignItems: 'flex-start', gap: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 24 },
  heroDescription: { color: '#E7F5FF', fontSize: 11, lineHeight: 15, maxWidth: 210 },
  heroButton: { marginTop: 2, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18 },
  heroButtonText: { fontSize: 12 },
  heroLabel: { color: '#87EAFF', fontSize: 13, fontWeight: '700' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingBottom: 8 },
  control: { flex: 1, maxWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  indicator: { width: 30, height: 4, borderRadius: 4, backgroundColor: '#537089' },
  current: { backgroundColor: '#75E6FF' },
  service: { aspectRatio: 2.2, justifyContent: 'center', borderRadius: 18, overflow: 'hidden', backgroundColor: '#061D34' },
  serviceCopy: { paddingLeft: 18, width: '58%', gap: 10 },
  serviceTitle: { color: '#fff', fontSize: 21, fontWeight: '800' },
  headline: { color: '#F7FBFF', fontSize: 23, fontWeight: '800', lineHeight: 29, letterSpacing: -0.4 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: '#2F7BFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 22,
    marginTop: 2,
  },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  arrow: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  arrowMuted: { color: '#9CC7FF', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(126, 200, 255, 0.45)',
    backgroundColor: 'rgba(8, 28, 58, 0.55)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 22,
  },
  secondaryText: { color: '#EAF3FF', fontWeight: '700', fontSize: 13 },
  section: { paddingHorizontal: 16, paddingTop: 22, gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  kicker: { color: '#4DA3FF', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  sectionTitle: { color: '#F7FBFF', fontSize: 20, fontWeight: '800', lineHeight: 26 },
  sectionSub: { fontSize: 13, lineHeight: 19, marginTop: -2, marginBottom: 4 },
  accent: { color: '#4DA3FF' },
  link: { color: '#8EC8FF', fontWeight: '700', marginTop: 4 },
  empty: { color: '#A8C0DA', fontSize: 13 },
  featuredRow: { gap: 12, paddingRight: 8 },
  productCard: {
    width: 160,
    borderRadius: 16,
    padding: 10,
    backgroundColor: 'rgba(10, 28, 56, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(126, 200, 255, 0.22)',
  },
  productThumb: { width: '100%', height: 110, borderRadius: 12, backgroundColor: '#F4FAFF' },
  productName: { color: '#F4F8FF', fontWeight: '700', fontSize: 13, marginTop: 8, minHeight: 34 },
  productPrice: { color: '#8EC8FF', fontWeight: '800', fontSize: 13, marginTop: 4 },
  productCompareRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  productCompare: { position: 'relative', paddingVertical: 1 },
  productCompareText: { color: '#7596BE', fontSize: 11 },
  productCompareStrike: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 8,
    height: 2,
    borderRadius: 99,
    backgroundColor: '#5F86B6',
  },
  productWas: { color: '#6B86A8', fontSize: 10, fontWeight: '700' },
  journeyStack: { gap: 12 },
  journeyCard: {
    position: 'relative',
    overflow: 'hidden',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  journeyWatermark: {
    position: 'absolute',
    top: 8,
    right: 12,
    fontSize: 42,
    fontWeight: '900',
    opacity: 0.16,
  },
  journeyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journeyTitle: { fontWeight: '800', fontSize: 17 },
  journeyBlurb: { fontSize: 13, lineHeight: 18 },
  journeyGo: { marginTop: 2, fontWeight: '800', fontSize: 13 },
  ctaCard: {
    marginHorizontal: 16,
    marginTop: 22,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  ctaWhatsApp: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25D366',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    marginTop: 2,
  },
});
