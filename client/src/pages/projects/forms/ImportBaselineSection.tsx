import {
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  isProjectStage,
  type ProjectStage,
} from '@shared/api.interface';
import SectionCard from '@client/src/components/common/SectionCard';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Textarea } from '@client/src/components/ui/textarea';
import FieldBlock from '@client/src/pages/projects/forms/FieldBlock';

export interface BaselineDraft {
  objective: string;
  targetMetrics: string;
  stage: ProjectStage | '';
  completedWork: string;
  solution: string;
  results: string;
  reports: string;
  unresolved: string;
  nextPlan: string;
  note: string;
}

export const EMPTY_BASELINE: BaselineDraft = {
  objective: '',
  targetMetrics: '',
  stage: '',
  completedWork: '',
  solution: '',
  results: '',
  reports: '',
  unresolved: '',
  nextPlan: '',
  note: '',
};

export type BaselineFieldKey = 'objective' | 'stage' | 'completedWork' | 'nextPlan';

export const BASELINE_FIELD_IDS: Record<BaselineFieldKey, string> = {
  objective: 'import-field-objective',
  stage: 'import-field-stage',
  completedWork: 'import-field-completed-work',
  nextPlan: 'import-field-next-plan',
};

const STAGE_OPTIONS = PROJECT_STAGES.filter((stage) => stage !== 'closed');

interface ImportBaselineSectionProps {
  value: BaselineDraft;
  onChange: (patch: Partial<BaselineDraft>) => void;
  errors: Partial<Record<BaselineFieldKey, string>>;
}

const ImportBaselineSection = ({ value, onChange, errors }: ImportBaselineSectionProps) => (
  <SectionCard
    eyebrow="HIS-03"
    title="研发现状基线"
    description="按导入时的真实状态记录，后续从该阶段继续推进。"
  >
    <div className="grid gap-4 sm:grid-cols-2">
      <FieldBlock
        id={BASELINE_FIELD_IDS.objective}
        label="研发目标 / 产品用途"
        htmlFor="import-objective"
        required
        error={errors.objective}
        className="sm:col-span-2"
      >
        <Textarea
          id="import-objective"
          className="min-h-20"
          aria-invalid={Boolean(errors.objective)}
          value={value.objective}
          placeholder="该项目要达成的研发目标与产品最终用途"
          onChange={(event) => onChange({ objective: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock label="目标性能" htmlFor="import-target-metrics" className="sm:col-span-2">
        <Textarea
          id="import-target-metrics"
          className="min-h-16"
          value={value.targetMetrics}
          placeholder="如 耐盐雾 1000h、附着力 ≥ 5MPa、固含 ≥ 75%"
          onChange={(event) => onChange({ targetMetrics: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock
        id={BASELINE_FIELD_IDS.stage}
        label="当前阶段"
        htmlFor="import-stage"
        required
        error={errors.stage}
      >
        <Select
          value={value.stage}
          onValueChange={(next) => {
            if (isProjectStage(next)) onChange({ stage: next });
          }}
        >
          <SelectTrigger
            id="import-stage"
            className="w-full"
            aria-invalid={Boolean(errors.stage)}
          >
            <SelectValue placeholder="选择导入时所在阶段" />
          </SelectTrigger>
          <SelectContent>
            {STAGE_OPTIONS.map((stage) => (
              <SelectItem key={stage} value={stage}>
                {PROJECT_STAGE_LABELS[stage]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldBlock>

      <FieldBlock label="补充说明" htmlFor="import-note">
        <Textarea
          id="import-note"
          className="min-h-16"
          value={value.note}
          placeholder="导入原因、资料缺失情况等需说明的信息"
          onChange={(event) => onChange({ note: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock
        id={BASELINE_FIELD_IDS.completedWork}
        label="已完成工作"
        htmlFor="import-completed-work"
        required
        error={errors.completedWork}
        className="sm:col-span-2"
      >
        <Textarea
          id="import-completed-work"
          className="min-h-20"
          aria-invalid={Boolean(errors.completedWork)}
          value={value.completedWork}
          placeholder="已完成的实验、验证、中试或现场试用内容"
          onChange={(event) => onChange({ completedWork: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock
        label="最新技术方案或配方工艺"
        htmlFor="import-solution"
        className="sm:col-span-2"
      >
        <Textarea
          id="import-solution"
          className="min-h-20"
          value={value.solution}
          placeholder="当前采用的配方体系、工艺路线或技术方案要点"
          onChange={(event) => onChange({ solution: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock
        label="代表性实验结论及性能数据"
        htmlFor="import-results"
        className="sm:col-span-2"
      >
        <Textarea
          id="import-results"
          className="min-h-20"
          value={value.results}
          placeholder="关键实验的结论与可追溯的性能数据"
          onChange={(event) => onChange({ results: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock label="已有报告" htmlFor="import-reports" className="sm:col-span-2">
        <Textarea
          id="import-reports"
          className="min-h-16"
          value={value.reports}
          placeholder="已有的检测报告、验证报告、中试总结等清单"
          onChange={(event) => onChange({ reports: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock label="未解决问题" htmlFor="import-unresolved" className="sm:col-span-2">
        <Textarea
          id="import-unresolved"
          className="min-h-16"
          value={value.unresolved}
          placeholder="当前仍存在的技术、工艺或应用问题"
          onChange={(event) => onChange({ unresolved: event.target.value })}
        />
      </FieldBlock>

      <FieldBlock
        id={BASELINE_FIELD_IDS.nextPlan}
        label="后续研发计划"
        htmlFor="import-next-plan"
        required
        error={errors.nextPlan}
        className="sm:col-span-2"
      >
        <Textarea
          id="import-next-plan"
          className="min-h-20"
          aria-invalid={Boolean(errors.nextPlan)}
          value={value.nextPlan}
          placeholder="下一阶段的实验安排、验证目标与时间节点"
          onChange={(event) => onChange({ nextPlan: event.target.value })}
        />
      </FieldBlock>
    </div>
  </SectionCard>
);

export default ImportBaselineSection;
