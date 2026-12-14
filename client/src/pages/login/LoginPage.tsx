import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import type { SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, LockKeyhole } from 'lucide-react';
import { useAppInfo } from '@lark-apaas/client-toolkit/hooks/useAppInfo';
import { getApiErrorMessage } from '@client/src/api/client';
import { useAuth } from '@client/src/auth/AuthContext';
import { Button } from '@client/src/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@client/src/components/ui/form';
import { Input } from '@client/src/components/ui/input';
import { Image } from '@client/src/components/ui/image';

const loginSchema = z.object({
  username: z.string().min(1, '请输入登录名'),
  password: z.string().min(1, '请输入密码'),
});

type LoginValues = z.input<typeof loginSchema>;

const HIGHLIGHTS = [
  '项目全流程与在研项目接续，阶段与资料完整度一目了然',
  '电子实验记录、专业模板与样品批次可追溯到人',
  '检测与应用、成果归档与核心资料密级留痕',
];

const LoginPage = () => {
  const { user, login } = useAuth();
  const { appName, appLogo } = useAppInfo();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit: SubmitHandler<LoginValues> = async (values) => {
    setSubmitting(true);
    setServerError(null);
    try {
      await login(values.username.trim(), values.password);
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, '登录失败，请稍后重试'));
    } finally {
      setSubmitting(false);
    }
  };

  if (user) return <Navigate to={from} replace />;

  const brand = appName ?? '研发全流程管理';

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_460px]">
      <section className="relative hidden flex-col justify-between bg-primary px-10 py-10 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          {appLogo ? (
            <Image src={appLogo} alt="" className="size-8 rounded-sm object-contain" />
          ) : (
            <div className="flex size-8 items-center justify-center rounded-sm bg-primary-foreground/15 text-[13px] font-semibold">
              研
            </div>
          )}
          <div className="text-[14px] font-semibold">{brand}</div>
        </div>

        <div className="max-w-[420px] space-y-6">
          <div className="space-y-3">
            <div className="text-[11px] tracking-[0.2em] text-primary-foreground/60">
              研发记录 · 可追溯
            </div>
            <h1 className="font-display text-[26px] leading-snug">
              从立项到结题，每一次实验与每一份文件都留在档案里
            </h1>
          </div>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-primary-foreground/80">
                <span className="mt-[7px] h-[10px] w-[2px] shrink-0 rounded-full bg-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-[11px] text-primary-foreground/50">
          账号由系统管理员分配，仅限研发与检测相关人员使用
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[340px] space-y-6">
          <div className="space-y-2 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-sm bg-primary text-[12px] font-semibold text-primary-foreground">
                研
              </div>
              <span className="text-[13px] font-semibold">{brand}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] tracking-[0.18em] text-muted-foreground">
              R&D RECORD PLATFORM
            </div>
            <h2 className="font-display text-[22px] leading-tight">账号登录</h2>
            <p className="text-[13px] text-muted-foreground">
              请输入管理员分配的登录名与密码。
            </p>
          </div>

          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[12px]">登录名</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoComplete="username"
                        placeholder="如 zhangsan"
                        className="h-9 text-[13px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[12px]">密码</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="current-password"
                        placeholder="请输入密码"
                        className="h-9 text-[13px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {serverError ? (
                <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                  {serverError}
                </div>
              ) : null}

              <Button type="submit" className="h-9 w-full text-[13px]" disabled={submitting}>
                {submitting ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : null}
                登录
              </Button>
            </form>
          </Form>

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-px size-3.5 shrink-0" />
            <span>
              首次登录需修改初始密码；忘记密码请联系系统管理员在「系统管理 → 账号与权限」中重置。
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LoginPage;
