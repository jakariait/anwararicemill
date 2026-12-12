import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Award,
} from 'lucide-react';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';
import Skeleton from 'react-loading-skeleton';

const formatValidTill = (validTill) =>
  validTill
    ? new Date(validTill).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

const isExpired = (validTill) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return validTill && new Date(validTill) < today;
};

const CertificatesAdmin = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const imageBaseUrl = apiUrl.replace('/api', '') + '/uploads';
  const { token } = useAuthAdminStore();

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const rowsPerPage = 20;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ name: '', validTill: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const fileInputRef = useRef(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [certificateToDelete, setCertificateToDelete] = useState(null);

  const fetchCertificates = useCallback(() => {
    setLoading(true);
    axios
      .get(`${apiUrl}/certificates`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setCertificates(res.data.data || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Error fetching certificates.');
        setLoading(false);
      });
  }, [apiUrl, token]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const resetForm = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setFormData({ name: '', validTill: '' });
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

  const handleOpenEdit = (certificate) => {
    setIsEdit(true);
    setEditId(certificate._id);
    setFormData({
      name: certificate.name,
      validTill: certificate.validTill
        ? new Date(certificate.validTill).toISOString().slice(0, 10)
        : '',
    });
    const existing = certificate.image
      ? `${imageBaseUrl}/${certificate.image}`
      : null;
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
    // In edit mode fall back to the currently saved image
    setImagePreview(existingImage);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.warning('Certificate name is required.');
      return;
    }
    if (!formData.validTill) {
      toast.warning('Valid till date is required.');
      return;
    }
    if (!isEdit && !imageFile) {
      toast.warning('Certificate image is required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', formData.name.trim());
      fd.append('validTill', formData.validTill);
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (isEdit) {
        await axios.put(`${apiUrl}/certificates/${editId}`, fd, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Certificate updated successfully!');
      } else {
        await axios.post(`${apiUrl}/certificates`, fd, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Certificate added successfully!');
      }
      setDialogOpen(false);
      fetchCertificates();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (certificate) => {
    setCertificateToDelete(certificate);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!certificateToDelete) return;
    try {
      await axios.delete(`${apiUrl}/certificates/${certificateToDelete._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Certificate deleted successfully!');
      fetchCertificates();
    } catch {
      toast.error('Failed to delete certificate.');
    } finally {
      setDeleteDialogOpen(false);
      setCertificateToDelete(null);
    }
  };

  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [certificates, searchTerm]);

  const pageCount = Math.ceil(filteredCertificates.length / rowsPerPage);
  const paginatedCertificates = filteredCertificates.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <SectionHeader
        title={'Certificate Management'}
        description={`${certificates.length} total certificates`}
      />

      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search certificates..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="size-4 mr-1" />
          Add Certificate
        </Button>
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
          {paginatedCertificates.length === 0 ? (
            <Card className="flex-1">
              <CardContent className="flex h-full flex-col justify-center p-0">
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
                  <Award className="size-10 opacity-40" />
                  <p className="text-sm">No certificates found.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid content-start flex-1 grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {paginatedCertificates.map((certificate) => {
                const expired = isExpired(certificate.validTill);
                return (
                  <Card
                    key={certificate._id}
                    className="group relative overflow-hidden "
                  >
                    <CardContent className="p-0">
                      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden">
                        <span
                          className={`absolute left-1.5 top-1.5 z-10 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm ${
                            expired
                              ? 'bg-red-500 text-white'
                              : 'bg-green-500 text-white'
                          }`}
                        >
                          {expired ? 'Expired' : 'Valid'}
                        </span>
                        {certificate.image ? (
                          <img
                            src={`${imageBaseUrl}/${certificate.image}`}
                            alt={certificate.name}
                            loading="lazy"
                            className="h-full w-full object-contain p-2 "
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No Image
                          </span>
                        )}

                        <div className="absolute inset-x-0 top-0 flex justify-end gap-1 p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                          <Button
                            variant="secondary"
                            size="icon-xs"
                            className="shadow-sm"
                            onClick={() => handleOpenEdit(certificate)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="icon-xs"
                            className="text-destructive shadow-sm hover:text-destructive"
                            onClick={() => confirmDelete(certificate)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="px-2 py-2 text-center">
                        <p className="truncate text-sm font-medium">
                          {certificate.name}
                        </p>
                        <p
                          className={`mt-0.5 text-xs ${
                            expired
                              ? 'text-destructive'
                              : 'text-muted-foreground'
                          }`}
                        >
                          Valid till: {formatValidTill(certificate.validTill)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {filteredCertificates.length > rowsPerPage && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-muted-foreground/10 px-4 py-3 sm:flex-row">
              <p className="text-sm text-muted-foreground">
                Showing{' '}
                <span className="font-medium text-foreground">
                  {paginatedCertificates.length}
                </span>{' '}
                of{' '}
                <span className="font-medium text-foreground">
                  {filteredCertificates.length}
                </span>{' '}
                certificates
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Edit Certificate' : 'Add New Certificate'}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? 'Update the certificate details.'
                : 'Create a new certificate.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label
                htmlFor="name"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Certificate Name
              </label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g. ISO 22000"
                required
              />
              {!formData.name.trim() && (
                <p className="text-xs text-destructive">
                  Certificate name is required
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label
                htmlFor="validTill"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Valid Till
              </label>
              <Input
                id="validTill"
                type="date"
                value={formData.validTill}
                onChange={(e) =>
                  setFormData({ ...formData, validTill: e.target.value })
                }
                required
              />
              {!formData.validTill && (
                <p className="text-xs text-destructive">
                  Valid till date is required
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Image{' '}
                <span className="text-muted-foreground">
                  (
                  {isEdit
                    ? 'optional, keep current if not changed'
                    : 'required'}
                  )
                </span>
              </label>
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
                <p className="text-xs text-destructive">
                  Certificate image is required
                </p>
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
              <strong>{certificateToDelete?.name}</strong>? This action cannot
              be undone.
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

export default CertificatesAdmin;
