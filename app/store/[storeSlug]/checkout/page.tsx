'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/components/store/CartProvider';
import { calculateDeliveryFee } from '@/lib/pricing';
import { storefrontPath } from '@/lib/storefront-paths';
import { formatMoney } from '@/lib/currency';
import { emailValidationMessage, phoneValidationMessage } from '@/lib/validation';
import { COUNTRIES, DEFAULT_COUNTRY, getCountry } from '@/lib/countries';

type Coupon = { code: string; type: 'percentage' | 'fixed'; value: number; minOrderAmount: number };
type DeliverySettings = { deliveryFee?: number; freeDeliveryThreshold?: number; currency?: string };

export default function CheckoutPage({ params }: { params: { storeSlug: string } }) {
  const { items, subtotal, clear, currency } = useCart();
  const router = useRouter();
  const [settings, setSettings] = useState<DeliverySettings>({});
  const [form, setForm] = useState({ name: '', phone: '+92 ', email: '', address: '', city: '', country: DEFAULT_COUNTRY, notes: '' });
  const [couponInput, setCouponInput] = useState(''); const [coupon, setCoupon] = useState<Coupon | null>(null); const [couponError, setCouponError] = useState(''); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);

  useEffect(() => { fetch(`/api/store/${params.storeSlug}`).then(response => response.ok ? response.json() : null).then(data => { if (data?.store) setSettings(data.store); }).catch(() => undefined); }, [params.storeSlug]);
  useEffect(() => {
    fetch('/api/customer/me', { credentials: 'same-origin' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const customer = data?.customer;
        if (!customer) return;
        setForm((prev) => ({
          ...prev,
          name: prev.name || customer.name || '',
          email: prev.email || customer.email || '',
          // Do not reuse a saved/test number for a new delivery order.
          phone: prev.phone,
        }));
      })
      .catch(() => undefined);
  }, []);
  const productDiscount = useMemo(() => items.reduce((total, item) => total + (Math.max(item.price, item.originalPrice ?? item.price) - item.price) * item.qty, 0), [items]);
  const discount = coupon && subtotal >= coupon.minOrderAmount ? Math.min(coupon.type === 'percentage' ? subtotal * coupon.value / 100 : coupon.value, subtotal) : 0;
  const amountAfterCoupon = subtotal - discount;
  const deliveryFee = calculateDeliveryFee(settings.deliveryFee, settings.freeDeliveryThreshold, amountAfterCoupon);
  const freeDeliveryThreshold = Math.max(0, Number(settings.freeDeliveryThreshold) || 0);
  const amountToFreeDelivery = freeDeliveryThreshold > 0 ? Math.max(0, freeDeliveryThreshold - amountAfterCoupon) : 0;
  const total = amountAfterCoupon + deliveryFee;
  const money = (amount: number) => formatMoney(amount, settings.currency || currency);
  const phoneIsPrefixOnly = /^\+\d{1,3}\s*$/.test(form.phone.trim());
  const phoneError = phoneIsPrefixOnly ? null : phoneValidationMessage(form.phone, true);
  const selectedCountry = getCountry(form.country);
  const phonePlaceholder = `${selectedCountry.dialCode} phone number`;
  const phoneHint = `${selectedCountry.name}: use ${selectedCountry.dialCode}`;
  const countryPhoneError = form.phone && !phoneIsPrefixOnly && !selectedCountry.phonePattern.test(form.phone.trim())
    ? `Enter a valid ${selectedCountry.name} number starting with ${selectedCountry.dialCode}`
    : null;
  const emailError = emailValidationMessage(form.email);
  const requiredFieldsComplete =
    [form.name, form.address, form.city, form.country].every(value => value.trim().length > 0) &&
    !phoneError && !countryPhoneError && !phoneIsPrefixOnly &&
    !emailError;

  const change = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { if (!saving) setForm({ ...form, [event.target.name]: event.target.value }); };
  const applyCoupon = async () => { if (saving) return; setCouponError(''); setCoupon(null); const response = await fetch(`/api/store/${params.storeSlug}/discounts/${encodeURIComponent(couponInput.trim())}`); const data = await response.json(); if (!response.ok) { setCouponError(data.error ?? 'Could not apply coupon'); return; } if (subtotal < data.discount.minOrderAmount) { setCouponError(`This code requires a ${money(data.discount.minOrderAmount)} minimum order.`); return; } setCoupon(data.discount); };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !items.length) return;
    if (form.name.trim().length < 2) { setError('Enter your full name'); return; }
    if (phoneError || countryPhoneError) { setError(phoneError || countryPhoneError || 'Enter a valid phone number'); return; }
    if (emailError) { setError(emailError); return; }
    if (!requiredFieldsComplete) { setError('Complete the required delivery details first.'); return; }
    setSaving(true);
    setError('');
    let data;
    try {
      const response = await fetch(`/api/store/${params.storeSlug}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer: form, items, couponCode: coupon?.code }),
      });
      data = await response.json();
      if (!response.ok || !data?.order) {
        setError(data?.error || 'Could not confirm your order. Check your order history before retrying.');
        setSaving(false);
        return;
      }
    } catch {
      setError('Connection lost. Check your order history before trying again.');
      setSaving(false);
      return;
    }
    clear();
    sessionStorage.setItem(`shopsaas-order-${params.storeSlug}`, JSON.stringify({ ...data.order, whatsappNumber: data.whatsappNumber, storeName: data.storeName, currency: data.currency || currency }));
    router.push(storefrontPath(params.storeSlug, 'order-confirmed'));
  };

  if (!items.length) return <main className="store-section empty-state"><h2>Your cart is empty</h2><Link className="btn btn-primary mt-4" href={storefrontPath(params.storeSlug, 'products')}>Browse products</Link></main>;
  return <main className="store-section"><div className="page-header"><div><h1 className="page-title">Checkout</h1><p className="page-subtitle">Complete your delivery details.</p></div></div><form className={`checkout-grid${saving ? ' is-processing' : ''}`} onSubmit={submit}><section className="glass-card form-panel"><h2>Delivery details</h2><div className="grid-2"><label className="form-group"><span className="form-label">Full name *</span><input className={`form-input${!form.name ? ' is-required-pending' : ''}`} name="name" required disabled={saving} value={form.name} onChange={change}/></label><label className="form-group"><span className="form-label">Phone number *</span><input className={`form-input${phoneError || countryPhoneError ? ' is-required-pending' : ''}`} name="phone" required disabled={saving} value={form.phone} onChange={change} inputMode="tel" placeholder={phonePlaceholder}/><small className="form-hint">{form.phone && (phoneError || countryPhoneError) ? (phoneError || countryPhoneError) : phoneHint}</small></label></div><label className="form-group"><span className="form-label">Email *</span><input className={`form-input${emailError ? ' is-required-pending' : ''}`} type="email" name="email" required disabled={saving} value={form.email} onChange={change} placeholder="you@email.com"/><small className="form-hint">{form.email && emailError ? emailError : ''}</small></label><label className="form-group"><span className="form-label">Delivery address *</span><input className={`form-input${!form.address ? ' is-required-pending' : ''}`} name="address" required disabled={saving} value={form.address} onChange={change}/></label><div className="grid-2"><label className="form-group"><span className="form-label">City *</span><select className="form-input" required disabled={saving} value={form.city} onChange={event => setForm({ ...form, city: event.target.value })}><option value="">Select city</option>{selectedCountry.cities.map(city => <option key={city} value={city}>{city}</option>)}</select></label><label className="form-group"><span className="form-label">Country *</span><select className="form-input" required disabled={saving} value={form.country} onChange={event => setForm({ ...form, country: event.target.value, city: '', phone: '' })}>{COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.name} ({country.dialCode})</option>)}</select></label></div><label className="form-group"><span className="form-label">Order notes</span><textarea className="form-input form-textarea" name="notes" disabled={saving} value={form.notes} onChange={change}/></label><div className="payment-note"><strong>Cash on delivery</strong><span>Pay when your order arrives.</span></div>{error && <p className="form-error">{error}</p>}</section><aside className="order-summary"><h2>Your order</h2>{items.map((item, index) => <div className="order-summary-row" key={index}><span>{item.productName} × {item.qty}</span><span>{money(item.price * item.qty)}</span></div>)}<div className="coupon-row"><input className="form-input" placeholder="Coupon code" disabled={saving} value={couponInput} onChange={event => setCouponInput(event.target.value.toUpperCase())}/><button className="btn btn-secondary btn-sm" type="button" disabled={saving} onClick={applyCoupon}>Apply</button></div>{couponError && <p className="form-error">{couponError}</p>}{productDiscount > 0 && <div className="order-summary-row text-success"><span>Product discount</span><span>−{money(productDiscount)}</span></div>}{coupon && <div className="order-summary-row text-success"><span>Coupon {coupon.code}</span><span>−{money(discount)}</span></div>}<div className="order-summary-row"><span>Products after discounts</span><span>{money(amountAfterCoupon)}</span></div><div className="order-summary-row"><span>Delivery</span><span className={deliveryFee === 0 ? 'text-success' : ''}>{deliveryFee === 0 ? 'Free' : money(deliveryFee)}</span></div>{deliveryFee === 0 ? <p className="payment-note"><strong>🎁 Free delivery gift</strong><span>Your delivery is on us.</span></p> : amountToFreeDelivery > 0 ? <p className="payment-note"><strong>Free delivery offer</strong><span>Add {money(amountToFreeDelivery)} more to unlock free delivery.</span></p> : null}<div className="order-summary-row total"><span>Total</span><span className="amount">{money(total)}</span></div><span className={`checkout-submit-wrap${!requiredFieldsComplete || saving ? ' is-disabled is-required-pending' : ''}`} data-tooltip={saving ? 'Please wait while we confirm your order.' : 'Complete the required delivery details first.'}><button className="btn btn-primary w-full mt-4" disabled={!requiredFieldsComplete || saving}>{saving ? 'Confirming…' : 'Confirm order'}</button></span></aside></form></main>;
}
