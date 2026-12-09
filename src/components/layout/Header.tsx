
import React, { useState, useRef, useEffect } from 'react';
import {
  Cpu,
  Palette,
  Check,
  UserCircle,
} from 'lucide-react';
import { useTheme } from '../../context/useTheme';

export type NavModule =
  | 'dashboard'
  | 'paging'
  | 'segmentation'
  | 'virtual-memory'
  | 'replacement'
  | 'allocation'
  | 'analytics';

const navItems: { id: NavModule; label: string }[] = [
  { id: 'dashboard', label: 'Studio Overview' },
  { id: 'paging', label: 'Paging Lab' },
  { id: 'segmentation', label: 'Segmentation' },
  { id: 'virtual-memory', label: 'Virtual Memory' },
  { id: 'replacement', label: 'Page Replacement' },
  { id: 'allocation', label: 'Dynamic Allocation' },
  { id: 'analytics', label: 'Analytics' },
];

interface HeaderProps {
  activeModule: NavModule | null;
  onSelectModule: (module: NavModule) => void;
  onOpenProfile?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  onSelectModule,
  onOpenProfile,
}) => {
  const { theme, setTheme, themeNames } = useTheme();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const themeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setThemeMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && themeMenuOpen) {
        setThemeMenuOpen(false);
        themeButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [themeMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">

        {/* Workspace home */}
        <button
          type="button"
          className="flex items-center gap-2 sm:gap-3 bg-transparent p-0 text-left"
          onClick={() => onSelectModule('dashboard')}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] text-[var(--color-accent-primary)]">
            <Cpu aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="text-base font-semibold tracking-tight">MemoryFlow</span>
        </button>

        {/* Desktop navigation */}
        <nav
          className="hidden min-w-0 flex-1 overflow-x-auto lg:flex items-center gap-1.5 p-1 rounded-xl bg-[var(--color-bg-surface-elevated)] border border-[var(--color-border-subtle)]"
          aria-label="Main Navigation"
        >
          {navItems.map((item) => {
            const isActive = activeModule === item.id;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectModule(item.id)}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--color-accent-primary)',
                        color: 'var(--color-accent-contrast)',
                      }
                    : undefined
                }
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-[transform,box-shadow] duration-150 ${
                  isActive
                    ? 'font-semibold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)]'
                }`}
              >
                <span>{item.label}</span>

              </button>
            );
          })}
        </nav>

        {/* Right Action Utilities */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">

          {/* Theme Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              ref={themeButtonRef}
              type="button"
              onClick={() => setThemeMenuOpen(!themeMenuOpen)}
              className="flex min-h-10 min-w-10 items-center gap-2 px-2 py-1.5 sm:px-2.5 rounded-lg border border-[var(--color-border-medium)] bg-[var(--color-bg-surface-elevated)] text-[var(--color-text-main)] hover:border-[var(--color-accent-primary)] transition text-xs font-medium"
              title="Switch Visual Theme"
              aria-expanded={themeMenuOpen}
              aria-controls={themeMenuOpen ? 'theme-options' : undefined}
              aria-label={`Switch visual theme: ${theme}`}
            >
              <Palette className="w-3.5 h-3.5 text-[var(--color-accent-primary)]" />
              <span className="hidden sm:inline capitalize">{theme}</span>
            </button>

            {themeMenuOpen && (
              <div
                id="theme-options"
                className="absolute right-0 mt-2 w-56 rounded-xl glass-panel shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-2 py-1.5 text-[10px] font-semibold text-[var(--color-text-subtle)] uppercase tracking-wider">
                  Theme
                </div>

                {themeNames.map((t) => {
                  const isSelected = theme === t.id;

                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setTheme(t.id);
                        setThemeMenuOpen(false);
                        themeButtonRef.current?.focus();
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-xs transition mb-0.5 ${
                        isSelected
                          ? 'bg-[var(--color-bg-muted)] text-[var(--color-text-main)] font-semibold'
                          : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg-surface-elevated)] hover:text-[var(--color-text-main)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full border border-white/20 shadow-sm"
                          style={{ backgroundColor: t.accentColor }}
                        />

                        <span>{t.label}</span>
                      </div>

                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[var(--color-accent-primary)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {onOpenProfile ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1.5 px-2 py-1.5 sm:px-2.5 rounded-lg border border-[var(--color-border-medium)] bg-[var(--color-bg-surface-elevated)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:border-[var(--color-accent-primary)] transition text-xs font-medium"
            title="View Profile"
            aria-label="View Profile"
          >
            <UserCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Profile</span>
          </button>
          ) : (
            <a href="?view=account" className="rounded-lg px-2 py-1.5 text-xs font-medium underline">Sign in</a>
          )}

        </div>
      </div>

      {/* Mobile Sub-Navigation Bar */}
      <nav
        className="flex lg:hidden overflow-x-auto gap-1 pt-2 pb-1 no-scrollbar border-t border-[var(--color-border-subtle)] mt-2"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const isActive = activeModule === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectModule(item.id)}
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--color-accent-primary)',
                      color: 'var(--color-accent-contrast)',
                    }
                  : undefined
              }
              className={`min-h-10 whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-medium transition ${
                isActive
                  ? 'font-semibold shadow-sm'
                  : 'text-[var(--color-text-muted)] bg-[var(--color-bg-surface-elevated)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
