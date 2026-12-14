import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lightbulb, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  createRequirement,
  fetchRequirements,
} from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@client/src/components/ui/dialog';
import EmptyState from '@client/src/components/common/EmptyState';

const RequirementDialog = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    background: '',
    customerNeed: '',
    targetProduct: '',
    source: '',
    proposerId: null as string | null,
  });
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['requirements'],
    queryFn: () => fetchRequirements({ pageSize: 50 }),
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: () =>
      createRequirement({
        title: form.title.trim(),
        background: form.background || undefined,
        customerNeed: form.customerNeed || undefined,
        targetProduct: form.targetProduct || undefined,
        source: form.source || undefined,
        proposerId: form.proposerId,
      }),
    retry: false,
    onSuccess: async () => {
      toast.success('研发需求已登记');
      setShowForm(false);
      setForm({ title: '', background: '', customerNeed: '', targetProduct: '', source: '', proposerId: null });
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['requirements'] });
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '登记失败')),
  });

  const items = data?.items ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Lightbulb className="size-3.5" />
          需求登记
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-[15px]">研发需求登记</DialogTitle>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            登记研发创意与客户需求；可在新立项时关联为项目来源。
          </p>
          <Button size="sm" onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="size-3.5" />
            {showForm ? '收起表单' : '登记新需求'}
          </Button>
        </div>

        {showForm ? (
          <div className="space-y-3 rounded-md border border-border bg-muted/40 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">需求标题 *</span>
                <Input
                  value={form.title}
                  onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="如 海上平台检修周期延长至 15 年"
                />
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">需求来源</span>
                <Input
                  value={form.source}
                  onChange={(event) => setForm((prev) => ({ ...prev, source: event.target.value }))}
                  placeholder="客户反馈 / 内部讨论 / 招标要求"
                />
              </label>
              <label className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">目标产品</span>
                <Input
                  value={form.targetProduct}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, targetProduct: event.target.value }))
                  }
                />
              </label>
              <div className="space-y-1 text-[12px]">
                <span className="text-muted-foreground">提出人</span>
                <AppUserSelect
                  value={form.proposerId}
                  onChange={(value) => setForm((prev) => ({ ...prev, proposerId: value }))}
                  placeholder="选择提出人"
                />
              </div>
              <label className="space-y-1 text-[12px] sm:col-span-2">
                <span className="text-muted-foreground">研发背景</span>
                <Textarea
                  rows={2}
                  value={form.background}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, background: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1 text-[12px] sm:col-span-2">
                <span className="text-muted-foreground">客户需求</span>
                <Textarea
                  rows={2}
                  value={form.customerNeed}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, customerNeed: event.target.value }))
                  }
                />
              </label>
            </div>
            {error ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                取消
              </Button>
              <Button
                size="sm"
                disabled={mutation.isPending}
                onClick={() => {
                  if (!form.title.trim()) {
                    setError('请填写需求标题');
                    return;
                  }
                  mutation.mutate();
                }}
              >
                {mutation.isPending ? '提交中…' : '提交需求'}
              </Button>
            </div>
          </div>
        ) : null}

        <div className="max-h-[46vh] overflow-y-auto rounded-md border border-border">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-md bg-muted/60" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-3">
              <EmptyState
                compact
                icon={Lightbulb}
                title="尚无研发需求"
                description="把客户需求或内部创意先登记下来，再在新立项时关联为项目来源。"
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.id} className="px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="doc-code">{item.code}</span>
                    <span className="text-[13px] text-foreground">{item.title}</span>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {item.proposerName ?? '—'} · {item.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  {item.customerNeed ? (
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                      {item.customerNeed}
                    </p>
                  ) : null}
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>来源：{item.source ?? '—'}</span>
                    <span>目标产品：{item.targetProduct ?? '—'}</span>
                    {item.projectId ? (
                      <Link
                        to={`/projects/${item.projectId}`}
                        className="text-primary hover:underline"
                        onClick={() => setOpen(false)}
                      >
                        查看关联项目
                      </Link>
                    ) : (
                      <Link to="/projects/new" className="text-primary hover:underline">
                        去立项
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RequirementDialog;
