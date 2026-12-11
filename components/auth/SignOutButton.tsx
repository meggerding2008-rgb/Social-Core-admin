'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="min-h-[40px] shrink-0 rounded-[12px] border border-brand-navy/15 bg-brand-navy px-3.5 py-2 text-sm font-medium text-brand-white transition hover:bg-brand-accent disabled:opacity-60 sm:px-4"
    >
      {pending ? 'Uitloggen…' : 'Uitloggen'}
    </button>
  );
}
