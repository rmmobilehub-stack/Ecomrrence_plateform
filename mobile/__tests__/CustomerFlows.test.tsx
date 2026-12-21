import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { CheckoutScreen } from '../src/screens/CheckoutScreen';
import { RepairScreen } from '../src/screens/RepairScreen';
import { PhoneCheckScreen } from '../src/screens/PhoneCheckScreen';
import { PhoneScoreCard } from '../src/components/PhoneScoreCard';
import { SelectField } from '../src/components/SelectField';
import { Field, PrimaryButton } from '../src/ui';
import { createRepairBooking, placeOrder } from '../src/api';

const mockReplace = jest.fn();
const mockClear = jest.fn();
const mockCustomer = { name: 'Test Customer', email: 'test@example.com', phone: '+923001234567' };

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('../src/components/KeyboardScrollView', () => ({ KeyboardScrollView: require('react-native').ScrollView }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ customer: mockCustomer }) }));
jest.mock('../src/context/ThemeContext', () => ({ useAppTheme: () => ({ colors: require('../src/theme').lightColors }) }));
jest.mock('../src/context/StoreContext', () => ({ useStore: () => ({ store: { deliveryFee: 250 }, currency: 'PKR' }) }));
jest.mock('../src/context/CartContext', () => ({ useCart: () => ({
  items: [{ productId: 'adapter', productName: 'Adapter', price: 3999, qty: 1 }],
  subtotal: 3999, clear: mockClear,
}) }));
jest.mock('../src/api', () => ({
  fetchRepairCatalog: async () => ({
    models: [{ id: '13', name: 'iPhone 13', colors: [{ id: 'blue', name: 'Blue' }] }],
    issues: [{ id: 'screen', name: 'Screen' }], simOptions: [{ id: 'sim', name: 'SIM' }],
  }),
  fetchDeviceEstimate: async () => ({ estimate: {
    score: 85, scoreLabel: 'Good', marketValueMinPkr: 95000, marketValueMaxPkr: 115000,
    suggestions: [], buySuggestions: [],
  } }),
  createRepairBooking: jest.fn(async () => ({ booking: { bookingNumber: 'TEST-R' } })),
  placeOrder: jest.fn(async () => ({ order: { orderNumber: 'TEST-O', total: 4249 } })),
}));

let tree: ReactTestRenderer;
async function render(screen: React.ReactElement) {
  await act(async () => { tree = create(screen); });
}
async function input(label: string, value: string) {
  await act(async () => {
    const field = tree.root.findAllByType(Field).find(item => item.props.label === label);
    if (field) field.props.onChangeText(value);
    else tree.root.findAllByType(SelectField).find(item => item.props.label === label)!.props.onChange(value);
  });
}
async function press(label: string) {
  const button = tree.root.findAllByType(PrimaryButton).find(item => item.props.label === label)!;
  expect(button.props.disabled).not.toBe(true);
  await act(async () => { await button.props.onPress(); });
}
afterEach(async () => {
  await act(async () => { tree?.unmount(); });
  jest.clearAllMocks();
});

test('phone check shows the returned score for the chosen model', async () => {
  await render(<PhoneCheckScreen />);
  await input('iPhone model', '13');
  const start = tree.root.findAll(node => typeof node.props.onPress === 'function' &&
    node.findAll(child => child.props.children === 'Start phone check').length > 0)[0];
  await act(async () => { start.props.onPress(); });
  await press('Get score & market worth');
  expect(tree.root.findByType(PhoneScoreCard).props.estimate.score).toBe(85);
});

test('repair is submitted only after reviewing the estimate and address', async () => {
  await render(<RepairScreen />);
  await input('Brand', 'apple');
  await input('Model', '13');
  await input('Colour', 'blue');
  await input('SIM', 'sim');
  await input('Issue', 'screen');
  await press('Get score & market worth');
  await press('I understand — continue');
  await input('Address *', 'Example address');
  await input('City *', 'Lahore');
  await press('Review & confirm booking');
  expect(createRepairBooking).not.toHaveBeenCalled();
  await press('Confirm booking');
  expect(createRepairBooking).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith('RepairDone', { bookingNumber: 'TEST-R' });
});

test('checkout keeps cart on failure and confirms the retry', async () => {
  jest.mocked(placeOrder).mockRejectedValueOnce(new Error('Offline'));
  await render(<CheckoutScreen />);
  await input('Phone *', mockCustomer.phone);
  await input('Address *', 'Example address');
  await input('City *', 'Lahore');
  await input('Country *', 'PK');
  await press('Confirm order');
  expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({
    customer: expect.objectContaining({ country: 'PK', city: 'Lahore', phone: mockCustomer.phone }),
  }));
  expect(mockClear).not.toHaveBeenCalled();
  await press('Confirm order');
  expect(mockClear).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith('OrderConfirmed', {
    order: expect.objectContaining({ orderNumber: 'TEST-O', total: 4249 }),
  });
});
