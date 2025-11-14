import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { 
  Menu, Home, Package, FileText, Users, Activity, LogOut, 
  ChevronDown, Search, Bell, User 
} from 'lucide-react';
import { useLocation } from 'wouter';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';

interface MobileLayoutProps {
  children: React.ReactNode;
  user?: any;
  onLogout: () => void;
}

const navigationItems = [
  { name: 'Dashboard', path: '/', icon: Home },
  { name: 'Products', path: '/products', icon: Package },
  { name: 'Invoices', path: '/invoices', icon: FileText },
  { name: 'Users', path: '/users', icon: Users, adminOnly: true },
  { name: 'Activity Logs', path: '/activity-logs', icon: Activity },
];

export function MobileLayout({ children, user, onLogout }: MobileLayoutProps) {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Fetch low stock count for notifications
  const { data: lowStockCount } = useQuery({
    queryKey: ['/api/analytics/low-stock', { threshold: 10 }],
    select: (data: any[]) => data?.length || 0,
  });

  const currentPath = location;
  
  const filteredNavItems = navigationItems.filter(item => {
    if (item.adminOnly && user?.role !== 'Admin') {
      return false;
    }
    return true;
  });

  const handleNavigation = (path: string) => {
    setLocation(path);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center px-4">
          {/* Mobile Menu Toggle */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-2 md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <div className="flex flex-col h-full">
                {/* Mobile Menu Header */}
                <div className="p-6 border-b">
                  <h2 className="text-lg font-semibold">Inventory System</h2>
                  <p className="text-sm text-muted-foreground">
                    {user?.firstName} {user?.lastName}
                  </p>
                </div>

                {/* Mobile Navigation */}
                <nav className="flex-1 overflow-y-auto py-4">
                  {filteredNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentPath === item.path;
                    
                    return (
                      <button
                        key={item.path}
                        onClick={() => handleNavigation(item.path)}
                        className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.name}
                      </button>
                    );
                  })}
                </nav>

                {/* Mobile Menu Footer */}
                <div className="p-4 border-t">
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={onLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <div className="flex-1">
            <h1 className="text-lg font-bold">Inventory</h1>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2">
            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {lowStockCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                >
                  {lowStockCount}
                </Badge>
              )}
            </Button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.profileImageUrl} />
                    <AvatarFallback>
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setLocation('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Desktop Navigation Bar */}
      <nav className="hidden md:block border-b">
        <div className="container flex h-12 items-center px-4 space-x-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            
            return (
              <Button
                key={item.path}
                variant={isActive ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => handleNavigation(item.path)}
                className="gap-2"
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="container py-6 px-4">
        {children}
      </main>

      {/* Mobile Bottom Navigation (Optional) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="grid grid-cols-4 gap-1 p-2">
          {filteredNavItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            
            return (
              <button
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                className={`flex flex-col items-center gap-1 py-2 rounded-md text-xs ${
                  isActive
                    ? 'text-primary bg-accent'
                    : 'text-muted-foreground'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate w-full text-center">{item.name}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add padding at bottom for mobile nav */}
      <div className="md:hidden h-20" />
    </div>
  );
}

// Responsive Card Component
export function ResponsiveCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-card text-card-foreground rounded-lg border shadow-sm ${className}`}>
      {children}
    </div>
  );
}

// Responsive Grid
export function ResponsiveGrid({ 
  children, 
  cols = { sm: 1, md: 2, lg: 3 } 
}: { 
  children: React.ReactNode; 
  cols?: { sm: number; md: number; lg: number };
}) {
  return (
    <div className={`grid gap-4 grid-cols-${cols.sm} md:grid-cols-${cols.md} lg:grid-cols-${cols.lg}`}>
      {children}
    </div>
  );
}

// Mobile-friendly Table Wrapper
export function ResponsiveTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border overflow-x-auto">
      <div className="min-w-full inline-block align-middle">
        {children}
      </div>
    </div>
  );
}
