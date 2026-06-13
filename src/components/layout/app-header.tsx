"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { SidebarNavList } from "./app-sidebar";
import { Logo } from "./logo";
import { titleFor } from "./nav";
import { ImportDialog } from "@/components/transactions/import-dialog";

export function AppHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const title = titleFor(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 px-4 backdrop-blur-xl md:px-6">
      <div className="absolute inset-0 -z-10 border-b border-white/5 bg-background/30" />

      {/* mobile menu */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[260px] glass-strong border-white/10 p-4">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="px-1 pb-4">
            <Logo />
          </div>
          <SidebarNavList onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h1>
      </div>

      <ImportDialog />
    </header>
  );
}
