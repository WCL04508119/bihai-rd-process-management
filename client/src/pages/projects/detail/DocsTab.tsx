import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  FILE_CATEGORIES,
  FILE_CATEGORY_LABELS,
  SLOT_STATUSES,
  SLOT_STATUS_LABELS,
  type DocSlotRecord,
  type ProjectDetail,
  type SlotStatus,
} from '@shared/api.interface';
import { updateDocSlot } from '@client/src/api/projects';
import { getApiErrorMessage } from '@client/src/api/client';
import { Button } from '@client/src/components/ui/button';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import FileManager from '@client/src/components/common/FileManager';
import { StatusPill, slotStatusTone } from '@client/src/components/common/StatusPill';
import FormField, { FormAlert } from './FormField';
import { useProjectRefresh } from './hooks';

interface StatusVariables {
  slotId: string;
  status: SlotStatus;
}

const DocSlotNoteDialog = ({
  projectId,
  slot,
  onOpenChange,
}: {
  projectId: string;
  slot: DocSlotRecord | null;
  onOpenChange: (open: boolean) => void;
}) => {
  const refresh = useProjectRefresh(projectId);
  const [note, setNote] = useState(slot?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNote(slot?.note ?? '');
    setError(null);
  }, [slot]);

  const mutation = useMutation({
    mutationFn: (body: { id: string; note: string }) =>
      updateDocSlot(body.id, { note: body.note }),
    retry: false,
    onSuccess: async () => {
      toast.success('槽位备注已保存');
      await refresh();
      onOpenChange(false);
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '备注保存失败')),
  });

  return (
    <Dialog
      open={Boolean(slot)}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">槽位备注</DialogTitle>
          <DialogDescription>{slot?.name ?? ''}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <FormField label="备注" hint="说明缺失原因或文件位置">
            <Textarea
              rows={4}
              value={note}
              placeholder="如：报告在部门共享盘，待补充上传"
              onChange={(event) => setNote(event.target.value)}
            />
          </FormField>
          <FormAlert message={error} />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" size="sm">
              取消
            </Button>
          </DialogClose>
          <Button
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (!slot) return;
              setError(null);
              mutation.mutate({ id: slot.id, note: note.trim() });
            }}
          >
            {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
            保存备注
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const DocsTab = ({ project }: { project: ProjectDetail }) => {
  const refresh = useProjectRefresh(project.id);
  const [noteTarget, setNoteTarget] = useState<DocSlotRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(
    () =>
      FILE_CATEGORIES.map((category) => ({
        category,
        slots: project.docSlots.filter((slot) => slot.category === category),
      })).filter((group) => group.slots.length > 0),
    [project.docSlots],
  );

  const mutation = useMutation({
    mutationFn: (variables: StatusVariables) =>
      updateDocSlot(variables.slotId, { status: variables.status }),
    retry: false,
    onSuccess: async () => {
      toast.success('资料槽状态已更新');
      setError(null);
      await refresh();
    },
    onError: (err: unknown) => setError(getApiErrorMessage(err, '状态更新失败')),
  });

  return (
    <div className="space-y-4">
      <SectionCard
        eyebrow="PRJ-04"
        title="阶段资料清单"
        description="按资料类别维护槽位状态，状态变化会同步刷新资料完整度。"
        bodyClassName="p-0"
      >
        {groups.length === 0 ? (
          <div className="px-4 py-3.5">
            <EmptyState
              compact
              title="暂无资料槽位"
              description="项目导入或立项后会自动生成阶段资料清单。"
            />
          </div>
        ) : (
          <div>
            {error ? (
              <div className="border-b border-border px-4 py-2">
                <FormAlert message={error} />
              </div>
            ) : null}
            {groups.map((group) => (
              <div key={group.category}>
                <div className="border-y border-border bg-muted/60 px-4 py-1.5 text-[11px] font-medium tracking-wide text-muted-foreground">
                  {FILE_CATEGORY_LABELS[group.category]}
                  <span className="tnum ml-2">{group.slots.length} 项</span>
                </div>
                <ul className="divide-y divide-border">
                  {group.slots.map((slot) => {
                    const updating =
                      mutation.isPending && mutation.variables?.slotId === slot.id;
                    return (
                      <li
                        key={slot.id}
                        className="flex flex-wrap items-center gap-2 px-4 py-2 transition-colors hover:bg-muted/50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] text-foreground">{slot.name}</div>
                          {slot.note ? (
                            <div className="break-words text-[11px] text-muted-foreground">
                              备注：{slot.note}
                            </div>
                          ) : null}
                        </div>
                        <StatusPill tone={slotStatusTone(slot.status)}>
                          {SLOT_STATUS_LABELS[slot.status]}
                        </StatusPill>
                        <Select
                          value={slot.status}
                          onValueChange={(value) =>
                            mutation.mutate({
                              slotId: slot.id,
                              status: value as SlotStatus,
                            })
                          }
                        >
                          <SelectTrigger
                            className="h-7 w-[108px] text-[12px]"
                            aria-label={`设置 ${slot.name} 状态`}
                            disabled={updating}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SLOT_STATUSES.map((status) => (
                              <SelectItem key={status} value={status}>
                                {SLOT_STATUS_LABELS[status]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          aria-label={`填写 ${slot.name} 备注`}
                          onClick={() => setNoteTarget(slot)}
                        >
                          {updating ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <FileText className="size-3.5" />
                          )}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        eyebrow="HIS-05 / HIS-06 / HIS-07 / HIS-08"
        title="上传与分类"
        description="支持批量上传、分类与状态维护，历史基线资料可标记历史标签。"
      >
        <FileManager
          ownerType="project"
          ownerId={project.id}
          projectId={project.id}
          title="项目资料"
          emptyHint="尚未上传项目资料。可一次选择多个文件批量导入，并在分类中标注历史基线资料。"
        />
      </SectionCard>

      <DocSlotNoteDialog
        projectId={project.id}
        slot={noteTarget}
        onOpenChange={(open) => {
          if (!open) setNoteTarget(null);
        }}
      />
    </div>
  );
};

export default DocsTab;
