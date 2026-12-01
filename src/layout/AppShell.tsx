import React from 'react';

export const AppShell: React.FC<{
  children: React.ReactNode;
  bottomNav?: React.ReactNode;
}> = ({ children, bottomNav }) => (
  <div className="min-h-dvh w-full bg-[#F3F1EA]/70 sm:py-0">
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-cream sm:border-x sm:border-border/80">
      <main className="flex-1 pb-24">{children}</main>
      {bottomNav}
    </div>
  </div>
);
