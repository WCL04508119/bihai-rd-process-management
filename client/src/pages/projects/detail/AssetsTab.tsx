import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Layers, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  createMaterial,
  createSolution,
  fetchMaterials,
  fetchSolutions,
} from '@client/src/api/lab';
import { getApiErrorMessage } from '@client/src/api/client';
import type { SolutionRecord } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import SectionCard from '@client/src/components/common/SectionCard';
import EmptyState from '@client/src/components/common/EmptyState';
import DateField from '@client/src/components/common/DateField';
import { StatusPill } from '@client/src/components/common/StatusPill';

interface AssetsTabProps {
  projectId: string;
  domain: 'coating' | 'anticorrosion' | 'other';
}

interface SolutionFormState {
  name: string;
  content: string;
  changeItems: string;
  changeReason: string;
  experimentResult: string;
  parentSolutionId: string | null;
}

interface MaterialFormState {
  name: string;
  spec: string;
  manufacturer: string;
  supplier: string;
  batchNo: string;
  purchaseInfo: string;
  qualityFiles: string;
  techFiles: string;
  validUntil: string | null;
}

const emptySolution: SolutionFormState = {
  name: '',
  content: '',
  changeItems: '',
  changeReason: '',
  experimentResult: '',
  parentSolutionId: null,
};

const emptyMaterial: MaterialFormState = {
  name: '',
  spec: '',
  manufacturer: '',
  supplier: '',
  batchNo: '',
  purchaseInfo: '',
  qualityFiles: '',
  techFiles: '',
  validUntil: null,
};

const AssetsTab = ({ projectId, domain }: AssetsTabProps) => {
  const queryClient = useQueryClient();
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [materialOpen, setMaterialOpen] = useState(false);
  const [solutionForm, setSolutionForm] = useState<SolutionFormState>(emptySolution);
  const [materialForm, setMaterialForm] = useState<MaterialFormState>(emptyMaterial);
  const [formError, setFormError] = useState<string | null>(null);

  const solutionsQuery = useQuery({
    queryKey: ['solutions', projectId],
    queryFn: () => fetchSolutions({ projectId }),
  });
  const materialsQuery = useQuery({
    queryKey: ['materials', projectId],
    queryFn: () => fetchMaterials({ projectId, pageSize: 100 }),
  });

  const solutions = solutionsQuery.data?.items ?? [];
  const materials = materialsQuery.data?.items ?? [];
  const latestSolution = useMemo(
    () => [...solutions].sort((a, b) => b.version - a.version)[0] ?? null,
    [solutions],
  );

  const solutionMutation = useMutation({
    mutationFn: () =>
      createSolution({
        projectId,
        domain,
        name: solutionForm.name.trim(),
        content: solutionForm.content,
        changeItems: solutionForm.changeItems,
        changeReason: solutionForm.changeReason,
        experimentResult: solutionForm.experimentResult,
        parentSolutionId: solutionForm.parentSolutionId,
      }),
    retry: false,
    onSuccess: async () => {
      toast.success('技术方案已保存');
      setSolutionOpen(false);
      setSolutionForm(emptySolution);
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ['solutions', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    },
    onError: (error: unknown) => setFormError(getApiErrorMessage(error, '方案保存失败')),
  });

  const materialMutation = useMutation({
    mutationFn: () =>
      createMaterial({
        projectId,
        name: materialForm.name.trim(),
        spec: materialForm.spec,
        manufacturer: materialForm.manufacturer,
        supplier: materialForm.supplier,
        batchNo: materialForm.batchNo,
        purchaseInfo: materialForm.purchaseInfo,
        qualityFiles: materialForm.qualityFiles,
        techFiles: materialForm.techFiles,
        validUntil: materialForm.validUntil,
      }),
    retry: false,
    onSuccess: async () => {
      toast.success('材料档案已保存');
      setMaterialOpen(false);
      setMaterialForm(emptyMaterial);
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ['materials', projectId] });
    },
    onError: (error: unknown) => setFormError(getApiErrorMessage(error, '材料保存失败')),
  });

  const openNewSolution = (parent: SolutionRecord | null) => {
    setFormError(null);
    setSolutionForm(
      parent
        ? {
            ...emptySolution,
            name: parent.name,
            content: parent.content ?? '',
            parentSolutionId: parent.id,
          }
        : emptySolution,
    );
    setSolutionOpen(true);
  };

  const submitSolution = () => {
    if (!solutionForm.name.trim()) {
      setFormError('请填写方案名称');
      return;
    }
    solutionMutation.mutate();
  };

  const submitMaterial = () => {
    if (!materialForm.name.trim()) {
      setFormError('请填写物料名称');
      return;
    }
    materialMutation.mutate();
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="技术方案与版本"
        description="按专业记录技术方案；基于现有方案创建新版本时保留调整原因与变更项。历史实验记录保留其引用的方案版本号。"
        eyebrow="TECH-02"
        actions={
          <Button size="sm" onClick={() => openNewSolution(null)}>
            <Plus className="size-3.5" />
            新建方案
          </Button>
        }
        bodyClassName="p-0"
      >
        {solutionsQuery.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-16 animate-pulse rounded-md bg-muted/60" />
            ))}
          </div>
        ) : solutions.length === 0 ? (
          <div className="p-4">
            <EmptyState
              compact
              icon={Layers}
              title="尚未建立技术方案"
              description="登记首个方案后，可在本页基于它创建新版本，并记录每次调整的原因与实验结果。"
              action={
                <Button size="sm" onClick={() => openNewSolution(null)}>
                  新建方案
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {solutions.map((solution) => (
              <li key={solution.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="doc-code">{solution.code}</span>
                  <span className="text-[13px] font-medium text-foreground">{solution.name}</span>
                  <StatusPill tone={solution.version === latestSolution?.version ? 'success' : 'neutral'}>
                    v{solution.version}
                    {solution.version === latestSolution?.version ? ' 当前' : ''}
                  </StatusPill>
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    {solution.operatorName ?? '—'} · {solution.createdAt.slice(0, 10)}
                  </span>
                </div>
                {solution.changeItems ? (
                  <p className="mt-1 text-[12px] leading-relaxed text-foreground">
                    变更项：{solution.changeItems}
                  </p>
                ) : null}
                {solution.changeReason ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    调整原因：{solution.changeReason}
                  </p>
                ) : null}
                {solution.content ? (
                  <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[12px] leading-relaxed text-muted-foreground">
                    {solution.content}
                  </p>
                ) : null}
                {solution.experimentResult ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    实验结果：{solution.experimentResult}
                  </p>
                ) : null}
                <div className="mt-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    onClick={() => openNewSolution(solution)}
                  >
                    基于此版本创建新版本
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="材料档案"
        description="物料编码、规格、厂家、批号、采购与质量文件，用于在实验中引用具体原料批次。"
        eyebrow="TECH-01"
        actions={
          <Button size="sm" variant="outline" onClick={() => {
            setFormError(null);
            setMaterialForm(emptyMaterial);
            setMaterialOpen(true);
          }}>
            <Plus className="size-3.5" />
            新增材料
          </Button>
        }
        bodyClassName="p-0"
      >
        {materialsQuery.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-md bg-muted/60" />
            ))}
          </div>
        ) : materials.length === 0 ? (
          <div className="p-4">
            <EmptyState
              compact
              icon={FlaskConical}
              title="尚无材料档案"
              description="登记原材料后，实验记录可引用具体批号，便于质量追溯。"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-[11px] text-muted-foreground">
                  <th className="px-4 py-2 font-medium">物料编码</th>
                  <th className="px-4 py-2 font-medium">名称 / 规格</th>
                  <th className="px-4 py-2 font-medium">厂家 / 供应商</th>
                  <th className="px-4 py-2 font-medium">批号</th>
                  <th className="px-4 py-2 font-medium">有效期</th>
                  <th className="px-4 py-2 font-medium">质量 / 技术文件</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {materials.map((material) => (
                  <tr key={material.id} className="transition-colors hover:bg-muted/50">
                    <td className="px-4 py-2">
                      <span className="doc-code">{material.code}</span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="text-[12.5px] text-foreground">{material.name}</div>
                      <div className="text-[11px] text-muted-foreground">{material.spec ?? '—'}</div>
                    </td>
                    <td className="px-4 py-2 text-[12px] text-muted-foreground">
                      {material.manufacturer ?? '—'}
                      <div className="text-[11px]">{material.supplier ?? ''}</div>
                    </td>
                    <td className="tnum px-4 py-2 text-[12px] text-muted-foreground">
                      {material.batchNo ?? '—'}
                    </td>
                    <td className="tnum px-4 py-2 text-[12px] text-muted-foreground">
                      {material.validUntil ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-[11px] text-muted-foreground">
                      {material.qualityFiles ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Dialog open={solutionOpen} onOpenChange={(open) => (!open ? setSolutionOpen(false) : null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[15px]">
              {solutionForm.parentSolutionId ? '基于现有方案创建新版本' : '新建技术方案'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block space-y-1 text-[12px]">
              <span className="text-muted-foreground">方案名称 *</span>
              <Input
                value={solutionForm.name}
                onChange={(event) =>
                  setSolutionForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="如 高耐盐雾富锌底漆配方方案"
              />
            </label>
            <label className="block space-y-1 text-[12px]">
              <span className="text-muted-foreground">方案内容 / 配方与工艺</span>
              <Textarea
                rows={4}
                value={solutionForm.content}
                onChange={(event) =>
                  setSolutionForm((prev) => ({ ...prev, content: event.target.value }))
                }
                placeholder="原料体系、用量、关键工艺参数等"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-[12px]">
                <span className="text-muted-foreground">变更项</span>
                <Textarea
                  rows={2}
                  value={solutionForm.changeItems}
                  onChange={(event) =>
                    setSolutionForm((prev) => ({ ...prev, changeItems: event.target.value }))
                  }
                  placeholder="相对上一版本调整了哪些内容"
                />
              </label>
              <label className="block space-y-1 text-[12px]">
                <span className="text-muted-foreground">调整原因</span>
                <Textarea
                  rows={2}
                  value={solutionForm.changeReason}
                  onChange={(event) =>
                    setSolutionForm((prev) => ({ ...prev, changeReason: event.target.value }))
                  }
                  placeholder="为什么调整"
                />
              </label>
            </div>
            <label className="block space-y-1 text-[12px]">
              <span className="text-muted-foreground">对应实验结果</span>
              <Textarea
                rows={2}
                value={solutionForm.experimentResult}
                onChange={(event) =>
                  setSolutionForm((prev) => ({ ...prev, experimentResult: event.target.value }))
                }
                placeholder="引用支撑本方案的实验编号与结论"
              />
            </label>
            {formError ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                {formError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSolutionOpen(false)}>
              取消
            </Button>
            <Button size="sm" disabled={solutionMutation.isPending} onClick={submitSolution}>
              {solutionMutation.isPending ? '保存中…' : '保存方案'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={materialOpen} onOpenChange={(open) => (!open ? setMaterialOpen(false) : null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[15px]">新增材料档案</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">物料名称 *</span>
              <Input
                value={materialForm.name}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="如 片状锌粉"
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">规格</span>
              <Input
                value={materialForm.spec}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, spec: event.target.value }))
                }
                placeholder="如 500 目"
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">生产厂家</span>
              <Input
                value={materialForm.manufacturer}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, manufacturer: event.target.value }))
                }
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">供应商</span>
              <Input
                value={materialForm.supplier}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, supplier: event.target.value }))
                }
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">批号</span>
              <Input
                value={materialForm.batchNo}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, batchNo: event.target.value }))
                }
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">有效期</span>
              <DateField
                value={materialForm.validUntil}
                onChange={(value) => setMaterialForm((prev) => ({ ...prev, validUntil: value }))}
                placeholder="选择有效期"
              />
            </label>
            <label className="space-y-1 text-[12px] sm:col-span-2">
              <span className="text-muted-foreground">采购信息</span>
              <Input
                value={materialForm.purchaseInfo}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, purchaseInfo: event.target.value }))
                }
                placeholder="采购单号、到货日期等"
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">质量文件</span>
              <Input
                value={materialForm.qualityFiles}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, qualityFiles: event.target.value }))
                }
                placeholder="质检报告编号或说明"
              />
            </label>
            <label className="space-y-1 text-[12px]">
              <span className="text-muted-foreground">技术文件</span>
              <Input
                value={materialForm.techFiles}
                onChange={(event) =>
                  setMaterialForm((prev) => ({ ...prev, techFiles: event.target.value }))
                }
                placeholder="TDS / MSDS 编号或说明"
              />
            </label>
            {formError ? (
              <p className="sm:col-span-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                {formError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setMaterialOpen(false)}>
              取消
            </Button>
            <Button size="sm" disabled={materialMutation.isPending} onClick={submitMaterial}>
              {materialMutation.isPending ? '保存中…' : '保存材料'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AssetsTab;
