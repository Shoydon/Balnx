"use client";

import dynamic from "next/dynamic";

const BalnxApp = dynamic(
  () => import("@/components/balnx-app").then((module) => module.BalnxApp),
  {
    ssr: false,
    loading: () => <AppShellSkeleton />,
  },
);

function AppShellSkeleton() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="h-16 border-b border-border/70" />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <div className="h-5 w-72 max-w-full animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-96 max-w-full animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-md bg-muted" />
          <div className="mt-6 h-36 animate-pulse rounded-2xl border border-border/80 bg-card" />
        </div>
      </main>
    </div>
  );
}

export default function Page() {
  return <BalnxApp />;
}
