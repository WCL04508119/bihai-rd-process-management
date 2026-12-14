import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AppUserSelect } from '@client/src/components/common/AppUserSelect';
import SectionCard from '@client/src/components/common/SectionCard';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Textarea } from '@client/src/components/ui/textarea';
import FieldBlock from '@client/src/pages/projects/forms/FieldBlock';

export interface RequirementDraft {
  enabled: boolean;
  title: string;
  background: string;
  customerNeed: string;
  targetProduct: string;
  proposerId: string | null;
  source: string;
  note: string;
}

export const EMPTY_REQUIREMENT: RequirementDraft = {
  enabled: true,
  title: '',
  background: '',
  customerNeed: '',
  targetProduct: '',
  proposerId: null,
  source: '',
  note: '',
};

interface RequirementSectionProps {
  value: RequirementDraft;
  onChange: (patch: Partial<RequirementDraft>) => void;
}

const RequirementSection = ({ value, onChange }: RequirementSectionProps) => {
  const [expanded, setExpanded] = useState(true);

  return (
    <SectionCard
      eyebrow="Section A"
      title="研发需求登记"
      description="记录需求来源与客户诉求，立项后可在项目详情回看。"
      actions={
        <div className="flex items-center gap-2">
          <Checkbox
            id="requirement-enabled"
            checked={value.enabled}
            onCheckedChange={(checked) => onChange({ enabled: checked === true })}
          />
          <Label
            htmlFor="requirement-enabled"
            className="text-[12px] font-normal text-muted-foreground"
          >
            同步登记研发需求
          </Label>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label={expanded ? '折叠研发需求登记' : '展开研发需求登记'}
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            <ChevronDown
              className={`size-4 text-muted-foreground transition-transform duration-200 ${
                expanded ? '' : '-rotate-90'
              }`}
            />
          </Button>
        </div>
      }
    >
      {!expanded ? (
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          研发需求登记已折叠，展开后可继续填写。
        </p>
      ) : value.enabled ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldBlock label="需求标题" htmlFor="requirement-title">
            <Input
              id="requirement-title"
              value={value.title}
              placeholder="如 耐高温防腐涂层开发"
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </FieldBlock>
          <FieldBlock label="需求来源" htmlFor="requirement-source">
            <Input
              id="requirement-source"
              value={value.source}
              placeholder="如 客户反馈 / 内部讨论 / 招标要求"
              onChange={(event) => onChange({ source: event.target.value })}
            />
          </FieldBlock>
          <FieldBlock label="目标产品" htmlFor="requirement-product">
            <Input
              id="requirement-product"
              value={value.targetProduct}
              placeholder="如 环氧富锌底漆"
              onChange={(event) => onChange({ targetProduct: event.target.value })}
            />
          </FieldBlock>
          <FieldBlock label="提出人" hint="姓名由服务端按用户 ID 补全">
            <AppUserSelect
              value={value.proposerId}
              onChange={(next) => onChange({ proposerId: next })}
              placeholder="搜索并选择提出人"
            />
          </FieldBlock>
          <FieldBlock label="研发背景" htmlFor="requirement-background" className="sm:col-span-2">
            <Textarea
              id="requirement-background"
              className="min-h-20"
              value={value.background}
              placeholder="需求产生的背景、现有方案的不足"
              onChange={(event) => onChange({ background: event.target.value })}
            />
          </FieldBlock>
          <FieldBlock label="客户需求" htmlFor="requirement-need" className="sm:col-span-2">
            <Textarea
              id="requirement-need"
              className="min-h-20"
              value={value.customerNeed}
              placeholder="客户提出的性能、工期、成本或施工要求"
              onChange={(event) => onChange({ customerNeed: event.target.value })}
            />
          </FieldBlock>
          <FieldBlock label="备注" htmlFor="requirement-note" className="sm:col-span-2">
            <Textarea
              id="requirement-note"
              className="min-h-16"
              value={value.note}
              placeholder="其他需要记录的信息"
              onChange={(event) => onChange({ note: event.target.value })}
            />
          </FieldBlock>
        </div>
      ) : (
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          未勾选「同步登记研发需求」时仅保存立项信息，不生成需求记录；之后可在项目详情中补录。
        </p>
      )}
    </SectionCard>
  );
};

export default RequirementSection;
