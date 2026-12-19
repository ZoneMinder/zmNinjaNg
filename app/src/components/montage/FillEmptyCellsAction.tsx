/**
 * The Layout menu's Fill empty cells (refs #643): puts the monitors in no cell
 * into a locked template's empty cells. A dropdown item in the menu, a button
 * in the phone sheet.
 */

import { useTranslation } from 'react-i18next';
import { ListPlus } from 'lucide-react';
import { Button } from '../ui/button';
import { DropdownMenuItem } from '../ui/dropdown-menu';

interface FillEmptyCellsActionProps {
  variant: 'menu' | 'sheet';
  onFill: () => void;
}

export function FillEmptyCellsAction({ variant, onFill }: FillEmptyCellsActionProps) {
  const { t } = useTranslation();
  const content = (
    <>
      <ListPlus className="h-4 w-4 mr-2" />
      {t('montage.fill_empty_cells')}
    </>
  );
  if (variant === 'menu') {
    return (
      <DropdownMenuItem onClick={onFill} data-testid="montage-fill-empty-cells">
        {content}
      </DropdownMenuItem>
    );
  }
  return (
    <Button variant="outline" className="w-full justify-start" onClick={onFill} data-testid="montage-fill-empty-cells">
      {content}
    </Button>
  );
}
