import Image from 'next/image';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  return (
    <main className="sc-app-bg flex min-h-screen items-center justify-center px-4 py-12 pt-safe pb-safe">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/logo-social-core.png"
            alt="Social Core"
            width={220}
            height={48}
            priority
            className="h-10 w-auto sm:h-12"
          />
          <h1 className="mt-7 text-2xl font-semibold tracking-tightish text-brand-navy sm:text-3xl">
            Admin Social Core
          </h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-brand-accent/85">
            Alleen toegankelijk voor platformbeheerders.
          </p>
        </div>
        <div className="sc-surface p-5 sm:p-6">
          <LoginForm nextPath={searchParams.next} error={searchParams.error} />
        </div>
      </div>
    </main>
  );
}
