import { useEffect, useState } from 'react';
import axios from 'axios';
import useAuthAdminStore from '../../store/AuthAdminStore.js';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SectionHeader } from '@/component/componentAdmin/SectionHeader.jsx';

const SpamOrderProtection = () => {
  const [config, setConfig] = useState({
    enabled: true,
    phoneEnabled: true,
    ipEnabled: true,
    cooldownDuration: 60,
    maxOrdersPerPhone: 1,
    maxOrdersPerIp: 1,
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const { token } = useAuthAdminStore();
  const apiUrl = import.meta.env.VITE_API_URL + '/order-spam-protection';

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get(apiUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.data) {
          setConfig(res.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch order spam protection settings', error);
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, [apiUrl, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggle = (name) => {
    setConfig((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const allowedFields = {
        enabled: config.enabled,
        phoneEnabled: config.phoneEnabled,
        ipEnabled: config.ipEnabled,
        cooldownDuration: Number(config.cooldownDuration) || 0,
        maxOrdersPerPhone: Number(config.maxOrdersPerPhone) || 0,
        maxOrdersPerIp: Number(config.maxOrdersPerIp) || 0,
      };
      await axios.patch(apiUrl, allowedFields, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Order spam protection settings updated successfully!');
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Failed to update spam protection settings. Please try again.',
      );
      console.error(error);
    } finally {
      setLoading(false);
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
      <SectionHeader title={'Spam Order Protection'} />

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Master toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium">Enable Spam Protection</Label>
                <p className="text-xs text-muted-foreground">
                  Globally enable or disable order spam protection.
                </p>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={() => handleToggle('enabled')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Phone cooldown */}
            <div className="space-y-2 border rounded-lg p-4 bg-muted/50">
              <div className="flex items-center justify-between mb-1">
                <Label className="font-medium">Mobile Number Cooldown</Label>
                <Switch
                  checked={config.phoneEnabled}
                  onCheckedChange={() => handleToggle('phoneEnabled')}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Block repeat orders from the same mobile number.
              </p>
              <div className="space-y-2">
                <Label htmlFor="maxOrdersPerPhone">
                  Max orders per mobile number
                </Label>
                <Input
                  id="maxOrdersPerPhone"
                  type="number"
                  name="maxOrdersPerPhone"
                  value={config.maxOrdersPerPhone}
                  onChange={handleChange}
                  min="0"
                  placeholder="1"
                  disabled={!config.phoneEnabled}
                />
              </div>
            </div>

            {/* IP cooldown */}
            <div className="space-y-2 border rounded-lg p-4 bg-muted/50">
              <div className="flex items-center justify-between mb-1">
                <Label className="font-medium">IP Cooldown</Label>
                <Switch
                  checked={config.ipEnabled}
                  onCheckedChange={() => handleToggle('ipEnabled')}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Block repeat orders from the same IP address.
              </p>
              <div className="space-y-2">
                <Label htmlFor="maxOrdersPerIp">Max orders per IP</Label>
                <Input
                  id="maxOrdersPerIp"
                  type="number"
                  name="maxOrdersPerIp"
                  value={config.maxOrdersPerIp}
                  onChange={handleChange}
                  min="0"
                  placeholder="1"
                  disabled={!config.ipEnabled}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cooldownDuration">Cooldown duration</Label>
            <p className="text-xs text-muted-foreground">
              Time window (in minutes) within which repeat orders are counted.
            </p>
            <Input
              id="cooldownDuration"
              type="number"
              name="cooldownDuration"
              value={config.cooldownDuration}
              onChange={handleChange}
              min="0"
              placeholder="60"
            />
            <span className="text-xs text-muted-foreground">minutes</span>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default SpamOrderProtection;
