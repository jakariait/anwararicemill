import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';
import Skeleton from 'react-loading-skeleton';
import ImageComponent from '@/component/componentGeneral/ImageComponent.jsx';

const apiUrl = import.meta.env.VITE_API_URL;
const imageBaseUrl = apiUrl.replace('/api', '') + '/uploads';

const formatDate = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

const GalleryAdmin = () => {
  const { token } = useAuthAdminStore();

  const [galleries, setGalleries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterShowOnHome, setFilterShowOnHome] = useState('all');
  const [filterTag, setFilterTag] = useState('');
  const [page, setPage] = useState(0);
  const rowsPerPage = 20;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    showOnHomePage: true,
    tags: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const fileInputRef = useState(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [galleryToDelete, setGalleryToDelete] = useState(null);

  const [allTags, setAllTags] = useState([]);

  const fetchGalleries = useCallback(() => {
    setLoading(true);
    axios
      .get(`${apiUrl}/gallery`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setGalleries(res.data.data || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Error fetching galleries.');
        setLoading(false);
      });
  }, [token]);

  const fetchAllTags = useCallback(() => {
    axios
      .get(`${apiUrl}/gallery/tags`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setAllTags(res.data || []);
      })
      .catch(() => {
        // Silently fail for tags
      });
  }, [token]);

  useEffect(() => {
    fetchGalleries();
    fetchAllTags();
  }, [fetchGalleries, fetchAllTags]);

  const resetForm = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setFormData({ title: '', showOnHomePage: true, tags: '' });
    setImagePreview(null);
    setExistingImage(null);
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleOpenCreate = () => {
    setIsEdit(false);
    setEditId(null);
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (gallery) => {
    setIsEdit(true);
    setEditId(gallery._id);
    setFormData({
      title: gallery.title || '',
      showOnHomePage: gallery.showOnHomePage !== false,
      tags: (gallery.tags || []).join(', '),
    });
    const existing = gallery.image ? `${imageBaseUrl}/${gallery.image}` : null;
    setExistingImage(existing);
    setImagePreview(existing);
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setDialogOpen(true);
  };

  const handleRemoveImage = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(existingImage);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast.warning('Title is required.');
      return;
    }
    if (!isEdit && !imageFile) {
      toast.warning('Image is required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', formData.title.trim());
      fd.append('showOnHomePage', formData.showOnHomePage.toString());
      fd.append('tags', formData.tags);
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (isEdit) {
        await axios.put(`${apiUrl}/gallery/${editId}`, fd, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Gallery updated successfully!');
      } else {
        await axios.post(`${apiUrl}/gallery`, fd, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Gallery added successfully!');
      }
      setDialogOpen(false);
      fetchGalleries();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (gallery) => {
    setGalleryToDelete(gallery);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!galleryToDelete) return;
    try {
      await axios.delete(`${apiUrl}/gallery/${galleryToDelete._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Gallery deleted successfully!');
      fetchGalleries();
    } catch {
      toast.error('Failed to delete gallery.');
    } finally {
      setDeleteDialogOpen(false);
      setGalleryToDelete(null);
    }
  };

  const filteredGalleries = useMemo(() => {
    return galleries.filter((g) => {
      const matchesSearch =
        g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (g.tags || []).some((t) =>
          t.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      const matchesHome =
        filterShowOnHome === 'all' ||
        g.showOnHomePage === (filterShowOnHome === 'true');
      const matchesTag = !filterTag || (g.tags || []).includes(filterTag);
      return matchesSearch && matchesHome && matchesTag;
    });
  }, [galleries, searchTerm, filterShowOnHome, filterTag]);

  const pageCount = Math.ceil(filteredGalleries.length / rowsPerPage);
  const paginatedGalleries = filteredGalleries.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <SectionHeader
        title={'Gallery Management'}
        description={`${galleries.length} total images`}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search title or tags..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterShowOnHome}
            onChange={(e) => {
              setFilterShowOnHome(e.target.value);
              setPage(0);
            }}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm min-w-[150px]"
          >
            <option value="all">All</option>
            <option value="true">Show on Home</option>
            <option value="false">Hide from Home</option>
          </select>

          {allTags.length > 0 && (
            <select
              value={filterTag}
              onChange={(e) => {
                setFilterTag(e.target.value);
                setPage(0);
              }}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm min-w-[150px]"
            >
              <option value="">All Tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          )}

          <Button onClick={handleOpenCreate}>
            <Plus className="size-4 mr-1" />
            Add Image
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid content-start flex-1 grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-0">
                <Skeleton className="aspect-square w-full rounded-none" />
                <div className="p-2">
                  <Skeleton className="h-4 w-2/3 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {paginatedGalleries.length === 0 ? (
            <Card className="flex-1">
              <CardContent className="flex h-full flex-col justify-center p-0">
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
                  <ImageIcon className="size-10 opacity-40" />
                  <p className="text-sm">No gallery images found.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid content-start flex-1 grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {paginatedGalleries.map((gallery) => (
                <Card
                  key={gallery._id}
                  className="group relative overflow-hidden"
                >
                  <CardContent className="p-0">
                    <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-muted/30">
                      {gallery.image ? (
                        <ImageComponent
                          imageName={gallery.image}
                          className="h-full w-full object-cover p-1"
                          skeletonHeight={160}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No Image
                        </span>
                      )}

                      <div className="absolute inset-x-0 top-0 flex flex-wrap justify-end gap-1 p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                        <Button
                          variant="secondary"
                          size="icon-xs"
                          className="shadow-sm"
                          onClick={() => handleOpenEdit(gallery)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="icon-xs"
                          className="text-destructive shadow-sm hover:text-destructive"
                          onClick={() => confirmDelete(gallery)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      {gallery.showOnHomePage && (
                        <div className="absolute left-1.5 top-1.5 z-10">
                          <span className="rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-semibold text-white flex items-center gap-1">
                            <Home className="size-2.5" />
                            Home
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="px-2 py-2">
                      <p className="truncate text-sm font-medium">
                        {gallery.title || 'Untitled'}
                      </p>
                      {(gallery.tags || []).length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {gallery.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                          {gallery.tags.length > 3 && (
                            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                              +{gallery.tags.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(gallery.createdAt)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {filteredGalleries.length > rowsPerPage && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-muted-foreground/10 px-4 py-3 sm:flex-row">
              <p className="text-sm text-muted-foreground">
                Showing{' '}
                <span className="font-medium text-foreground">
                  {paginatedGalleries.length}
                </span>{' '}
                of{' '}
                <span className="font-medium text-foreground">
                  {filteredGalleries.length}
                </span>{' '}
                images
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="size-4" />
                  Prev
                </Button>
                <span className="px-2 text-sm text-muted-foreground">
                  {page + 1} / {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pageCount - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Edit Gallery Image' : 'Add New Gallery Image'}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? 'Update the gallery image details.'
                : 'Create a new gallery image.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Enter image title"
                required
              />
              {!formData.title.trim() && (
                <p className="text-xs text-destructive">Title is required</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.showOnHomePage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      showOnHomePage: e.target.checked,
                    })
                  }
                  className="rounded border-input h-4 w-4"
                />
                <span className="text-sm font-medium">Show on Home Page</span>
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) =>
                  setFormData({ ...formData, tags: e.target.value })
                }
                placeholder="e.g. rice, mill, factory, products"
              />
              <p className="text-xs text-muted-foreground">
                Use tags to filter images on the frontend
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Image{' '}
                <span className="text-muted-foreground">
                  (
                  {isEdit
                    ? 'optional, keep current if not changed'
                    : 'required'}
                  )
                </span>
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setImageFile(file);
                      setImagePreview(URL.createObjectURL(file));
                    }
                  }}
                  className="flex-1"
                />
                {imageFile && (
                  <button
                    type="button"
                    className="text-xs text-destructive hover:underline"
                    onClick={handleRemoveImage}
                  >
                    Remove
                  </button>
                )}
              </div>
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="mt-1 h-32 w-32 object-contain rounded border"
                />
              )}
              {!isEdit && !imageFile && (
                <p className="text-xs text-destructive">Image is required</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 mr-1 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                'Update'
              ) : (
                'Save'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <strong>{galleryToDelete?.title || 'this image'}</strong>? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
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

export default GalleryAdmin;
