import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatPrice, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, RefreshCw, Save, Package, DollarSign, ShoppingCart } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export default function Admin() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [accessCode, setAccessCode] = useState("");

  const { data: apiConfig } = trpc.admin.getApiConfig.useQuery();
  const { data: allOrders } = trpc.admin.getAllOrders.useQuery();
  const updateApiConfig = trpc.admin.updateApiConfig.useMutation();
  const checkBalance = trpc.admin.checkBalance.useMutation();
  const syncPackages = trpc.packages.syncFromApi.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }
    if (user && user.role !== 'admin') {
      setLocation('/');
      toast.error("Access denied");
    }
  }, [isAuthenticated, user, setLocation]);

  const handleSaveApiConfig = async () => {
    if (!accessCode.trim()) {
      toast.error("Please enter an access code");
      return;
    }

    try {
      await updateApiConfig.mutateAsync({ accessCode });
      utils.admin.getApiConfig.invalidate();
      toast.success("API configuration saved");
      setAccessCode("");
    } catch (error: any) {
      toast.error(error.message || "Failed to save configuration");
    }
  };

  const handleCheckBalance = async () => {
    try {
      const balance = await checkBalance.mutateAsync();
      toast.success(`Balance: $${balance.balance.toFixed(2)}`);
      utils.admin.getApiConfig.invalidate();
    } catch (error: any) {
      toast.error(error.message || "Failed to check balance");
    }
  };

  const handleSyncPackages = async () => {
    try {
      const result = await syncPackages.mutateAsync();
      toast.success(`Synced ${result.count} packages from API`);
      utils.packages.list.invalidate();
    } catch (error: any) {
      toast.error(error.message || "Failed to sync packages");
    }
  };

  if (!isAuthenticated || !user || user.role !== 'admin') {
    return null;
  }

  const totalRevenue = allOrders?.reduce((sum, order) => {
    return order.status === 'completed' ? sum + order.totalAmount : sum;
  }, 0) || 0;

  const completedOrders = allOrders?.filter(o => o.status === 'completed').length || 0;
  const pendingOrders = allOrders?.filter(o => o.status === 'pending').length || 0;

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container py-12">
        <div className="mb-8">
          <Button variant="ghost" asChild>
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
        </div>

        <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatPrice(totalRevenue)}</div>
              <p className="text-xs text-muted-foreground">From completed orders</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completedOrders}</div>
              <p className="text-xs text-muted-foreground">{pendingOrders} pending</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">API Balance</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {apiConfig?.balance ? formatPrice(apiConfig.balance) : "N/A"}
              </div>
              <p className="text-xs text-muted-foreground">
                {apiConfig?.lastBalanceCheck 
                  ? `Updated ${new Date(apiConfig.lastBalanceCheck).toLocaleDateString()}`
                  : "Not checked yet"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* API Configuration */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>eSIM Access API Configuration</CardTitle>
            <CardDescription>
              Configure your eSIM Access reseller account credentials
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="accessCode">Access Code</Label>
              <Input
                id="accessCode"
                type="password"
                placeholder="Enter your eSIM Access API key"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Get your access code from your eSIM Access dashboard
              </p>
            </div>

            <div className="flex gap-2">
              <Button 
                onClick={handleSaveApiConfig}
                disabled={updateApiConfig.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Configuration
              </Button>
              <Button 
                variant="outline"
                onClick={handleCheckBalance}
                disabled={checkBalance.isPending || !apiConfig?.isActive}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Check Balance
              </Button>
              <Button 
                variant="outline"
                onClick={handleSyncPackages}
                disabled={syncPackages.isPending || !apiConfig?.isActive}
              >
                <Package className="w-4 h-4 mr-2" />
                Sync Packages
              </Button>
            </div>

            {apiConfig?.isActive && (
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-sm text-green-800 dark:text-green-200">
                  ✓ API is configured and active
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest customer orders</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {allOrders?.slice(0, 10).map((order) => (
                <div key={order.id} className="flex items-center justify-between py-3 border-b last:border-0">
                  <div className="space-y-1">
                    <p className="font-medium">{order.orderNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.customerName || order.customerEmail}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-bold">{formatPrice(order.totalAmount)}</p>
                    <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}

              {(!allOrders || allOrders.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No orders yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

