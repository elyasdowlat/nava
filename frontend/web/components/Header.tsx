"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

const navItems = [
  { href: "/", label: "خانه", icon: HomeIcon },
  { href: "/search", label: "جستجو", icon: SearchIcon },
  { href: "/library", label: "کتابخانه", icon: LibraryIcon },
];

export function Header() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();

  const { data: unreadData } = useQuery({
    queryKey: ["unread-count"],
    queryFn: () => api.getUnreadCount(),
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
  const unreadCount = unreadData?.count ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur">
      <div className="flex h-14 items-center justify-between gap-4 px-4 md:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-fg">
          نوا<span className="text-accent">.</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
                  isActive ? "bg-bg-elevated text-fg" : "text-fg-muted hover:text-fg hover:bg-bg-hover"
                }`}
              >
                <Icon />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User / Auth */}
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              {user?.role === "Admin" && (
                <Link
                  href="/admin"
                  className={`rounded-md px-3 py-2 text-xs transition ${pathname?.startsWith("/admin") ? "bg-accent-strong/15 text-accent" : "text-fg-muted hover:bg-bg-hover hover:text-fg"}`}
                >
                  مدیریت کاتالوگ
                </Link>
              )}
              {/* Notifications bell */}
              <Link
                href="/notifications"
                className="relative rounded-md p-2 text-fg-muted hover:text-fg hover:bg-bg-hover"
                title="اعلان‌ها"
              >
                <BellIcon />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-4 rounded-full bg-danger px-1 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
              {/* Feed */}
              <Link
                href="/feed"
                className="hidden md:block rounded-md p-2 text-fg-muted hover:text-fg hover:bg-bg-hover"
                title="فید فعالیت"
              >
                <FeedIcon />
              </Link>
              <Link
                href="/me"
                className="flex items-center gap-2 rounded-full border border-border bg-bg-elevated px-2 py-1 text-xs hover:bg-bg-hover"
              >
                <div className="h-6 w-6 rounded-full bg-gradient-to-br from-accent to-accent-strong" />
                <span className="hidden md:inline">{user?.displayName ?? user?.username}</span>
              </Link>
              <button
                onClick={() => void logout()}
                className="text-xs text-fg-muted hover:text-fg"
                title="خروج"
              >
                خروج
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-md px-3 py-1.5 text-xs text-fg-muted hover:text-fg"
              >
                ورود
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-md bg-accent-strong px-3 py-1.5 text-xs font-medium text-white hover:bg-accent"
              >
                ثبت‌نام
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function HomeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4-4" />
    </svg>
  );
}

function LibraryIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 4h2v16H4zM9 4h2v16H9zM14 4h2v16h-2zM19 6l3 14-2 .5L17 6.5z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  );
}

function FeedIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 11a9 9 0 019 9M4 4a16 16 0 0116 16" />
      <circle cx="5" cy="19" r="1" />
    </svg>
  );
}
