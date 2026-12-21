import { useState } from 'react';
import { RefreshScrollView as ScrollView } from '../components/PageRefresh';
import { fetchCustomerHistory } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePageEffect } from '../hooks/usePageEffect';
import { Card, ErrorText, LoadingBlock, Muted, ScreenWrap, Title } from '../ui';

type Update = { reference: string; status: string; at: string; note?: string };

function StatusFeed() {
  const [updates, setUpdates] = useState<Update[] | null>(null);
  const [error, setError] = useState('');
  usePageEffect(() => {
    let active = true;
    setError('');
    fetchCustomerHistory()
      .then(({ orders, repairs }) => {
        if (!active) return;
        const entries = [...orders, ...repairs].flatMap(item => {
          const reference = 'orderNumber' in item ? item.orderNumber : item.bookingNumber;
          const changes = item.statusUpdates?.length
            ? item.statusUpdates
            : [{ status: item.status, at: item.createdAt }];
          return changes.map(change => ({ ...change, reference }));
        });
        setUpdates(entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)));
      })
      .catch(() => { if (active) setError('Could not load updates. Pull down to retry.'); });
    return () => { active = false; };
  }, []);
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!updates) return <LoadingBlock />;
  if (!updates.length) return <Muted>No order or repair updates yet.</Muted>;
  return <>{updates.map(({ reference, at, status, note }, index) => (
    <Card key={reference + at + index}>
      <Title>{reference} · {status}</Title>
      {note ? <Muted>{note}</Muted> : null}
      <Muted>{new Date(at).toLocaleString()}</Muted>
    </Card>
  ))}</>;
}

export function NotificationsScreen() {
  const { customer } = useAuth();
  return <ScreenWrap>
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
      {customer ? <StatusFeed key={customer.email} /> : <Muted>Sign in from My profile to see order and repair updates.</Muted>}
    </ScrollView>
  </ScreenWrap>;
}
