/**
 * Grid Layout Controls
 *
 * Montage wrapper around GridColumnsMenu.
 * Adds save/load/delete layout menu sections and dialogs, and the
 * templates (refs #631). No template item is ever shown as checked; the
 * page names the Layout button after the last one applied, as it does for a
 * loaded saved layout. The Templates section's lock button keeps a template's
 * cells fixed; pressed before a pick, it locks the next template applied.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { LayoutDashboard, GripVertical, Save, Trash2, Bookmark, Lock, LockOpen } from 'lucide-react';
import { FillEmptyCellsAction } from './FillEmptyCellsAction';
import { toast } from 'sonner';
import type { Layout } from 'react-grid-layout';
import { GridColumnsMenu, CustomColumnsDialog } from '../common/GridColumnsMenu';
import { TEMPLATES, type TemplateConfig } from './templates';
import { TemplateIcon } from './TemplateIcon';

/** A column preset's icon: a two-row template with that many columns, drawn
 *  like the template thumbnails below it. Two rows make it read as a grid of
 *  tiles rather than stripes. */
const columnsIcon = (cols: number) => {
  const config: TemplateConfig = {
    cols,
    rows: 2,
    cells: Array.from({ length: cols * 2 }, (_, n) => ({
      i: String(n),
      x: n % cols,
      y: Math.floor(n / cols),
      w: 1,
      h: 1,
    })),
  };
  return function ColumnsIcon({ className }: { className?: string }) {
    return <TemplateIcon config={config} className={className} />;
  };
};
const COLUMN_ICONS = [1, 2, 3, 4, 5].map(columnsIcon);

/** Template ids (t1, t2, ...) with the number the user sees. */
const TEMPLATE_ENTRIES = Object.entries(TEMPLATES).map(([id, config]) => ({
  id,
  config,
  number: id.replace('t', ''),
}));

interface SavedLayout {
  name: string;
  layout: Layout[];
  displayCols: number;
}

interface GridLayoutControlsProps {
  isMobile: boolean;
  gridCols: number;
  activeLayoutName: string | null;
  onApplyGridLayout: (cols: number) => void;
  savedLayouts: SavedLayout[];
  onSaveLayout: (name: string) => void;
  onLoadLayout: (saved: SavedLayout) => void;
  onDeleteLayout: (index: number) => void;
  /** `name` is the template's short translated name, for the Layout button. */
  onApplyTemplate: (config: TemplateConfig, name: string) => void;
  /** The template lock: off, armed (on, no template applied yet, so the next
   *  one applies locked), or on (the applied template is locked). */
  templateLock: 'off' | 'armed' | 'on';
  onToggleTemplateLock: () => void;
  /** Puts free monitors in a locked template's empty cells. Absent when no
   *  cell is empty or no monitor is free, which hides the action. */
  onFillEmptyCells?: () => void;
}

export function GridLayoutControls({
  isMobile,
  gridCols,
  activeLayoutName,
  onApplyGridLayout,
  savedLayouts,
  onSaveLayout,
  onLoadLayout,
  onDeleteLayout,
  onApplyTemplate,
  templateLock,
  onToggleTemplateLock,
  onFillEmptyCells,
}: GridLayoutControlsProps) {
  const { t } = useTranslation();
  const [isCustomGridDialogOpen, setIsCustomGridDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [customCols, setCustomCols] = useState<string>(gridCols.toString());
  const [saveName, setSaveName] = useState('');

  const handleCustomGridSubmit = () => {
    const cols = parseInt(customCols, 10);

    if (isNaN(cols) || cols < 1 || cols > 10) {
      toast.error(t('montage.invalid_columns'));
      return;
    }

    onApplyGridLayout(cols);
    setIsCustomGridDialogOpen(false);
  };

  const handleSaveSubmit = () => {
    const name = saveName.trim();
    if (!name) {
      toast.error(t('montage.save_name_required'));
      return;
    }
    onSaveLayout(name);
    setSaveName('');
    setIsSaveDialogOpen(false);
    toast.success(t('montage.layout_saved', { name }));
  };

  const handleDeleteLayout = (index: number, name: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onDeleteLayout(index);
    toast.success(t('montage.layout_deleted', { name }));
  };

  const templateName = (number: string) => t('montage.template_number', { number });
  // The Layout button's short name for an applied template, such as T6.
  const templateShortName = (number: string) => t('montage.template_short', { number });

  const lockPressed = templateLock !== 'off';
  const lockLabel = t(lockPressed ? 'montage.unlock_template' : 'montage.lock_template');
  const LockIcon = lockPressed ? Lock : LockOpen;

  const presets = [
    { cols: 1, icon: COLUMN_ICONS[0], label: t('montage.1col'), testId: 'montage-grid-preset-1' },
    { cols: 2, icon: COLUMN_ICONS[1], label: t('montage.2col'), testId: 'montage-grid-preset-2' },
    { cols: 3, icon: COLUMN_ICONS[2], label: t('montage.3col'), testId: 'montage-grid-preset-3' },
    { cols: 4, icon: COLUMN_ICONS[3], label: t('montage.4col'), testId: 'montage-grid-preset-4' },
    { cols: 5, icon: COLUMN_ICONS[4], label: t('montage.5col'), testId: 'montage-grid-preset-5' },
  ];

  return (
    <>
      <GridColumnsMenu
        isMobile={isMobile}
        gridCols={gridCols}
        title={t('montage.layout')}
        triggerIcon={LayoutDashboard}
        triggerLabel={activeLayoutName || `${gridCols} ${t('montage.columns_label')}`}
        triggerBadge={
          templateLock === 'on' ? (
            <Lock
              // The button sizes every svg to 16px; this one sits inside another.
              className="!size-2.5"
              strokeWidth={3}
              role="img"
              aria-label={t('montage.template_locked')}
              data-testid="montage-template-locked-icon"
            >
              <title>{t('montage.template_locked')}</title>
            </Lock>
          ) : undefined
        }
        triggerTestId="montage-layout-trigger"
        showGridColsAttr
        presets={presets}
        presetsLabel={t('montage.columns_section')}
        customIcon={GripVertical}
        customLabel={t('montage.custom')}
        onApplyGridLayout={onApplyGridLayout}
        onCustomSelect={() => setIsCustomGridDialogOpen(true)}
        renderSheetExtras={(closeSheet) => (
          <>
            {savedLayouts.length > 0 && (
              <>
                <div className="text-xs font-medium text-muted-foreground pt-2 px-1">
                  {t('montage.saved_layouts')}
                </div>
                {savedLayouts.map((saved, index) => (
                  <div key={index} className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      onClick={() => {
                        onLoadLayout(saved);
                        closeSheet();
                      }}
                      className="justify-start flex-1"
                      data-testid={`montage-load-layout-sheet-${index}`}
                    >
                      <Bookmark className="h-4 w-4 mr-2" />
                      {saved.name}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive shrink-0"
                      title={`${t('common.delete')}: ${saved.name}`}
                      aria-label={`${t('common.delete')}: ${saved.name}`}
                      onClick={(e) => handleDeleteLayout(index, saved.name, e)}
                      data-testid={`montage-delete-layout-sheet-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </>
            )}
            <Button
              variant="outline"
              onClick={() => {
                closeSheet();
                setIsSaveDialogOpen(true);
              }}
              className="justify-start"
              data-testid="montage-save-layout-sheet-trigger"
            >
              <Save className="h-4 w-4 mr-2" />
              {t('montage.save_layout')}
            </Button>
            <div className="flex items-center justify-between gap-2 pt-2 px-1">
              <span className="text-xs font-medium text-muted-foreground">{t('montage.templates')}</span>
              <Button
                variant={lockPressed ? 'default' : 'outline'}
                size="icon"
                className="h-8 w-8"
                aria-pressed={lockPressed}
                aria-label={lockLabel}
                title={lockLabel}
                onClick={onToggleTemplateLock}
                data-testid="montage-template-lock"
              >
                <LockIcon className="h-4 w-4" />
              </Button>
            </div>
            {onFillEmptyCells && (
              <FillEmptyCellsAction variant="sheet" onFill={() => { onFillEmptyCells(); closeSheet(); }} />
            )}
            <div role="group" aria-label={t('montage.templates')} className="grid grid-cols-4 gap-2">
              {TEMPLATE_ENTRIES.map(({ id, config, number }) => (
                <Button
                  key={id}
                  variant="outline"
                  aria-label={templateName(number)}
                  title={templateName(number)}
                  onClick={() => {
                    onApplyTemplate(config, templateShortName(number));
                    closeSheet();
                  }}
                  className="gap-1 px-2"
                  data-testid={`montage-template-option-${id}`}
                >
                  <span className="text-[10px] font-mono leading-none">{number}.</span>
                  <TemplateIcon config={config} className="!size-6" />
                </Button>
              ))}
            </div>
          </>
        )}
        renderMenuExtras={() => (
          <>
            {savedLayouts.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs">
                  {t('montage.saved_layouts')}
                </DropdownMenuLabel>
                {/* Load and delete are sibling items: Radix moves focus
                    between items only, so a button inside the load item was
                    out of the keyboard's reach. */}
                {savedLayouts.map((saved, index) => (
                  <div key={index} className="flex items-center">
                    <DropdownMenuItem
                      onClick={() => onLoadLayout(saved)}
                      className="min-w-0 flex-1"
                      data-testid={`montage-load-layout-menu-${index}`}
                    >
                      <Bookmark className="h-4 w-4 mr-2 shrink-0" />
                      <span className="truncate" title={saved.name}>{saved.name}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => handleDeleteLayout(index, saved.name)}
                      className="shrink-0 text-destructive focus:text-destructive"
                      title={`${t('common.delete')}: ${saved.name}`}
                      aria-label={`${t('common.delete')}: ${saved.name}`}
                      data-testid={`montage-delete-layout-menu-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </DropdownMenuItem>
                  </div>
                ))}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setIsSaveDialogOpen(true)} data-testid="montage-save-layout-menu-trigger">
              <Save className="h-4 w-4 mr-2" />
              {t('montage.save_layout')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="flex items-center justify-between gap-2 pr-1">
              <DropdownMenuLabel className="text-xs">{t('montage.templates')}</DropdownMenuLabel>
              {/* A menu item, so the keyboard reaches it; the menu stays open
                  so the next pick can be a template. */}
              <DropdownMenuItem
                asChild
                onSelect={(e) => {
                  e.preventDefault();
                  onToggleTemplateLock();
                }}
              >
                <Button
                  variant={lockPressed ? 'default' : 'outline'}
                  size="icon"
                  aria-pressed={lockPressed}
                  aria-label={lockLabel}
                  title={lockLabel}
                  className="h-7 w-7"
                  data-testid="montage-template-lock"
                >
                  <LockIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuItem>
            </div>
            {onFillEmptyCells && <FillEmptyCellsAction variant="menu" onFill={onFillEmptyCells} />}
            <div role="group" aria-label={t('montage.templates')} className="grid grid-cols-2 gap-1">
              {TEMPLATE_ENTRIES.map(({ id, config, number }) => (
                <DropdownMenuItem
                  key={id}
                  onClick={() => onApplyTemplate(config, templateShortName(number))}
                  className="gap-2"
                  aria-label={templateName(number)}
                  title={templateName(number)}
                  data-testid={`montage-template-option-${id}`}
                >
                  <span className="text-[10px] font-mono leading-none">{number}.</span>
                  <TemplateIcon config={config} className="!size-6" />
                </DropdownMenuItem>
              ))}
            </div>
          </>
        )}
      />
      <CustomColumnsDialog
        open={isCustomGridDialogOpen}
        onOpenChange={setIsCustomGridDialogOpen}
        value={customCols}
        onValueChange={setCustomCols}
        onSubmit={handleCustomGridSubmit}
        title={t('montage.custom_grid_title')}
        description={t('montage.custom_grid_desc')}
        columnsLabel={t('montage.columns_label')}
        applyLabel={t('montage.apply')}
      />
      <SaveLayoutDialog
        open={isSaveDialogOpen}
        onOpenChange={setIsSaveDialogOpen}
        name={saveName}
        setName={setSaveName}
        onSubmit={handleSaveSubmit}
      />
    </>
  );
}

interface SaveLayoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  setName: (value: string) => void;
  onSubmit: () => void;
}

function SaveLayoutDialog({
  open,
  onOpenChange,
  name,
  setName,
  onSubmit,
}: SaveLayoutDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('montage.save_layout')}</DialogTitle>
          <DialogDescription>{t('montage.save_layout_desc')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="layout-name">{t('montage.layout_name')}</Label>
            <Input
              id="layout-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSubmit();
              }}
              placeholder={t('montage.layout_name_placeholder')}
              // Focuses the only input inside a modal Dialog (not page-load
              // autofocus); Radix already traps and manages focus for the dialog.
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              data-testid="montage-save-layout-name-input"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="montage-save-layout-cancel">
            {t('common.cancel')}
          </Button>
          <Button onClick={onSubmit} data-testid="montage-save-layout-confirm">
            <Save className="h-4 w-4 mr-2" />
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
