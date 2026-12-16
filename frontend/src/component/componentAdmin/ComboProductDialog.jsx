import { useCallback, useImperativeHandle, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import ComboProductSelector from '../componentGeneral/ComboProductSelector.jsx';
import { getVariantDisplayName } from '@/utils/variantDisplay.js';
import { cn } from '@/lib/utils';

const ComboProductDialog = ({
  open,
  onOpenChange,
  comboProduct,
  comboVariant,
  onVariantSelect,
  onAddComboProduct,
  onClose,
}) => {
  const comboSelectorRef = useRef(null);

  useImperativeHandle(
    comboSelectorRef,
    () => ({
      validate: () => comboSelectorRef.current?.validate?.() ?? false,
      getPayload: () => comboSelectorRef.current?.getPayload?.() ?? [],
    }),
    [],
  );

  const handleClose = useCallback(() => {
    onClose();
    onOpenChange(false);
  }, [onClose, onOpenChange]);

  if (!comboProduct) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-hidden p-4 sm:max-w-2xl sm:p-6">
        <DialogHeader className="shrink-0 space-y-1.5 pr-8 text-left">
          <DialogTitle className="text-lg leading-snug">
            Add Combo Product: {comboProduct?.name}
          </DialogTitle>
          <DialogDescription>
            {comboProduct?.variants?.length > 0
              ? 'Select a combo pack option, then choose the included products.'
              : 'Choose the products included in this combo.'}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          {comboProduct?.variants?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Combo pack option
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {comboProduct.variants.map((variant) => {
                  const isSelected =
                    String(comboVariant?._id) === String(variant._id);
                  const outOfStock = Number(variant.stock || 0) < 1;

                  return (
                    <button
                      key={variant._id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onVariantSelect(variant)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                        isSelected
                          ? 'border-primary bg-primary/5 font-semibold text-primary'
                          : 'border-border bg-background hover:border-primary/50',
                      )}
                    >
                      <span>{getVariantDisplayName(variant)}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {outOfStock
                          ? 'Out of stock'
                          : `Tk. ${Number(variant.discount || variant.price || 0).toLocaleString()}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <ComboProductSelector
            ref={comboSelectorRef}
            product={comboProduct}
            selectedVariant={comboVariant}
          />
        </div>

        <DialogFooter className="shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="h-11 sm:h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onAddComboProduct}
            disabled={comboProduct?.variants?.length > 0 && !comboVariant}
            className="h-11 sm:h-9"
          >
            Add to Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ComboProductDialog;
