import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-background overflow-hidden">
      {/* Decorative soft circles in top-right corner on laptop screens (hidden on phones) */}
      <div className="hidden lg:block pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="hidden lg:block pointer-events-none absolute top-32 right-32 h-64 w-64 rounded-full bg-primary/10 blur-2xl" />

      {/* Auth Content */}
      <div className="relative z-10 w-full flex justify-center">
        {children}
      </div>
    </div>
  );
}

