import {
  Archive,
  Barcode,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  FlaskConical,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppInfo } from '@lark-apaas/client-toolkit/hooks/useAppInfo';
import { APP_USER_ROLE_LABELS } from '@shared/api.interface';
import { useAuth } from '@client/src/auth/AuthContext';
import ChangePasswordDialog from '@client/src/components/common/ChangePasswordDialog';
import { Button } from '@client/src/components/ui/button';
import { Image } from '@client/src/components/ui/image';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  match?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: '研发过程',
    items: [
      { to: '/', label: '研发驾驶舱', icon: LayoutDashboard, end: true },
      { to: '/projects', label: '项目中心', icon: FolderKanban, match: '/projects' },
      { to: '/experiments', label: '实验记录', icon: FlaskConical, match: '/experiments' },
      { to: '/testing', label: '检测与应用', icon: ClipboardCheck },
      { to: '/samples', label: '样品追踪', icon: Barcode },
    ],
  },
  {
    title: '成果与知识',
    items: [
      { to: '/plans', label: '年度研发计划', icon: CalendarRange },
      { to: '/archives', label: '成果档案', icon: Archive },
      { to: '/core-docs', label: '核心资料库', icon: ShieldCheck },
      { to: '/knowledge', label: '知识资产', icon: BookOpen },
    ],
  },
  {
    title: '系统',
    items: [{ to: '/admin', label: '系统管理', icon: Settings2 }],
  },
];

const GROUP_HINTS: { title: string; prefix: string }[] = [
  { title: '研发过程', prefix: '/projects' },
  { title: '研发过程', prefix: '/experiments' },
  { title: '研发过程', prefix: '/testing' },
  { title: '研发过程', prefix: '/samples' },
  { title: '成果与知识', prefix: '/plans' },
  { title: '成果与知识', prefix: '/archives' },
  { title: '成果与知识', prefix: '/core-docs' },
  { title: '成果与知识', prefix: '/knowledge' },
  { title: '系统', prefix: '/admin' },
];

const getSectionContext = (pathname: string): string => {
  const matched = GROUP_HINTS.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`),
  );
  return matched?.title ?? '研发过程';
};

const NavContent = ({
  onNavigate,
  onOpenPassword,
}: {
  onNavigate?: () => void;
  onOpenPassword: () => void;
}) => {
  const { appName, appLogo } = useAppInfo();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
        {appLogo ? (
          <Image src={appLogo} alt="" className="size-7 shrink-0 rounded-sm object-contain" />
        ) : (
          <div className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-[12px] font-semibold text-primary-foreground">
            研
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold leading-tight text-sidebar-foreground">
            {appName ?? '研发全流程管理'}
          </div>
          <div className="tnum text-[10px] leading-tight tracking-wide text-muted-foreground">
            R&D RECORD PLATFORM
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) => {
                    const active = item.match
                      ? isActive || pathname.startsWith(item.match)
                      : isActive;
                    return [
                      'group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors',
                      active
                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    ].join(' ');
                  }}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full ${
                          isActive || (item.match && pathname.startsWith(item.match))
                            ? 'bg-primary'
                            : 'bg-transparent'
                        }`}
                      />
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2 rounded-md bg-sidebar-accent/50 px-2 py-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
            {user ? user.displayName.slice(0, 1) : '—'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-medium leading-tight text-sidebar-foreground">
              {user?.displayName ?? '未登录'}
            </div>
            <div className="truncate text-[10px] leading-tight text-muted-foreground">
              {user ? APP_USER_ROLE_LABELS[user.role] : ''}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 flex-1 justify-start gap-1.5 px-2 text-[11px] text-muted-foreground"
            onClick={onOpenPassword}
          >
            <KeyRound className="size-3.5" />
            修改密码
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 flex-1 justify-start gap-1.5 px-2 text-[11px] text-muted-foreground"
            onClick={() => void logout()}
          >
            <LogOut className="size-3.5" />
            退出
          </Button>
        </div>
        <div className="tnum mt-2 text-[10px] leading-relaxed text-muted-foreground">
          V1.0 · 在研项目接续版
        </div>
      </div>
    </div>
  );
};

const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const forcedPasswordChange = user?.mustChangePassword ?? false;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="hidden w-[236px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
        <div className="sticky top-0 h-screen">
          <NavContent onOpenPassword={() => setPasswordOpen(true)} />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="关闭导航"
            className="absolute inset-0 bg-foreground/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[248px] border-r border-sidebar-border bg-sidebar shadow-xl">
            <button
              type="button"
              aria-label="关闭导航"
              className="absolute right-2 top-3 rounded p-1 text-muted-foreground hover:bg-sidebar-accent"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-4" />
            </button>
            <NavContent
              onNavigate={() => setMobileOpen(false)}
              onOpenPassword={() => setPasswordOpen(true)}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm lg:px-6">
          <button
            type="button"
            aria-label="打开导航"
            className="rounded p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="text-muted-foreground">研发记录平台</span>
            <span className="text-border">/</span>
            <span className="truncate font-medium text-foreground">
              {getSectionContext(location.pathname)}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] text-muted-foreground sm:flex">
              <span className="size-1.5 rounded-full bg-status-inprogress" />
              记录即保存
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 lg:px-6">
          <Outlet />
        </main>
      </div>

      <ChangePasswordDialog
        open={passwordOpen || forcedPasswordChange}
        onOpenChange={setPasswordOpen}
        forced={forcedPasswordChange}
      />
    </div>
  );
};

export default Layout;
