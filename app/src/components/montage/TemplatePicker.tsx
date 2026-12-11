/**
 * TemplatePicker
 *
 * The "Templates" button in the montage toolbar: a dropdown listing every
 * template in TEMPLATES as a radio item, each shown as "1. [icon]" and named
 * "Template 1" for screen readers. Picking one turns it on and closes the
 * menu; the first item turns templates off (back to the normal montage grid).
 */

import { useTranslation } from 'react-i18next';
import { LayoutTemplate, LayoutGrid } from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { TEMPLATES } from './templates';
import { TemplateIcon } from './TemplateIcon';

/** Radio value for "No template"; template ids are t1, t2, ... */
const NO_TEMPLATE = 'none';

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
      <DropdownMenuContent align="start" className="w-auto" data-testid="montage-template-menu">
        <DropdownMenuRadioGroup
          value={activeTemplate ?? NO_TEMPLATE}
          onValueChange={(value) => onSelect(value === NO_TEMPLATE ? null : value)}
          className="grid grid-cols-2 gap-1"
        >
          {/* "No template": returns to the normal montage grid. */}
          <DropdownMenuRadioItem
            value={NO_TEMPLATE}
            className="col-span-2 gap-2"
            data-testid="montage-template-option-none"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="text-xs">{t('montage.template_none')}</span>
          </DropdownMenuRadioItem>
          {Object.entries(TEMPLATES).map(([id, config]) => {
            const number = id.replace('t', '');
            return (
              <DropdownMenuRadioItem
                key={id}
                value={id}
                className="gap-2"
                aria-label={t('montage.template_number', { number })}
                title={t('montage.template_number', { number })}
                data-testid={`montage-template-option-${id}`}
              >
                <span className="text-[10px] font-mono leading-none">{number}.</span>
                <TemplateIcon config={config} className="h-6 w-6" />
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
