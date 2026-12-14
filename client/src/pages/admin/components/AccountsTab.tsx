import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { KeyRound, Pencil, Plus, Search, UserCog } from 'lucide-react';
import {
  APP_USER_ROLE_LABELS,
  APP_USER_STATUS_LABELS,
  APP_USER_STATUSES,
  APP_USER_ROLES,
  type AppUserRecord,
  type AppUserStatus,
  type CreateAppUserRequest,
  type ResetPasswordRequest,
  type UpdateAppUserRequest,
} from '@shared/api.interface';
import {
  createUser,
  fetchUsers,
  resetPassword,
  updateUser,
} from '@client/src/api/appauth';
import { getApiErrorMessage } from '@client/src/api/client';
import { useAuth } from '@client/src/auth/AuthContext';
import EmptyState from '@client/src/components/common/EmptyState';
import SectionCard from '@client/src/components/common/SectionCard';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@client/src/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';

const USERS_QUERY_ROOT = ['app-auth', 'users'] as const;

const formatDateTime = (value: string | null): string =>
  value ? value.slice(0, 16).replace('T', ' ') : '—';

const createSchema = z.object({
  username: z
    .string()
    .regex(/^[A-Za-z0-9_]{3,32}$/, '登录名需为 3-32 位字母、数字或下划线'),
  displayName: z.string().trim().min(1, '请填写姓名').max(32, '姓名不超过 32 个字符'),
  department: z.string().max(60, '部门不超过 60 个字符'),
  role: z.enum(APP_USER_ROLES),
  initialPassword: z.string().min(3, '初始密码至少 3 位'),
});

type CreateFormInput = z.input<typeof createSchema>;
type CreateFormOutput = z.output<typeof createSchema>;

const editSchema = z.object({
  displayName: z.string().trim().min(1, '请填写姓名').max(32, '姓名不超过 32 个字符'),
  department: z.string().max(60, '部门不超过 60 个字符'),
  role: z.enum(APP_USER_ROLES),
  status: z.enum(APP_USER_STATUSES),
});

type EditFormInput = z.input<typeof editSchema>;
type EditFormOutput = z.output<typeof editSchema>;

const resetSchema = z
  .object({
    newPassword: z.string().min(3, '新密码至少 3 位'),
    confirmPassword: z.string().min(3, '请再次输入新密码'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: '两次输入的密码不一致',
    path: ['confirmPassword'],
  });

type ResetFormInput = z.input<typeof resetSchema>;
type ResetFormOutput = z.output<typeof resetSchema>;

const RequiredMark = () => (
  <span aria-hidden="true" className="ml-0.5 text-destructive">
    *
  </span>
);

const StatusBadge = ({ status }: { status: AppUserStatus }) =>
  status === 'active' ? (
    <Badge
      variant="secondary"
      className="bg-status-done/10 px-1.5 py-0 text-[11px] font-medium text-status-done"
    >
      {APP_USER_STATUS_LABELS.active}
    </Badge>
  ) : (
    <Badge
      variant="secondary"
      className="px-1.5 py-0 text-[11px] font-medium text-muted-foreground"
    >
      {APP_USER_STATUS_LABELS.disabled}
    </Badge>
  );

interface AccountCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AccountCreateDialog = ({ open, onOpenChange }: AccountCreateDialogProps) => {
  const queryClient = useQueryClient();
  const form = useForm<CreateFormInput, unknown, CreateFormOutput>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      username: '',
      displayName: '',
      department: '',
      role: 'member',
      initialPassword: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      username: '',
      displayName: '',
      department: '',
      role: 'member',
      initialPassword: '',
    });
  }, [open, form]);

  const mutation = useMutation<AppUserRecord, unknown, CreateAppUserRequest>({
    mutationFn: (body: CreateAppUserRequest) => createUser(body),
    retry: false,
    onSuccess: async () => {
      toast.success('已创建，初始密码需首次登录后修改');
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_ROOT });
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '创建账号失败')),
  });

  const onSubmit: SubmitHandler<CreateFormOutput> = (values) => {
    const request: CreateAppUserRequest = {
      username: values.username.trim(),
      displayName: values.displayName,
      department: values.department.trim() ? values.department.trim() : null,
      role: values.role,
      initialPassword: values.initialPassword,
    };
    mutation.mutate(request);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>新建账号</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">
                      登录名
                      <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="如：zhangsan" autoComplete="off" {...field} />
                    </FormControl>
                    <FormDescription className="text-[11px]">
                      3-32 位字母、数字或下划线，创建后不可修改
                    </FormDescription>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">
                      姓名
                      <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="请输入真实姓名" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">部门</FormLabel>
                    <FormControl>
                      <Input placeholder="如：涂料技术部" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">
                      角色
                      <RequiredMark />
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                          <SelectValue placeholder="选择角色" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {APP_USER_ROLES.map((role) => (
                          <SelectItem key={role} value={role}>
                            {APP_USER_ROLE_LABELS[role]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="initialPassword"
                render={({ field }) => (
                  <FormItem className="space-y-1.5 sm:col-span-2">
                    <FormLabel className="text-[13px]">
                      初始密码
                      <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder="至少 3 位"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[11px]">
                      首次登录后系统会要求该账号自行修改密码
                    </FormDescription>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                取消
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? '创建中…' : '创建账号'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

interface AccountEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AppUserRecord | null;
  currentUserId: string;
}

const AccountEditDialog = ({
  open,
  onOpenChange,
  account,
  currentUserId,
}: AccountEditDialogProps) => {
  const queryClient = useQueryClient();
  const form = useForm<EditFormInput, unknown, EditFormOutput>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      displayName: '',
      department: '',
      role: 'member',
      status: 'active',
    },
  });

  const isSelf = account !== null && account.id === currentUserId;

  useEffect(() => {
    if (!open || !account) return;
    form.reset({
      displayName: account.displayName,
      department: account.department ?? '',
      role: account.role,
      status: account.status,
    });
  }, [open, account, form]);

  const mutation = useMutation<
    AppUserRecord,
    unknown,
    { id: string; body: UpdateAppUserRequest }
  >({
    mutationFn: (payload: { id: string; body: UpdateAppUserRequest }) =>
      updateUser(payload.id, payload.body),
    retry: false,
    onSuccess: async () => {
      toast.success('账号信息已保存');
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_ROOT });
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '保存账号失败')),
  });

  const onSubmit: SubmitHandler<EditFormOutput> = (values) => {
    if (!account) return;
    const request: UpdateAppUserRequest = {
      displayName: values.displayName,
      department: values.department.trim() ? values.department.trim() : null,
      role: isSelf ? account.role : values.role,
      status: isSelf ? undefined : values.status,
    };
    mutation.mutate({ id: account.id, body: request });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {account ? `编辑账号 · ${account.username}` : '编辑账号'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">
                      姓名
                      <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="请输入真实姓名" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">部门</FormLabel>
                    <FormControl>
                      <Input placeholder="如：涂料技术部" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">角色</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                          <SelectValue placeholder="选择角色" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {APP_USER_ROLES.map((role) => (
                          <SelectItem key={role} value={role} disabled={isSelf && role === 'member'}>
                            {APP_USER_ROLE_LABELS[role]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-[13px]">状态</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSelf}
                    >
                      <FormControl>
                        <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                          <SelectValue placeholder="选择状态" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {APP_USER_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {APP_USER_STATUS_LABELS[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
            </div>
            {isSelf ? (
              <p className="rounded-sm border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                这是当前登录的管理员账号，不能停用自己，也不能把自己降级为普通成员；如需调整请由其他管理员操作。
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                取消
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? '保存中…' : '保存'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

interface ResetPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AppUserRecord | null;
}

const ResetPasswordDialog = ({ open, onOpenChange, account }: ResetPasswordDialogProps) => {
  const queryClient = useQueryClient();
  const form = useForm<ResetFormInput, unknown, ResetFormOutput>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (open) form.reset({ newPassword: '', confirmPassword: '' });
  }, [open, form]);

  const mutation = useMutation<
    { success: boolean },
    unknown,
    { id: string; body: ResetPasswordRequest }
  >({
    mutationFn: (payload: { id: string; body: ResetPasswordRequest }) =>
      resetPassword(payload.id, payload.body),
    retry: false,
    onSuccess: async () => {
      toast.success('密码已重置，该账号需用新密码重新登录');
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_ROOT });
      onOpenChange(false);
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '重置密码失败')),
  });

  const onSubmit: SubmitHandler<ResetFormOutput> = (values) => {
    if (!account) return;
    const request: ResetPasswordRequest = { newPassword: values.newPassword };
    mutation.mutate({ id: account.id, body: request });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {account ? `重置密码 · ${account.displayName}` : '重置密码'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-[13px]">
                    新密码
                    <RequiredMark />
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="至少 8 位"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-[11px]" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-[13px]">
                    确认新密码
                    <RequiredMark />
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="再次输入新密码"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-[11px]" />
                </FormItem>
              )}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              重置后该账号的旧密码立即失效，需使用新密码重新登录。
            </p>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                取消
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? '重置中…' : '确认重置'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

const AccountTableHead = () => (
  <TableHeader>
    <TableRow className="bg-muted/50 hover:bg-muted/50">
      {['登录名', '姓名', '部门', '角色', '状态', '最近登录', '操作'].map((label) => (
        <TableHead key={label} className="h-8 px-3 text-[11px] font-medium text-muted-foreground">
          {label}
        </TableHead>
      ))}
    </TableRow>
  </TableHeader>
);

const AccountsTab = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<AppUserRecord | null>(null);
  const [resetting, setResetting] = useState<AppUserRecord | null>(null);

  const { data, error, isPending, isError, refetch } = useQuery<AppUserRecord[]>({
    queryKey: ['app-auth', 'users', keyword],
    queryFn: () => fetchUsers(keyword || undefined),
    retry: 1,
  });

  const accounts: AppUserRecord[] = data ?? [];
  const currentUserId = currentUser?.id ?? '';

  const toggleMutation = useMutation<
    AppUserRecord,
    unknown,
    { id: string; status: AppUserStatus }
  >({
    mutationFn: (payload: { id: string; status: AppUserStatus }) =>
      updateUser(payload.id, { status: payload.status }),
    retry: false,
    onSuccess: async (updated: AppUserRecord) => {
      toast.success(updated.status === 'active' ? '账号已启用' : '账号已停用');
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_ROOT });
    },
    onError: (error: unknown) => toast.error(getApiErrorMessage(error, '更新账号状态失败')),
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setKeyword(keywordInput.trim());
  };

  const handleToggle = (account: AppUserRecord) => {
    const nextStatus: AppUserStatus = account.status === 'active' ? 'disabled' : 'active';
    toggleMutation.mutate({ id: account.id, status: nextStatus });
  };

  const openCreate = () => setCreateOpen(true);

  return (
    <div className="space-y-5">
      <SectionCard
        title="账号列表"
        description="自建账号体系：账号由系统管理员创建与重置密码，停用后无法登录；当前登录的管理员不能停用或降级自己。"
        bodyClassName="space-y-3"
        actions={
          <form className="flex flex-wrap items-center gap-2" onSubmit={handleSearch}>
            <Input
              aria-label="搜索账号"
              className="h-8 w-52 text-[12px]"
              placeholder="姓名 / 登录名 / 部门"
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
            />
            <Button type="submit" size="sm" variant="outline" className="gap-1.5">
              <Search className="size-3.5" />
              搜索
            </Button>
            <Button type="button" size="sm" className="gap-1.5" onClick={openCreate}>
              <Plus className="size-3.5" />
              新建账号
            </Button>
          </form>
        }
      >
        {isPending ? (
          <div className="overflow-x-auto rounded-sm border border-border">
            <Table>
              <AccountTableHead />
              <TableBody>
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                  <TableRow key={rowIndex} className="h-10">
                    {Array.from({ length: 7 }).map((__, cellIndex) => (
                      <TableCell key={cellIndex} className="px-3 py-2">
                        <Skeleton className="h-3 w-full max-w-[88px]" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-status-overdue/40 bg-status-overdue/5 px-6 py-10 text-center">
            <p className="text-[12px] text-muted-foreground">
              {getApiErrorMessage(error, '账号列表加载失败，请稍后重试')}
            </p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title={keyword ? '没有匹配的账号' : '还没有任何账号'}
            description={
              keyword
                ? `未找到与「${keyword}」匹配的姓名、登录名或部门，可更换关键词后重试。`
                : '系统尚未创建自建账号，创建后成员即可用登录名与密码进入系统。'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {keyword ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setKeyword('');
                      setKeywordInput('');
                    }}
                  >
                    清空搜索
                  </Button>
                ) : null}
                <Button size="sm" className="gap-1.5" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  新建账号
                </Button>
              </div>
            }
            compact
          />
        ) : (
          <div className="overflow-x-auto rounded-sm border border-border">
            <Table>
              <AccountTableHead />
              <TableBody>
                {accounts.map((account) => {
                  const isSelf = account.id === currentUserId;
                  const rowPending =
                    toggleMutation.isPending && toggleMutation.variables?.id === account.id;
                  return (
                    <TableRow key={account.id} className="h-10">
                      <TableCell className="px-3 py-2">
                        <span className="doc-code text-[11px]">{account.username}</span>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-[12px] text-foreground">
                        {account.displayName}
                        {isSelf ? (
                          <span className="ml-1.5 text-[11px] text-muted-foreground">（我）</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-[12px] text-muted-foreground">
                        {account.department ?? '—'}
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        <Badge
                          variant="secondary"
                          className="px-1.5 py-0 text-[11px] font-normal"
                        >
                          {APP_USER_ROLE_LABELS[account.role]}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        <StatusBadge status={account.status} />
                      </TableCell>
                      <TableCell className="tnum px-3 py-2 text-[11px] text-muted-foreground">
                        {formatDateTime(account.lastLoginAt)}
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 px-2 text-[12px]"
                            onClick={() => setEditing(account)}
                          >
                            <Pencil className="size-3.5" />
                            编辑
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 px-2 text-[12px]"
                            onClick={() => setResetting(account)}
                          >
                            <KeyRound className="size-3.5" />
                            重置密码
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 px-2 text-[12px]"
                            disabled={isSelf || rowPending}
                            aria-label={isSelf ? '不能停用当前登录账号' : undefined}
                            title={isSelf ? '当前登录账号不能停用自己' : undefined}
                            onClick={() => handleToggle(account)}
                          >
                            {account.status === 'active' ? '停用' : '启用'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <AccountCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <AccountEditDialog
        open={editing !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setEditing(null);
        }}
        account={editing}
        currentUserId={currentUserId}
      />
      <ResetPasswordDialog
        open={resetting !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setResetting(null);
        }}
        account={resetting}
      />
    </div>
  );
};

export default AccountsTab;
