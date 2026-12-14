import { useQuery } from '@tanstack/react-query';
import { fetchProjects } from '@client/src/api/projects';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';

interface ProjectSelectProps {
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const ProjectSelect = ({
  value,
  onChange,
  placeholder = '选择研发项目',
  disabled = false,
  className = '',
}: ProjectSelectProps) => {
  const { data, isLoading } = useQuery({
    queryKey: ['projects', 'picker'],
    queryFn: () => fetchProjects({ page: 1, pageSize: 100 }),
    staleTime: 60_000,
  });

  const projects = data?.items ?? [];

  return (
    <Select value={value ?? undefined} onValueChange={onChange} disabled={disabled || isLoading}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? '加载项目…' : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {projects.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">
            暂无项目，请先建立项目档案
          </div>
        ) : (
          projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              <span className="tnum mr-2 text-[11px] text-muted-foreground">{project.code}</span>
              {project.name}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
};

export default ProjectSelect;
