import { Link, useRouterState } from "@tanstack/react-router";
import {
  BellRing,
  BookOpenText,
  Compass,
  LayoutDashboard,
  Mic,
  MoreVertical,
  Package,
  RotateCcw,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import { DemoGuide } from "@/components/DemoGuide";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useKhata } from "@/lib/khata-store";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/" as const, label: "Overview", short: "Home", icon: LayoutDashboard },
  { to: "/voice" as const, label: "Voice Khata", short: "Voice", icon: Mic },
  { to: "/ledger" as const, label: "Payment Ledger", short: "Ledger", icon: BookOpenText },
  { to: "/customers" as const, label: "Customers", short: "People", icon: Users },
  { to: "/inventory" as const, label: "Inventory", short: "Stock", icon: Package },
  { to: "/reminders" as const, label: "Reminder Center", short: "Remind", icon: BellRing },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { setDemoGuideOpen, resetDemoData, dueTodayCount } = useKhata();

  const handleReset = () => {
    resetDemoData();
    toast.success("Sample shop data restored to initial demo state.");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-border bg-sidebar sticky top-0 h-screen">
        <div className="khata-rule px-5 pt-5 pb-4 border-b border-border">
          <Link to="/" className="block group">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-display font-semibold text-lg shrink-0">
                ખ
              </span>
              <div className="min-w-0">
                <p className="font-display font-semibold text-base leading-tight text-foreground truncate">
                  Vernacular AI Khata
                </p>
                <p className="text-[11px] text-muted-foreground truncate">Shree Ganesh Kirana · Surat</p>
              </div>
            </div>
          </Link>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-medium text-warning border border-warning/20">
              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              Demo mode · Sample data
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-foreground/80 hover:bg-secondary hover:text-foreground",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.to === "/reminders" && dueTodayCount > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px] font-mono font-semibold leading-none",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-coral-soft text-coral",
                    )}
                  >
                    {dueTodayCount}
                  </span>
                )}
                {item.to === "/voice" && !isActive && (
                  <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2 bg-card/60">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start border-primary/25 text-primary hover:bg-teal-soft"
            onClick={() => setDemoGuideOpen(true)}
          >
            <Compass className="h-4 w-4" />
            Try the demo guide
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between text-muted-foreground">
                <span className="text-xs">Demo controls</span>
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-popover">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Local Browser Demo</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDemoGuideOpen(true)}>
                <Compass className="h-4 w-4 mr-2" />
                Open walkthrough
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleReset} className="text-destructive focus:text-destructive">
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset demo data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Mobile & Tablet Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 khata-rule bg-card/95 backdrop-blur-xs border-b border-border px-4 py-2.5 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-display font-semibold text-base shrink-0">
            ખ
          </span>
          <div className="min-w-0">
            <p className="font-display font-semibold text-sm leading-tight truncate">Vernacular AI Khata</p>
            <p className="text-[10px] text-warning font-medium truncate">Demo mode · Sample data</p>
          </div>
        </Link>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button size="sm" variant="outline" className="h-8 px-2.5 text-xs" onClick={() => setDemoGuideOpen(true)}>
            <Compass className="h-3.5 w-3.5" />
            Demo
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Demo controls menu">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-popover">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Local Browser Demo</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDemoGuideOpen(true)}>
                <Compass className="h-4 w-4 mr-2" />
                Try the demo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleReset} className="text-destructive focus:text-destructive">
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset demo data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-card border-t border-border px-1 py-1.5 grid grid-cols-6 gap-0.5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-medium transition-colors",
                isActive ? "bg-teal-soft text-primary font-semibold" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", item.to === "/voice" && !isActive && "text-coral")} />
              <span className="truncate">{item.short}</span>
            </Link>
          );
        })}
      </nav>

      <DemoGuide />
    </div>
  );
}