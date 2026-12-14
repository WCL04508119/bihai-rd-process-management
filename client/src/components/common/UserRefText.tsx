import { AppUserText } from './AppUserText';

interface UserRefTextProps {
  id: string | null;
  name: string | null;
  className?: string;
}

const UserRefText = ({ id, name, className = '' }: UserRefTextProps) => (
  <AppUserText id={id} name={name} className={className} />
);

export default UserRefText;
