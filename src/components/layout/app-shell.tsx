"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Scissors,
  UserRound,
  CreditCard,
  LogOut,
} from "lucide-react";
import { Sidebar, SidebarBody, SidebarLink } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { authService } from "@/app/(auth)/login/actions/auth-actions";

const navItems = [
  { label: "Dashboard", href: "/dashboard", Icon: LayoutDashboard },
  { label: "Bookings", href: "/bookings", Icon: CalendarDays },
  { label: "Customers", href: "/customers", Icon: Users },
  { label: "Services", href: "/services", Icon: Scissors },
  { label: "Staff", href: "/staff", Icon: UserRound },
  { label: "Payments", href: "/payments", Icon: CreditCard },
];

function LotusIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Central petal */}
      <path d="M12 3.5c-2.2 4-2.2 8.5 0 12.5 2.2-4 2.2-8.5 0-12.5Z" />
      {/* Left blooming petal */}
      <path d="M9.5 16C6 15 3.5 12 3 7.5c3.2 0 6 3 6.5 8.5Z" />
      {/* Right blooming petal */}
      <path d="M14.5 16c3.5-1 6-4 6.5-8.5-3.2 0-6 3-6.5 8.5Z" />
      {/* Bottom lotus base curve */}
      <path d="M7.5 19.5c3 1.2 6 1.2 9 0" />
    </svg>
  );
}

function Logo({ businessName, address }: { businessName?: string; address?: string }) {
  return (
    <div className="flex items-center gap-3 px-1 py-1">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
        <LotusIcon className="h-5 w-5" />
      </div>
      <div className="overflow-hidden whitespace-pre">
        <p className="text-sm font-bold tracking-wide text-foreground truncate max-w-[140px]">
          {businessName || "Spa Management"}
        </p>
        <p className="text-[9px] font-semibold tracking-widest text-muted-foreground uppercase truncate max-w-[140px]">
          {address || "Management"}
        </p>
      </div>
    </div>
  );
}

function LogoIcon({ businessName }: { businessName?: string } = {}) {
  return (
    <div className="flex items-center justify-center py-1">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
        <LotusIcon className="h-5 w-5" />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("Admin");
  const [businessName, setBusinessName] = useState<string>("Spa Management");
  const [address, setAddress] = useState<string>("");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    authService.getUserAndBusinessDetails().then((details) => {
      if (details) {
        if (details.email) setUserEmail(details.email);
        if (details.businessName) setBusinessName(details.businessName);
        if (details.address) setAddress(details.address);
      }
    });
  }, []);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await authService.logout();
    } catch (err) {
      console.error("Logout error:", err);
    }
    router.push("/login");
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background md:flex-row">
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between gap-10 bg-sidebar border-r border-border">
          <div className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
            <div className="hidden md:block">
              {open ? (
                <Logo businessName={businessName} address={address} />
              ) : (
                <LogoIcon businessName={businessName} />
              )}
            </div>
            <div className="mt-2 md:mt-8 flex flex-col gap-2.5">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.Icon;
                return (
                  <SidebarLink
                    key={item.href}
                    link={{
                      label: item.label,
                      href: item.href,
                      icon: (
                        <Icon
                          className={cn(
                            "h-5 w-5 shrink-0 transition-colors",
                            isActive
                              ? "text-primary-foreground"
                              : "text-muted-foreground group-hover/sidebar:text-foreground"
                          )}
                        />
                      ),
                    }}
                    className={cn(
                      "rounded-md px-3.5 py-2.5 transition-all duration-200",
                      isActive
                        ? "bg-primary shadow-sm hover:bg-primary/90 [&>span]:!text-primary-foreground [&>span]:!text-[15px] [&>span]:!font-bold"
                        : "bg-secondary hover:bg-muted border border-border [&>span]:!text-foreground [&>span]:!text-[15px] [&>span]:!font-medium"
                    )}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <SidebarLink
              className="rounded-md px-3.5 py-2.5 bg-secondary hover:bg-muted border border-border [&>span]:!text-foreground [&>span]:!text-[13px] [&>span]:!font-medium overflow-hidden"
              link={{
                label: userEmail,
                href: "#",
                icon: (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground uppercase">
                    {userEmail.charAt(0)}
                  </div>
                ),
              }} 
            />
            <SidebarLink
              className="rounded-md px-3.5 py-2.5 bg-secondary hover:bg-destructive/10 border border-border transition-colors [&>span]:!text-destructive [&>span]:!text-[15px] [&>span]:!font-medium cursor-pointer"
              link={{
                label: "Log out",
                href: "#",
                icon: (
                  <LogOut className="h-5 w-5 shrink-0 text-destructive" />
                ),
              }}
              onClick={handleLogout}
            />
          </div>
        </SidebarBody>
      </Sidebar>

      <main className="m-2 sm:m-3.5 flex-1 overflow-y-auto rounded-xl border border-border bg-card text-card-foreground p-3.5 sm:p-6 md:ml-0 shadow-sm">
        {children}
      </main>
    </div>
  );
}
