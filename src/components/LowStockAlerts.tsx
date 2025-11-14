import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { 
  AlertTriangle, Bell, BellOff, Mail, Settings, Package, 
  TrendingDown, RefreshCw 
} from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface LowStockProduct {
  id: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  size: string;
  color: string;
  price: string;
}

interface AlertSettings {
  threshold: number;
  emailEnabled: boolean;
  emailRecipients: string[];
  checkInterval: number; // minutes
}

export default function LowStockAlerts() {
  const { toast } = useToast();
  const [threshold, setThreshold] = useState(10);
  const [settings, setSettings] = useState<AlertSettings>({
    threshold: 10,
    emailEnabled: false,
    emailRecipients: [],
    checkInterval: 60,
  });

  // Fetch low stock products
  const { data: lowStockProducts, refetch } = useQuery<LowStockProduct[]>({
    queryKey: ['/api/analytics/low-stock', { threshold }],
  });

  // Fetch alert settings
  const { data: alertSettings } = useQuery<AlertSettings>({
    queryKey: ['/api/settings/low-stock-alerts'],
    onSuccess: (data) => {
      if (data) {
        setSettings(data);
        setThreshold(data.threshold);
      }
    },
  });

  // Update alert settings
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: AlertSettings) => {
      const response = await fetch('/api/settings/low-stock-alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newSettings),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update settings');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Settings Updated',
        description: 'Low stock alert settings have been saved',
      });
      refetch();
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update settings',
        variant: 'destructive',
      });
    },
  });

  // Send immediate alert
  const sendAlertMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/alerts/low-stock/send', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to send alert');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Alert Sent',
        description: 'Low stock alert email has been sent to recipients',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to send alert',
        variant: 'destructive',
      });
    },
  });

  const criticalStock = lowStockProducts?.filter(p => p.quantity <= 5) || [];
  const warningStock = lowStockProducts?.filter(p => p.quantity > 5 && p.quantity <= threshold) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Low Stock Alerts</h1>
          <p className="text-muted-foreground">Monitor inventory levels and get notified</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={() => refetch()} 
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button 
            onClick={() => sendAlertMutation.mutate()}
            disabled={sendAlertMutation.isPending || !lowStockProducts?.length}
            size="sm"
          >
            <Mail className="h-4 w-4 mr-2" />
            Send Alert Now
          </Button>
        </div>
      </div>

      {/* Alert Summary */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Stock</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{criticalStock.length}</div>
            <p className="text-xs text-muted-foreground">≤ 5 items remaining</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{warningStock.length}</div>
            <p className="text-xs text-muted-foreground">≤ {threshold} items remaining</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Alerts</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockProducts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Products need attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Alert Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Alert Settings
              </CardTitle>
              <CardDescription>Configure when and how you receive alerts</CardDescription>
            </div>
            {settings.emailEnabled ? (
              <Badge variant="default" className="flex items-center gap-1">
                <Bell className="h-3 w-3" />
                Enabled
              </Badge>
            ) : (
              <Badge variant="secondary" className="flex items-center gap-1">
                <BellOff className="h-3 w-3" />
                Disabled
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="threshold">Low Stock Threshold</Label>
              <Input
                id="threshold"
                type="number"
                min="1"
                value={settings.threshold}
                onChange={(e) => setSettings({ 
                  ...settings, 
                  threshold: parseInt(e.target.value) || 10 
                })}
              />
              <p className="text-xs text-muted-foreground">
                Alert when stock falls below this number
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="interval">Check Interval (minutes)</Label>
              <Input
                id="interval"
                type="number"
                min="15"
                step="15"
                value={settings.checkInterval}
                onChange={(e) => setSettings({ 
                  ...settings, 
                  checkInterval: parseInt(e.target.value) || 60 
                })}
              />
              <p className="text-xs text-muted-foreground">
                How often to check stock levels
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div className="space-y-0.5">
              <Label>Email Notifications</Label>
              <p className="text-xs text-muted-foreground">
                Send email alerts for low stock items
              </p>
            </div>
            <Switch
              checked={settings.emailEnabled}
              onCheckedChange={(checked) => setSettings({ 
                ...settings, 
                emailEnabled: checked 
              })}
            />
          </div>

          <Button 
            onClick={() => updateSettingsMutation.mutate(settings)}
            disabled={updateSettingsMutation.isPending}
          >
            {updateSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </CardContent>
      </Card>

      {/* Low Stock Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Low Stock Products</CardTitle>
          <CardDescription>
            Products that need restocking (≤ {threshold} items)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!lowStockProducts?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No low stock products</p>
              <p className="text-sm">All products are well stocked! 🎉</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Size/Color</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        {product.quantity <= 5 ? (
                          <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                            <AlertTriangle className="h-3 w-3" />
                            Critical
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                            <TrendingDown className="h-3 w-3" />
                            Low
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{product.productName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {product.productId}
                      </TableCell>
                      <TableCell>{product.category || 'N/A'}</TableCell>
                      <TableCell className="text-sm">
                        {product.size} • {product.color}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={product.quantity <= 5 ? 'text-red-600 font-bold' : 'font-medium'}>
                          {product.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        ${parseFloat(product.price).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.location.href = `/products/${product.id}`}
                        >
                          Restock
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Info */}
      {settings.emailEnabled && (
        <Alert>
          <Bell className="h-4 w-4" />
          <AlertDescription>
            You will receive email notifications when products fall below {settings.threshold} units.
            Checks run every {settings.checkInterval} minutes.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
