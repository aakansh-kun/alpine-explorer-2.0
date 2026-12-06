import React from "react";

interface GlassCardProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function GlassCard({
  title,
  subtitle,
  icon,
  className = "",
  action,
  children,
}: GlassCardProps) {
  return (
    <section
      className={`glass-panel rounded-xl p-5 transition-colors duration-200 ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[#ebe8e0]/10">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <span className="text-[#4ca379] shrink-0">{icon}</span>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm font-semibold tracking-tight text-[#f2efe9] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-[#a8a69e] truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
