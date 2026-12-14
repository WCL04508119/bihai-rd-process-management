import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { changePassword } from '@client/src/api/appauth';
import { getApiErrorMessage } from '@client/src/api/client';
import { useAuth } from '@client/src/auth/AuthContext';
import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@client/src/components/ui/form';
import { Input } from '@client/src/components/ui/input';

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, '请输入当前密码'),
    newPassword: z.string().min(3, '新密码至少 3 位').max(64, '新密码不超过 64 位'),
    confirmPassword: z.string().min(1, '请再次输入新密码'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: '两次输入的新密码不一致',
    path: ['confirmPassword'],
  })
  .refine((values) => values.newPassword !== values.oldPassword, {
    message: '新密码不能与当前密码相同',
    path: ['newPassword'],
  });

type PasswordValues = z.input<typeof passwordSchema>;

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  forced?: boolean;
}

const ChangePasswordDialog = ({ open, onOpenChange, forced = false }: ChangePasswordDialogProps) => {
  const { refresh, logout } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (open) {
      form.reset({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setServerError(null);
    }
  }, [form, open]);

  const onSubmit: SubmitHandler<PasswordValues> = async (values) => {
    setSubmitting(true);
    setServerError(null);
    try {
      await changePassword({ oldPassword: values.oldPassword, newPassword: values.newPassword });
      await refresh();
      toast.success('密码已更新');
      onOpenChange(false);
    } catch (error) {
      setServerError(getApiErrorMessage(error, '密码修改失败，请稍后重试'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (forced && !next) return;
        onOpenChange(next);
      }}
    >
      <DialogContent
        className="sm:max-w-[400px]"
        onPointerDownOutside={(event) => {
          if (forced) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (forced) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-[16px]">
            {forced ? '请先设置新的登录密码' : '修改登录密码'}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            {forced
              ? '当前使用的是管理员分配的初始密码，修改后才能继续使用系统。'
              : '修改后当前会话仍有效，其它设备需重新登录。'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <FormField
              control={form.control}
              name="oldPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[12px]">
                    {forced ? '初始密码' : '当前密码'}
                  </FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="current-password" className="h-9 text-[13px]" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[12px]">新密码</FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="new-password" className="h-9 text-[13px]" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[12px]">确认新密码</FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="new-password" className="h-9 text-[13px]" />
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

            <DialogFooter className="gap-2 pt-1">
              {forced ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 text-[13px]"
                  onClick={() => void logout()}
                >
                  退出登录
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 text-[13px]"
                  onClick={() => onOpenChange(false)}
                >
                  取消
                </Button>
              )}
              <Button type="submit" className="h-9 text-[13px]" disabled={submitting}>
                {submitting ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : null}
                保存
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ChangePasswordDialog;
