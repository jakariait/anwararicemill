import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Image, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';
import ImageComponent from '../componentGeneral/ImageComponent.jsx';
import RequirePermission from './RequirePermission.jsx';

const apiUrl = import.meta.env.VITE_API_URL;
const imageBaseUrl = apiUrl.replace('/api', '') + '/uploads';

const TeamMembers = () => {
  const { token } = useAuthAdminStore();

  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    bio: '',
    image: null,
    imagePreview: '',
    existingImage: '',
    isActive: true,
    order: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageRemoved, setImageRemoved] = useState(false);
  const fileInputRef = useRef(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);

  const fetchTeamMembers = useCallback(async () => {
    const requestHeaders = { Authorization: `Bearer ${token}` };
    setLoading(true);
    try {
      const res = await axios.get(`${apiUrl}/team-members/all`, {
        headers: requestHeaders,
      });
      setTeamMembers(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTeamMembers();
  }, [fetchTeamMembers]);

  const filteredMembers = useMemo(() => {
    const term = search.toLowerCase();
    return teamMembers.filter(
      (m) =>
        m.name?.toLowerCase().includes(term) ||
        m.role?.toLowerCase().includes(term),
    );
  }, [teamMembers, search]);

  const resetForm = () => {
    setFormData({
      name: '',
      role: '',
      bio: '',
      image: null,
      imagePreview: '',
      existingImage: '',
      isActive: true,
      order: 0,
    });
    setImageRemoved(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleOpenCreate = () => {
    setIsEdit(false);
    setEditId(null);
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (member) => {
    setIsEdit(true);
    setEditId(member._id);
    setFormData({
      name: member.name || '',
      role: member.role || '',
      bio: member.bio || '',
      image: null,
      imagePreview: member.image ? `${imageBaseUrl}/${member.image}` : '',
      existingImage: member.image || '',
      isActive: member.isActive !== false,
      order: member.order || 0,
    });
    setImageRemoved(false);
    setDialogOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormData((prev) => ({
      ...prev,
      image: file,
      imagePreview: URL.createObjectURL(file),
    }));
  };

  const handleRemoveImage = () => {
    setFormData((prev) => ({
      ...prev,
      image: null,
      imagePreview: '',
      existingImage: '',
    }));
    setImageRemoved(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.role.trim()) {
      toast.error('Name and role are required.');
      return;
    }

    setIsSubmitting(true);
    const fd = new FormData();
    fd.append('name', formData.name.trim());
    fd.append('role', formData.role.trim());
    fd.append('bio', formData.bio.trim());
    fd.append('isActive', String(formData.isActive));
    fd.append('order', String(formData.order || 0));

    if (formData.image instanceof File) {
      fd.append('image', formData.image);
    }
    if (isEdit && imageRemoved) {
      fd.append('image', '');
    }

    try {
      if (isEdit) {
        await axios.put(`${apiUrl}/team-members/${editId}`, fd, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        });
        toast.success('Team member updated.');
      } else {
        await axios.post(`${apiUrl}/team-members`, fd, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        });
        toast.success('Team member added.');
      }
      setDialogOpen(false);
      resetForm();
      fetchTeamMembers();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isEdit
            ? 'Failed to update team member.'
            : 'Failed to add team member.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!memberToDelete) return;
    try {
      await axios.delete(`${apiUrl}/team-members/${memberToDelete}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Team member deleted.');
      setDeleteDialogOpen(false);
      setMemberToDelete(null);
      fetchTeamMembers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to delete team member.',
      );
      setDeleteDialogOpen(false);
      setMemberToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Team Members"
        description="Manage the people behind Anowara Rice Mill shown on the public team page."
      />

      <div className="flex items-center justify-between gap-4 bg-[var(--ds-husk)]/40 rounded-lg p-3 border border-[var(--ds-chaff)]">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or role"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-[var(--ds-rice)]"
          />
        </div>

        <RequirePermission permission="team_members" fallback={true}>
          <Button onClick={handleOpenCreate} disabled={isSubmitting}>
            <Plus className="size-4 mr-1" />
            {isSubmitting ? 'Adding...' : 'Add team member'}
          </Button>
        </RequirePermission>
      </div>

      <Card className="shadow-sm border border-[var(--ds-chaff)]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-center w-16">Order</TableHead>
                <TableHead className="text-center w-20">Active</TableHead>
                <TableHead className="text-right w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="h-12 w-12 rounded-md bg-muted/30 animate-pulse" />
                    </TableCell>
                    <TableCell>
                      <div className="h-4 w-24 rounded bg-muted/30 animate-pulse" />
                    </TableCell>
                    <TableCell>
                      <div className="h-4 w-32 rounded bg-muted/30 animate-pulse" />
                    </TableCell>
                    <TableCell>
                      <div className="h-4 w-8 rounded bg-muted/30 animate-pulse" />
                    </TableCell>
                    <TableCell>
                      <div className="h-4 w-12 rounded bg-muted/30 animate-pulse" />
                    </TableCell>
                    <TableCell>
                      <div className="h-4 w-16 rounded bg-muted/30 animate-pulse" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredMembers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-10"
                  >
                    No team members found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredMembers.map((member) => (
                  <TableRow key={member._id}>
                    <TableCell className="w-20">
                      {member.image ? (
                        <ImageComponent
                          imageName={member.image}
                          altName={member.name}
                          className="w-12 h-12 object-cover rounded-md border border-[var(--ds-chaff)]"
                          skeletonHeight={48}
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-md border border-[var(--ds-chaff)] bg-muted/30 text-muted-foreground text-xs">
                          <Image className="size-4" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-[var(--primaryColor)]">
                      {member.name}
                    </TableCell>
                    <TableCell>{member.role}</TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {member.order}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={member.isActive ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(member)}
                        className="text-[var(--primaryColor)] hover:text-[var(--secondaryColor)]"
                      >
                        <Pencil className="size-3.5 mr-1" />
                        Edit
                      </Button>
                      <RequirePermission
                        permission="team_members"
                        fallback={true}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setMemberToDelete(member._id);
                            setDeleteDialogOpen(true);
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5 mr-1" />
                          Delete
                        </Button>
                      </RequirePermission>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Update team member' : 'Add team member'}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? 'Changes show on the public team page once saved.'
                : 'New team members appear on the public team page.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="tm-name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tm-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tm-role">
                Role <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tm-role"
                placeholder="e.g. Head Miller"
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tm-bio">Bio</Label>
              <Textarea
                id="tm-bio"
                rows={3}
                placeholder="A short line about their work at the mill."
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tm-image">Photo</Label>
              <input
                type="file"
                accept="image/*"
                id="tm-image"
                onChange={handleImageChange}
                className="hidden"
                ref={fileInputRef}
              />
              <Label
                htmlFor="tm-image"
                className="block relative cursor-pointer"
              >
                {formData.imagePreview ? (
                  <div className="relative h-60 rounded-lg overflow-hidden bg-[var(--ds-husk)] border border-[var(--ds-chaff)]">
                    <img
                      src={formData.imagePreview}
                      alt="Photo preview"
                      className="w-full h-full object-contain"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="absolute top-1 right-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage();
                      }}
                    >
                      <X className="size-3 mr-1" />
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="h-32 rounded-lg border-2 border-dashed border-[var(--ds-chaff)] flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-[var(--primaryColor)] hover:border-[var(--primaryColor)] transition-colors">
                    <Image className="size-6" />
                    <p className="text-sm">Upload a photo</p>
                  </div>
                )}
                {formData.existingImage && imageRemoved && (
                  <p className="text-xs text-destructive mt-1">
                    Photo will be removed on save.
                  </p>
                )}
              </Label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tm-order">Display order</Label>
                <Input
                  id="tm-order"
                  type="number"
                  min="0"
                  value={String(formData.order || 0)}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order: Number(e.target.value) || 0,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Lower numbers show first.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="tm-active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isActive: checked })
                  }
                />
                <Label htmlFor="tm-active">Show on team page</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isEdit ? 'Update team member' : 'Add team member'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete team member</DialogTitle>
            <DialogDescription>
              This removes them from the public team page and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isSubmitting}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamMembers;
