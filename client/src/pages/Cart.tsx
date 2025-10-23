import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice, formatDataAmount, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useEffect } from "react";

export default function Cart() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { data: cartItems, isLoading } = trpc.cart.get.useQuery();
  const removeFromCart = trpc.cart.remove.useMutation();
  const createOrder = trpc.orders.create.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  const handleRemove = async (cartItemId: number) => {
    try {
      await removeFromCart.mutateAsync({ cartItemId });
      utils.cart.get.invalidate();
      toast.success("Removed from cart");
    } catch (error) {
      toast.error("Failed to remove item");
    }
  };

  const handleCheckout = async () => {
    if (!cartItems || cartItems.length === 0) return;

    try {
      const items = cartItems.map(item => ({
        packageId: item.package!.id,
        quantity: item.quantity,
      }));

      const result = await createOrder.mutateAsync({ items });
      toast.success("Order created!");
      setLocation(`/checkout/${result.orderId}`);
    } catch (error) {
      toast.error("Failed to create order");
    }
  };

  const totalAmount = cartItems?.reduce((sum, item) => {
    return sum + (item.package?.price || 0) * item.quantity;
  }, 0) || 0;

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
              Continue Shopping
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            <h1 className="text-3xl font-bold mb-6">Shopping Cart</h1>

            {isLoading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Loading cart...</p>
                </CardContent>
              </Card>
            )}

            {!isLoading && (!cartItems || cartItems.length === 0) && (
              <Card>
                <CardContent className="py-12 text-center space-y-4">
                  <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Your cart is empty</h3>
                    <p className="text-muted-foreground">Add some eSIM packages to get started</p>
                  </div>
                  <Button asChild>
                    <Link href="/">Browse Packages</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {cartItems?.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-2">{item.package?.name}</h3>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>{item.package?.country}</p>
                        <p>{formatDataAmount(item.package?.dataAmount || 0)} • {item.package?.validityDays} days</p>
                      </div>
                    </div>
                    <div className="text-right space-y-2">
                      <p className="text-xl font-bold">{formatPrice((item.package?.price || 0) * item.quantity)}</p>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemove(item.id)}
                        disabled={removeFromCart.isPending}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">{formatPrice(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-medium">$0.00</span>
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between">
                    <span className="font-semibold">Total</span>
                    <span className="text-2xl font-bold">{formatPrice(totalAmount)}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleCheckout}
                  disabled={!cartItems || cartItems.length === 0 || createOrder.isPending}
                >
                  Proceed to Checkout
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

