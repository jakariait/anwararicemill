import { Button } from '@/components/ui/button';
import RequirePermission from './RequirePermission.jsx';
import { Pencil, Printer, X } from 'lucide-react';

const OrderActionButtons = ({
  isEditMode,
  saving,
  onEditToggle,
  onPrint,
}) => {
  return (
    <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
      <RequirePermission permission="edit_orders">
        <Button
          type="button"
          variant="outline"
          onClick={onEditToggle}
          disabled={saving}
          className="h-10 flex-1 gap-2 sm:flex-none"
        >
          {isEditMode ? (
            <X className="size-4" aria-hidden="true" />
          ) : (
            <Pencil className="size-4" aria-hidden="true" />
          )}
          {isEditMode ? 'Cancel' : 'Edit Order'}
        </Button>
      </RequirePermission>

      <Button
        type="button"
        variant="ghost"
        onClick={onPrint}
        className="h-10 flex-1 gap-2 sm:flex-none"
      >
        <Printer className="size-4" aria-hidden="true" />
        Print Invoice
      </Button>
    </div>
  );
};

export default OrderActionButtons;