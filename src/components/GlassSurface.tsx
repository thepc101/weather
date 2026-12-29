import type { ReactNode } from 'react';

interface GlassSurfaceProps {
  children: ReactNode;
  hostClassName?: string;
  cornerRadius?: number;
}

/**
 * Clean Apple-style glass material: frosted backdrop blur, layered specular
 * sheen, hairline rim, and crisp foreground content.
 */
export function GlassSurface({ children, hostClassName, cornerRadius = 28 }: GlassSurfaceProps) {
  return (
    <div
      className={`glass-surface${hostClassName ? ` ${hostClassName}` : ''}`}
      style={{ borderRadius: `${cornerRadius}px` }}
    >
      <div className="glass-surface__material" aria-hidden="true" />
      <div className="glass-surface__content">{children}</div>
    </div>
  );
}

interface GlassIconButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  size?: number;
}

/** Circular frosted-glass icon button for floating toolbar controls. */
export function GlassIconButton({
  label,
  onClick,
  children,
  className,
  size = 44,
}: GlassIconButtonProps) {
  return (
    <button
      type="button"
      className={`glass-icon-btn${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
