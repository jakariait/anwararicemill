import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Trash2,
  Loader2,
  Pencil,
  BadgeCheck,
  Factory,
  FlaskConical,
  Truck,
  Boxes,
  Package,
  ShieldCheck,
  Leaf,
  Scale,
} from 'lucide-react';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

// Icon keys must match the TrustBadge model enum on the backend
const ICON_OPTIONS = [
  { value: 'factory', label: 'Factory — own mill', Icon: Factory },
  { value: 'flask', label: 'Flask — lab tested', Icon: FlaskConical },
  { value: 'truck', label: 'Truck — delivery', Icon: Truck },
  { value: 'boxes', label: 'Boxes — bulk sacks', Icon: Boxes },
  { value: 'package', label: 'Package', Icon: Package },
  { value: 'shield', label: 'Shield — checked quality', Icon: ShieldCheck },
  { value: 'badge', label: 'Badge — certified', Icon: BadgeCheck },
  { value: 'leaf', label: 'Leaf — natural', Icon: Leaf },
  { value: 'scale', label: 'Scale — weighed', Icon: Scale },
];

const iconFor = (value) =>
  ICON_OPTIONS.find((option) => option.value === value)?.Icon || BadgeCheck;

const TrustAdmin = () => {
  const { token } = useAuthAdminStore();

  const [trustBadges, setTrustBadges] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingBadge, setEditingBadge] = useState(null);

  // form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('badge');
  const [sortOrder, setSortOrder] = useState('0');

  const fetchTrustBadges = async () => {
    try {
      const { data } = await axios.get(`${apiUrl}/trusts`);
      setTrustBadges(data.data || []);
    } catch {
      toast.error('Failed to load trust badges');
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchTrustBadges();
  }, []);

  const resetForm = () => {
    setEditingBadge(null);
    setTitle('');
    setDescription('');
    setIcon('badge');
    setSortOrder('0');
  };

  const applyBadge = async () => {
    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    if (!description.trim()) {
      toast.error('Please enter a description');
      return;
    }
    if (!icon) {
      toast.error('Please choose an icon');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      icon,
      sortOrder: Number(sortOrder) || 0,
    };
    const headers = { Authorization: `Bearer ${token}` };

    setSubmitting(true);
    try {
      if (editingBadge) {
        await axios.put(`${apiUrl}/trusts/${editingBadge._id}`, payload, {
          headers,
        });
        toast.success('Trust badge updated successfully!');
      } else {
        await axios.post(`${apiUrl}/trusts/create`, payload, { headers });
        toast.success('Trust badge added successfully!');
      }

      await fetchTrustBadges();
      resetForm();
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'An error occurred. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (badge) => {
    setEditingBadge(badge);
    setTitle(badge.title || '');
    setDescription(badge.description || '');
    setIcon(badge.icon || 'badge');
    setSortOrder(String(badge.sortOrder ?? 0));
  };

  const handleDelete = async () => {
    const id = deleteTarget;
    try {
      await axios.delete(`${apiUrl}/trusts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTrustBadges((prev) => prev.filter((item) => item._id !== id));
      if (editingBadge?._id === id) resetForm();
      toast.success('Trust badge deleted successfully!');
    } catch {
      toast.error('Failed to delete trust badge.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const PreviewIcon = iconFor(icon);

  if (initialLoading) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Trust Badges"
          description="Manage the trust badges shown to customers"
        />
        <Skeleton className="h-80 rounded-lg" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-72 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Trust Badges"
        description={`${trustBadges.length} trust badge${trustBadges.length === 1 ? '' : 's'}`}
      />

      <div className="rounded-lg bg-card p-6 shadow-md">
        <h2 className="text-base font-semibold">
          {editingBadge ? (
            <span className="flex items-center gap-2">
              <Pencil className="size-4" />
              Edit “{editingBadge.title}”
            </span>
          ) : (
            'Add Trust Badge'
          )}
        </h2>

        <div className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="trust-title">Title</Label>
            <Input
              id="trust-title"
              placeholder="e.g. Milled and packed in-house"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="trust-icon">Icon</Label>
            <Select value={icon} onValueChange={setIcon}>
              <SelectTrigger id="trust-icon">
                <SelectValue placeholder="Choose an icon" />
              </SelectTrigger>
              <SelectContent>
                {ICON_OPTIONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="trust-description">Description</Label>
            <Input
              id="trust-description"
              placeholder="e.g. Every sack carries our batch number"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="trust-sort-order">Display order</Label>
            <Input
              id="trust-sort-order"
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Lower numbers appear first on the homepage.
            </p>
          </div>
        </div>

        {(title || description) && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs text-muted-foreground">
              Storefront preview:
            </p>
            <div className="flex max-w-sm flex-col items-center rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
              <span className="primaryBgColor accentTextColor flex h-14 w-14 items-center justify-center rounded-full">
                <PreviewIcon className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-4 text-base font-semibold leading-snug text-stone-900">
                {title || 'Badge title'}
              </p>
              <p className="mt-1 text-sm leading-snug text-stone-600">
                {description || 'Badge description'}
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <Button onClick={applyBadge} disabled={submitting}>
            {submitting && <Loader2 className="mr-1 size-4 animate-spin" />}
            {editingBadge
              ? submitting
                ? 'Updating...'
                : 'Update Badge'
              : submitting
                ? 'Adding...'
                : 'Add Badge'}
          </Button>
          {editingBadge && (
            <Button variant="outline" onClick={resetForm} disabled={submitting}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {trustBadges.map((badge) => {
          const Icon = iconFor(badge.icon);
          return (
            <div
              key={badge._id}
              className="group relative flex flex-col items-center rounded-lg bg-card p-6 text-center shadow-md transition-shadow hover:shadow-lg"
            >
              <span className="primaryBgColor accentTextColor flex h-14 w-14 items-center justify-center rounded-full">
                <Icon className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold leading-snug">
                {badge.title}
              </h3>
              <p className="mt-1 text-sm leading-snug text-muted-foreground">
                {badge.description}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                {badge.icon} · order {badge.sortOrder ?? 0}
              </p>

              <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-black/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                <Button size="sm" onClick={() => handleEdit(badge)}>
                  <Pencil className="size-4" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeleteTarget(badge._id)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              </div>
            </div>
          );
        })}

        {trustBadges.length === 0 && (
          <div className="col-span-full rounded-lg border border-dashed py-12 text-center">
            <BadgeCheck className="mx-auto size-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm text-muted-foreground">
              No trust badges yet. Add your first one above — until then, the
              storefront shows its built-in defaults.
            </p>
          </div>
        )}
      </div>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Trust Badge</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this trust badge? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TrustAdmin;
