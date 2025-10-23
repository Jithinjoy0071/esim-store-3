import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

export default function Checkout() {
  const { isAuthenticated } = useAuth();
  const params = useParams();
  const [, setLocation] = useLocation();
  const orderId = params.orderId ? parseInt(params.orderId) : undefined;
  const [paymentComplete, setPaymentComplete] = useState(false);

  const { data: orderData, isLoading } = trpc.orders.getById.useQuery(
    { orderId: orderId! },
    { enabled: !!orderId }
  );
  const completePayment = trpc.orders.completePayment.useMutation();

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated || !orderId) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="min-h-screen bg-muted/30">
        <div className="container py-12">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Order not found</p>
              <Button asChild className="mt-4">
                <Link href="/">Go Home</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const { order, items } = orderData;

  if (paymentComplete || order.status === 'completed') {
    return (
      <div className="min-h-screen bg-muted/30">
        <div className="container py-12">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-12 text-center space-y-6">
              <CheckCircle2 className="w-16 h-16 mx-auto text-green-500" />
              <div>
                <h2 className="text-3xl font-bold mb-2">Payment Successful!</h2>
                <p className="text-muted-foreground">
                  Your eSIMs are being provisioned and will be available shortly.
                </p>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Order Number</p>
                <p className="text-xl font-mono font-semibold">{order.orderNumber}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button asChild>
                  <Link href="/my-esims">View My eSIMs</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/">Continue Shopping</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const handlePayPalApprove = async (data: any, actions: any) => {
    try {
      const details = await actions.order.capture();
      
      await completePayment.mutateAsync({
        orderId: order.id,
        paymentId: details.id,
        paymentMethod: 'paypal',
      });

      setPaymentComplete(true);
      toast.success("Payment successful!");
    } catch (error: any) {
      toast.error(error.message || "Payment processing failed");
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container py-12">
        <div className="mb-8">
          <Button variant="ghost" asChild>
            <Link href="/cart">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Cart
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Order Summary */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
                <CardDescription>Order #{order.orderNumber}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between items-start py-3 border-b last:border-0">
                    <div>
                      <p className="font-medium">{item.packageName}</p>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-semibold">{formatPrice(item.totalPrice)}</p>
                  </div>
                ))}
                <div className="pt-4 border-t">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Section */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Payment</CardTitle>
                <CardDescription>Complete your purchase securely</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span>$0.00</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-bold">
                      <span>Total</span>
                      <span className="text-xl">{formatPrice(order.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* PayPal Buttons */}
                <div className="pt-4">
                  <PayPalScriptProvider
                    options={{
                      clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || "test",
                      currency: "USD",
                    }}
                  >
                    <PayPalButtons
                      style={{ layout: "vertical" }}
                      createOrder={(data, actions) => {
                        return actions.order.create({
                          intent: "CAPTURE",
                          purchase_units: [
                            {
                              amount: {
                                currency_code: "USD",
                                value: (order.totalAmount / 100).toFixed(2),
                              },
                              description: `eSIM Store Order #${order.orderNumber}`,
                            },
                          ],
                        });
                      }}
                      onApprove={handlePayPalApprove}
                      onError={(err) => {
                        console.error("PayPal Error:", err);
                        toast.error("Payment failed. Please try again.");
                      }}
                    />
                  </PayPalScriptProvider>
                </div>

                <div className="text-xs text-muted-foreground text-center pt-4">
                  <p>Secure payment powered by PayPal</p>
                  <p className="mt-1">Your eSIMs will be delivered instantly after payment</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

