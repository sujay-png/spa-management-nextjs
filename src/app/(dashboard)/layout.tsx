import { AppShell } from '@/components/layout/app-shell';
import { ErrorAlertProvider } from '@/components/shared/error-alert-provider';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ErrorAlertProvider>
      <AppShell>{children}</AppShell>
    </ErrorAlertProvider>
  );
}
