import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatPrice, formatDataAmount, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { QrCode, RefreshCw, Download, ArrowLeft, Smartphone } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useEffect } from "react";

export default function MyEsims() {
  const { isAuthenticated } = useAuth();
  const { data: esims, isLoading: esimsLoading } = trpc.esims.list.useQuery();
  const { data: orders, isLoading: ordersLoading } = trpc.orders.list.useQuery();
  const refreshStatus = trpc.esims.refreshStatus.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  const handleRefreshStatus = async (iccid: string) => {
    try {
      await refreshStatus.mutateAsync({ iccid });
      utils.esims.list.invalidate();
      toast.success("Status updated");
    } catch (error: any) {
      toast.error(error.message || "Failed to refresh status");
    }
  };

  const handleDownloadQR = (qrCode: string, iccid: string) => {
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `esim-${iccid}.png`;
    link.click();
  };

  if (!isAuthenticated) {
    return null;
  }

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

        <h1 className="text-4xl font-bold mb-8">My eSIMs</h1>

        <Tabs defaultValue="esims" className="space-y-6">
          <TabsList>
            <TabsTrigger value="esims">Active eSIMs</TabsTrigger>
            <TabsTrigger value="orders">Order History</TabsTrigger>
          </TabsList>

          {/* eSIMs Tab */}
          <TabsContent value="esims" className="space-y-4">
            {esimsLoading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Loading your eSIMs...</p>
                </CardContent>
              </Card>
            )}

            {!esimsLoading && (!esims || esims.length === 0) && (
              <Card>
                <CardContent className="py-12 text-center space-y-4">
                  <Smartphone className="w-16 h-16 mx-auto text-muted-foreground" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2">No eSIMs yet</h3>
                    <p className="text-muted-foreground">Purchase an eSIM package to get started</p>
                  </div>
                  <Button asChild>
                    <Link href="/">Browse Packages</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {esims?.map((esim) => (
                <Card key={esim.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>{esim.packageCode}</CardTitle>
                        <CardDescription className="mt-1">ICCID: {esim.iccid}</CardDescription>
                      </div>
                      <Badge variant={esim.status === 'active' ? 'default' : 'secondary'}>
                        {esim.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {esim.qrCode && (
                      <div className="bg-white p-4 rounded-lg border">
                        <img 
                          src={esim.qrCode} 
                          alt="QR Code" 
                          className="w-full max-w-[200px] mx-auto"
                        />
                      </div>
                    )}

                    <div className="space-y-2 text-sm">
                      {esim.dataRemaining !== null && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Data Remaining:</span>
                          <span className="font-medium">{formatDataAmount(esim.dataRemaining)}</span>
                        </div>
                      )}
                      {esim.expiryDate && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Expires:</span>
                          <span className="font-medium">
                            {new Date(esim.expiryDate).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                      {esim.activatedAt && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Activated:</span>
                          <span className="font-medium">
                            {new Date(esim.activatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {esim.qrCode && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleDownloadQR(esim.qrCode!, esim.iccid)}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download QR
                        </Button>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleRefreshStatus(esim.iccid)}
                        disabled={refreshStatus.isPending}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        Refresh
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            {ordersLoading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Loading orders...</p>
                </CardContent>
              </Card>
            )}

            {!ordersLoading && (!orders || orders.length === 0) && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No orders yet</p>
                </CardContent>
              </Card>
            )}

            <div className="space-y-4">
              {orders?.map((order) => (
                <Card key={order.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{order.orderNumber}</CardTitle>
                        <CardDescription>
                          {new Date(order.createdAt).toLocaleDateString()} at{' '}
                          {new Date(order.createdAt).toLocaleTimeString()}
                        </CardDescription>
                      </div>
                      <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                        {order.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-muted-foreground">
                        {order.paymentMethod && (
                          <p>Payment: {order.paymentMethod}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">{formatPrice(order.totalAmount)}</p>
                        <p className="text-sm text-muted-foreground">{order.currency}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

