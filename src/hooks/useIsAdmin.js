import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function useIsAdmin() {
  const [state, setState] = useState({ loading: true, isAdmin: false, mfaRequired: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    base44.functions
      .invoke('checkAdmin', {})
      .then((response) => {
        if (!active) return;
        setState({ loading: false, isAdmin: Boolean(response?.data?.isAdmin), mfaRequired: Boolean(response?.data?.mfaRequired) });
      })
      .catch(() => {
        if (active) setState({ loading: false, isAdmin: false, mfaRequired: false });
      });
    return () => {
      active = false;
    };
  }, [tick]);

  return { ...state, recheck: () => setTick((n) => n + 1) };
}
