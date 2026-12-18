"use client";

import { SiteNavbar } from "@/components/site-navbar";

export function AppShell({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen font-sans">
      <SiteNavbar name={name} />
      <main className="mx-auto w-full pt-20 lg:w-[1040px]">{children}</main>
    </div>
  );
}
