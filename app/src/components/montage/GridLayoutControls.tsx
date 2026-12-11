/**
 * Grid Layout Controls
 *
 * Montage wrapper around GridColumnsMenu.
 * Adds save/load/delete layout menu sections and dialogs, and the montage
 * templates (refs #631). Picking a template turns it on; picking a column
 * count or a saved layout is how the user leaves it, so there is no
 * "No template" item.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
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
import { LayoutDashboard, Grid2x2, Grid3x3, GripVertical, LayoutGrid, Save, Trash2, Bookmark } from 'lucide-react';
import { toast } from 'sonner';
import type { Layout } from 'react-grid-layout';
import { GridColumnsMenu, CustomColumnsDialog } from '../common/GridColumnsMenu';
import { TEMPLATES } from './templates';
import { TemplateIcon } from './TemplateIcon';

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
  /** Active template id, or null for the free-form grid. */
  activeTemplate: string | null;
  onSelectTemplate: (templateId: string) => void;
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
  activeTemplate,
  onSelectTemplate,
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

  const handleDeleteLayout = (index: number, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onDeleteLayout(index);
    toast.success(t('montage.layout_deleted', { name }));
  };

  const templateName = (number: string) => t('montage.template_number', { number });
  const activeTemplateNumber = TEMPLATE_ENTRIES.find((entry) => entry.id === activeTemplate)?.number;

  const presets = [
    { cols: 1, icon: LayoutGrid, label: t('montage.1col'), testId: 'montage-grid-preset-1' },
    { cols: 2, icon: Grid2x2, label: t('montage.2col'), testId: 'montage-grid-preset-2' },
    { cols: 3, icon: Grid3x3, label: t('montage.3col'), testId: 'montage-grid-preset-3' },
    { cols: 4, icon: LayoutGrid, label: t('montage.4col'), testId: 'montage-grid-preset-4' },
    { cols: 5, icon: LayoutGrid, label: t('montage.5col'), testId: 'montage-grid-preset-5' },
  ];

  return (
    <>
      <GridColumnsMenu
        isMobile={isMobile}
        gridCols={gridCols}
        title={t('montage.layout')}
        triggerIcon={LayoutDashboard}
        triggerLabel={
          activeTemplateNumber
            ? templateName(activeTemplateNumber)
            : activeLayoutName || `${gridCols} ${t('montage.columns_label')}`
        }
        triggerTestId="montage-layout-trigger"
        showGridColsAttr
        presets={presets}
        noActivePreset={!!activeTemplate}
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
            {/* Saving in a template would store the free-form layout, which
                is not what is on screen. */}
            {!activeTemplate && (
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
            )}
            <div className="text-xs font-medium text-muted-foreground pt-2 px-1">
              {t('montage.template')}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {TEMPLATE_ENTRIES.map(({ id, config, number }) => (
                <Button
                  key={id}
                  variant={activeTemplate === id ? 'default' : 'outline'}
                  aria-pressed={activeTemplate === id}
                  aria-label={templateName(number)}
                  title={templateName(number)}
                  onClick={() => {
                    onSelectTemplate(id);
                    closeSheet();
                  }}
                  className="gap-1 px-2"
                  data-testid={`montage-template-option-${id}`}
                >
                  <span className="text-[10px] font-mono leading-none">{number}.</span>
                  <TemplateIcon config={config} className="h-6 w-6" />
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
                {savedLayouts.map((saved, index) => (
                  <DropdownMenuItem
                    key={index}
                    onClick={() => onLoadLayout(saved)}
                    className="flex items-center justify-between"
                    data-testid={`montage-load-layout-menu-${index}`}
                  >
                    <span className="flex items-center">
                      <Bookmark className="h-4 w-4 mr-2" />
                      {saved.name}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      // Visible icon stays 20px (h-5 w-5); ::before expands
                      // the hit area to the 44px WCAG target size. refs #217.
                      className="relative h-5 w-5 text-destructive hover:text-destructive ml-2 shrink-0 before:absolute before:-inset-3 before:content-['']"
                      title={`${t('common.delete')}: ${saved.name}`}
                      aria-label={`${t('common.delete')}: ${saved.name}`}
                      onClick={(e) => handleDeleteLayout(index, saved.name, e)}
                      data-testid={`montage-delete-layout-menu-${index}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </DropdownMenuItem>
                ))}
              </>
            )}
            {!activeTemplate && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setIsSaveDialogOpen(true)} data-testid="montage-save-layout-menu-trigger">
                  <Save className="h-4 w-4 mr-2" />
                  {t('montage.save_layout')}
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs">{t('montage.template')}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={activeTemplate ?? ''}
              onValueChange={onSelectTemplate}
              className="grid grid-cols-2 gap-1"
            >
              {TEMPLATE_ENTRIES.map(({ id, config, number }) => (
                <DropdownMenuRadioItem
                  key={id}
                  value={id}
                  className="gap-2"
                  aria-label={templateName(number)}
                  title={templateName(number)}
                  data-testid={`montage-template-option-${id}`}
                >
                  <span className="text-[10px] font-mono leading-none">{number}.</span>
                  <TemplateIcon config={config} className="h-6 w-6" />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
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
