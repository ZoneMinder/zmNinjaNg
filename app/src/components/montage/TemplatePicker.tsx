/**
 * TemplatePicker
 *
 * The "Templates" button in the montage toolbar: a dropdown listing every
 * template in TEMPLATES, each shown as "1. [icon]". Picking one turns it
 * on; the first item turns templates off (back to the normal montage grid).
 */

import { useTranslation } from 'react-i18next';
import { LayoutTemplate, LayoutGrid } from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { cn } from '../../lib/utils';
import { TEMPLATES } from './templates';
import { TemplateIcon } from './TemplateIcon';

interface TemplatePickerProps {
  activeTemplate: string | null;
  onSelect: (templateId: string | null) => void;
}

export function TemplatePicker({ activeTemplate, onSelect }: TemplatePickerProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant={activeTemplate ? 'default' : 'outline'}
          size="sm"
          className="h-8 sm:h-9"
          aria-pressed={!!activeTemplate}
          title={t('montage.template')}
          aria-label={t('montage.template')}
          data-testid="montage-template-toggle"
        >
          <LayoutTemplate className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">{t('montage.template')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="p-1 grid grid-cols-2 gap-1 w-auto"
        data-testid="montage-template-menu"
      >
        {/* "No template" — returns to the normal montage grid. */}
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={cn(
            'flex items-center gap-2 rounded px-2 py-1 cursor-pointer col-span-2',
            'hover:bg-accent hover:text-accent-foreground',
            !activeTemplate && 'bg-primary/10 ring-1 ring-primary'
          )}
          data-testid="montage-template-option-none"
        >
          <LayoutGrid className="h-4 w-4" />
          <span className="text-xs">{t('montage.template_none')}</span>
        </button>

        {Object.entries(TEMPLATES).map(([id, config]) => {
          const isActive = activeTemplate === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              title={id}
              className={cn(
                'flex items-center gap-2 rounded px-2 py-1 cursor-pointer',
                'hover:bg-accent hover:text-accent-foreground',
                isActive && 'bg-primary/10 ring-1 ring-primary'
              )}
              data-testid={`montage-template-option-${id}`}
            >
              <span className="text-[10px] font-mono leading-none">{id.replace('t', '')}.</span>
              <TemplateIcon config={config} className="h-6 w-6" />
            </button>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
