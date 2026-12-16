import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ImageComponent from '../componentGeneral/ImageComponent.jsx';
import { getVariantDisplayName } from '@/utils/variantDisplay.js';

const VariantSelectionDialog = ({
  open,
  onOpenChange,
  selectedProduct,
  onAddProduct,
}) => {
  if (!selectedProduct) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Select Variant for {selectedProduct?.name}</DialogTitle>
          <DialogDescription>
            Choose a variant to add to this order.
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-hidden rounded-lg border border-border/60">
          <Table aria-label="Product variants">
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead>Variant</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead className="w-28 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedProduct?.variants?.map((variant) => (
                <TableRow key={variant._id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="size-14 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted">
                        <ImageComponent
                          imageName={
                            variant.image || selectedProduct.thumbnailImage
                          }
                          className="h-full w-full object-cover"
                          skeletonHeight={56}
                          width={56}
                          height={56}
                          altName={selectedProduct?.name}
                        />
                      </div>
                      <span>{getVariantDisplayName(variant)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {variant.stock}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        onAddProduct(selectedProduct, variant);
                        onOpenChange(false);
                      }}
                      disabled={variant.stock < 1}
                      className="h-11 sm:h-8"
                    >
                      Add
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-11 sm:h-9"
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default VariantSelectionDialog;
