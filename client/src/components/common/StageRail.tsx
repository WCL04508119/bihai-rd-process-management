import {
  PROJECT_STAGES,
  PROJECT_STAGE_LABELS,
  type ProjectStage,
} from '@shared/api.interface';

interface StageRailProps {
  current: ProjectStage;
  onSelect?: (stage: ProjectStage) => void;
  showClosed?: boolean;
}

const StageRail = ({ current, onSelect, showClosed = true }: StageRailProps) => {
  const currentIndex = PROJECT_STAGES.indexOf(current);
  const stages = showClosed ? PROJECT_STAGES : PROJECT_STAGES.filter((s) => s !== 'closed');

  return (
    <div className="stage-rail space-y-3">
      {stages.map((stage) => {
        const index = PROJECT_STAGES.indexOf(stage);
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
        const label = PROJECT_STAGE_LABELS[stage];
        const content = (
          <>
            <span className="stage-rail-node" data-state={state} style={{ top: 6 }} />
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[12px] leading-5 ${
                  state === 'current'
                    ? 'font-medium text-foreground'
                    : state === 'done'
                      ? 'text-foreground/80'
                      : 'text-muted-foreground'
                }`}
              >
                {label}
              </span>
              <span className="tnum text-[10px] text-muted-foreground">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>
          </>
        );
        return onSelect ? (
          <button
            key={stage}
            type="button"
            onClick={() => onSelect(stage)}
            className="relative block w-full text-left transition-opacity hover:opacity-80"
          >
            {content}
          </button>
        ) : (
          <div key={stage} className="relative">
            {content}
          </div>
        );
      })}
    </div>
  );
};

export default StageRail;
