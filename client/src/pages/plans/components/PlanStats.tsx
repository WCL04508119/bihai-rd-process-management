interface PlanStatItem {
  key: string;
  label: string;
  value: number;
  hint: string;
  highlight?: boolean;
}

interface PlanStatsProps {
  planCount: number;
  linkedCount: number;
  inProgressCount: number;
  doneCount: number;
}

const PlanStats = ({ planCount, linkedCount, inProgressCount, doneCount }: PlanStatsProps) => {
  const items: PlanStatItem[] = [
    { key: 'total', label: '计划课题数', value: planCount, hint: '当前筛选范围' },
    { key: 'linked', label: '已关联实际项目', value: linkedCount, hint: '已建立项目档案', highlight: true },
    { key: 'progress', label: '进行中', value: inProgressCount, hint: '课题正在推进' },
    { key: 'done', label: '已完成', value: doneCount, hint: '课题已结项' },
  ];

  return (
    <div data-ai-section-type="card-stat" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.key} className="rounded-md border border-border bg-card p-4">
          <div className="text-[11px] leading-4 text-muted-foreground">{item.label}</div>
          <div
            className={`tnum mt-1 text-[24px] leading-tight ${
              item.highlight ? 'text-primary' : 'text-foreground'
            }`}
          >
            {item.value}
          </div>
          <div className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{item.hint}</div>
        </div>
      ))}
    </div>
  );
};

export default PlanStats;
