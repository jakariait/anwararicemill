import { useEffect, useState } from 'react';
import axios from 'axios';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';

const MobileNumberBlocklist = () => {
  const [config, setConfig] = useState({ enabled: false, phones: [] });
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [removing, setRemoving] = useState(new Set());

  const { token } = useAuthAdminStore();
  const apiUrl = import.meta.env.VITE_API_URL + '/mobile-blocklist';

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await axios.get(apiUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.data) {
          setConfig(res.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch mobile blocklist config', error);
      } finally {
        setFetching(false);
      }
    };
    fetchConfig();
  }, [apiUrl, token]);

  const handleToggle = async () => {
    setToggling(true);
    try {
      const res = await axios.patch(
        `${apiUrl}/toggle`,
        { enabled: !config.enabled },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setConfig((prev) => ({ ...prev, enabled: res.data.data.enabled }));
      toast.success(
        `Mobile number blocklist ${res.data.data.enabled ? 'enabled' : 'disabled'} successfully.`,
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Failed to update mobile blocklist status.',
      );
      console.error(error);
    } finally {
      setToggling(false);
    }
  };

  const handleNewPhoneChange = (e) => {
    setNewPhone(e.target.value.replace(/\s+/g, ''));
  };

  const handleAddPhone = async (e) => {
    e.preventDefault();
    const phone = newPhone.trim();
    if (!phone) return;
    setLoading(true);
    try {
      await axios.post(
        `${apiUrl}/phones`,
        { phone },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setNewPhone('');
      setConfig((prev) => ({ ...prev, phones: [...prev.phones, phone] }));
      toast.success(`Mobile number ${phone} added to blocklist.`);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Failed to add mobile number to blocklist.',
      );
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePhone = async (phone) => {
    setRemoving((prev) => new Set([...prev, phone]));
    try {
      await axios.delete(`${apiUrl}/phones/${encodeURIComponent(phone)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConfig((prev) => ({
        ...prev,
        phones: prev.phones.filter((p) => p !== phone),
      }));
      toast.success(`Mobile number ${phone} removed from blocklist.`);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Failed to remove mobile number from blocklist.',
      );
      console.error(error);
    } finally {
      setRemoving((prev) => {
        const next = new Set(prev);
        next.delete(phone);
        return next;
      });
    }
  };

  if (fetching) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card className="shadow-md border-0">
      <SectionHeader title={'Mobile Number Blocklist'} />

      <CardContent className="space-y-6">
        {/* Master toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <Label className="font-medium">
                Enable Mobile Number Blocklist
              </Label>
              <p className="text-xs text-muted-foreground">
                When enabled, orders from blocked mobile numbers will be
                rejected.
              </p>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={handleToggle}
              disabled={toggling}
            />
          </div>
        </div>

        {/* Blocked phones list */}
        <div className="space-y-2 border rounded-lg p-4 bg-muted/50">
          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex-1 min-w-0">
              <Input
                id="blocked-phone"
                type="number"
                placeholder="e.g. 8801XXXXXXXXX"
                value={newPhone}
                onChange={handleNewPhoneChange}
                disabled={loading}
              />
            </div>
            <Button
              type="button"
              onClick={handleAddPhone}
              disabled={loading || !newPhone.trim()}
              className="shrink-0"
            >
              {loading ? (
                <Loader2 className="size-4 mr-2 animate-spin" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              Add
            </Button>
          </div>

          {config.phones.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center">
              No blocked mobile numbers.
            </p>
          ) : (
            <div className="space-y-1.5">
              {config.phones.map((phone) => (
                <div
                  key={phone}
                  className="flex items-center justify-between px-2 py-1.5 rounded border border-border/60 text-sm"
                >
                  <span className="font-mono truncate">{phone}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => handleRemovePhone(phone)}
                    disabled={removing.has(phone)}
                    className="h-8 w-8 p-0"
                    aria-label={`Remove ${phone} from blocklist`}
                  >
                    {removing.has(phone) ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MobileNumberBlocklist;
