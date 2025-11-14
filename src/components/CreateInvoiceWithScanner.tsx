import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { Search, Trash2, Plus, Minus, ShoppingCart, Scan } from 'lucide-react';

interface InvoiceItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  availableStock: number;
}

export default function CreateInvoiceWithScanner() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Form states
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState('0');
  const [items, setItems] = useState<InvoiceItem[]>([]);
  
  // Search state for manual product selection
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'scan' | 'manual'>('scan');

  // Fetch products for manual selection
  const { data: productsData } = useQuery({
    queryKey: ['/api/products', { search: searchQuery, limit: 10 }],
    enabled: searchQuery.length > 2 && activeTab === 'manual'
  });

  // Handle scanned product
  const handleProductScanned = async (productId: string) => {
    try {
      const response = await fetch(`/api/products/scan/${productId}`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        const error = await response.json();
        toast({
          title: 'Product Not Found',
          description: error.message || 'Could not find product with this barcode',
          variant: 'destructive'
        });
        return;
      }
      
      const product = await response.json();
      addProductToInvoice(product);
      
      toast({
        title: 'Product Added',
        description: `${product.productName} added to invoice`,
      });
    } catch (error) {
      console.error('Error fetching scanned product:', error);
      toast({
        title: 'Error',
        description: 'Failed to add product to invoice',
        variant: 'destructive'
      });
    }
  };

  // Add product to invoice items
  const addProductToInvoice = (product: any) => {
    const existingItem = items.find(item => item.productId === product.id);
    
    if (existingItem) {
      // Increase quantity if product already in invoice
      if (existingItem.quantity < existingItem.availableStock) {
        updateQuantity(product.id, existingItem.quantity + 1);
      } else {
        toast({
          title: 'Stock Limit',
          description: 'Cannot add more than available stock',
          variant: 'destructive'
        });
      }
    } else {
      // Add new item
      const newItem: InvoiceItem = {
        productId: product.id,
        productName: product.productName,
        size: product.size,
        color: product.color,
        unitPrice: parseFloat(product.price),
        quantity: 1,
        totalPrice: parseFloat(product.price),
        availableStock: product.quantity
      };
      setItems([...items, newItem]);
    }
  };

  // Update item quantity
  const updateQuantity = (productId: string, newQuantity: number) => {
    setItems(items.map(item => {
      if (item.productId === productId) {
        const quantity = Math.max(1, Math.min(newQuantity, item.availableStock));
        return {
          ...item,
          quantity,
          totalPrice: item.unitPrice * quantity
        };
      }
      return item;
    }));
  };

  // Remove item from invoice
  const removeItem = (productId: string) => {
    setItems(items.filter(item => item.productId !== productId));
  };

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const discountAmount = subtotal * (parseFloat(discountPercentage) / 100);
  const taxRate = 0.085; // 8.5% tax
  const taxAmount = (subtotal - discountAmount) * taxRate;
  const total = subtotal - discountAmount + taxAmount;

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          customerName,
          customerEmail: customerEmail || null,
          customerPhone,
          customerAddress: customerAddress || null,
          notes: notes || null,
          discountPercentage: parseFloat(discountPercentage) / 100,
          items: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
          }))
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create invoice');
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Invoice Created',
        description: `Invoice ${data.invoiceNumber} created successfully`
      });
      setLocation(`/invoices/${data.id}`);
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerName || !customerPhone) {
      toast({
        title: 'Missing Information',
        description: 'Customer name and phone are required',
        variant: 'destructive'
      });
      return;
    }
    
    if (items.length === 0) {
      toast({
        title: 'No Items',
        description: 'Please add at least one product to the invoice',
        variant: 'destructive'
      });
      return;
    }
    
    createInvoiceMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Create Invoice</h1>
        <p className="text-muted-foreground">Scan products or add them manually</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="customerName">Customer Name *</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="customerEmail">Email</Label>
                <Input
                  id="customerEmail"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="customerPhone">Phone Number *</Label>
                <Input
                  id="customerPhone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="customerAddress">Address</Label>
                <Textarea
                  id="customerAddress"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Special instructions or notes..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Right Column - Product Scanner */}
          <div className="space-y-4">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'scan' | 'manual')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="scan">
                  <Scan className="mr-2 h-4 w-4" />
                  Scan Barcode
                </TabsTrigger>
                <TabsTrigger value="manual">
                  <Search className="mr-2 h-4 w-4" />
                  Manual Search
                </TabsTrigger>
              </TabsList>

              <TabsContent value="scan">
                <BarcodeScanner 
                  onProductScanned={handleProductScanned}
                />
              </TabsContent>

              <TabsContent value="manual">
                <Card>
                  <CardHeader>
                    <CardTitle>Search Products</CardTitle>
                    <CardDescription>
                      Search by product name, ID, or SKU
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Input
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    
                    {productsData && productsData.products.length > 0 && (
                      <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
                        {productsData.products.map((product: any) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer"
                            onClick={() => addProductToInvoice(product)}
                          >
                            <div>
                              <p className="font-medium">{product.productName}</p>
                              <p className="text-sm text-muted-foreground">
                                {product.size} • {product.color} • Stock: {product.quantity}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">${parseFloat(product.price).toFixed(2)}</p>
                              <Button size="sm" variant="ghost">
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Invoice Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Invoice Items ({items.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Scan className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No items added yet</p>
                <p className="text-sm">Scan a barcode or search for products to add them</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Size/Color</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.size} • {item.color}</TableCell>
                        <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= item.availableStock}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>${item.totalPrice.toFixed(2)}</TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeItem(item.productId)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Totals */}
                <div className="mt-6 space-y-2 max-w-md ml-auto">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span>Discount:</span>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={discountPercentage}
                        onChange={(e) => setDiscountPercentage(e.target.value)}
                        className="w-20"
                      />
                      <span>%</span>
                      <span>-${discountAmount.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Tax (8.5%):</span>
                    <span>${taxAmount.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between text-lg font-bold pt-2 border-t">
                    <span>Total:</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation('/invoices')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createInvoiceMutation.isPending || items.length === 0}
          >
            {createInvoiceMutation.isPending ? 'Creating...' : 'Create Invoice'}
          </Button>
        </div>
      </form>
    </div>
  );
}
