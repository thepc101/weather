import { GlassIconButton } from './GlassSurface';
import { Icon } from './icons';

interface TopBarProps {
  onOpenSidebar: () => void;
  onOpenSearch: () => void;
}

export function TopBar({ onOpenSidebar, onOpenSearch }: TopBarProps) {
  return (
    <div className="top-bar">
      <div className="top-bar__inner">
        <GlassIconButton
          label="Open locations"
          onClick={onOpenSidebar}
          className="top-bar__menu"
        >
          <Icon name="list" size={19} strokeWidth={1.8} />
        </GlassIconButton>
        <span className="top-bar__spacer" />
        <GlassIconButton label="Search for a city" onClick={onOpenSearch} className="top-bar__search">
          <Icon name="search" size={18} strokeWidth={1.9} />
        </GlassIconButton>
      </div>
    </div>
  );
}
