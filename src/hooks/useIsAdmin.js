import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function useIsAdmin() {
  const [state, setState] = useState({ loading: true, isAdmin: false });

  useEffect(() => {
    let active = true;
    base44.functions
      .invoke('checkAdmin', {})
      .then((response) => {
        if (!active) return;
        setState({ loading: false, isAdmin: Boolean(response?.data?.isAdmin) });
      })
      .catch(() => {
        if (active) setState({ loading: false, isAdmin: false });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
