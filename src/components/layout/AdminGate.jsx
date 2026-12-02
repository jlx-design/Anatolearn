import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import useIsAdmin from '@/hooks/useIsAdmin';
import { Button } from '@/components/ui/button';
import AdminTwoStep from '@/components/layout/AdminTwoStep';

export default function AdminGate({ children }) {
  const { loading, isAdmin, mfaRequired, recheck } = useIsAdmin();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (mfaRequired) {
    // The administrator account, but this sign-in has not passed the second step yet.
    return <AdminTwoStep onVerified={() => window.location.reload()} />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full border border-border bg-card">
          <ShieldAlert className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="eyebrow">Restricted</p>
        <h1 className="mt-2 text-xl font-semibold">Administrator access only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This area is restricted to the platform's administrator account. Access is verified on the server on every request.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">Return to study</Link>
        </Button>
      </div>
    );
  }

  return children;
}
