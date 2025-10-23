import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APP_TITLE, getLoginUrl, formatPrice, formatDataAmount } from "@/const";
import { trpc } from "@/lib/trpc";
import { ShoppingCart, Globe, Zap, Shield, Wifi } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const { data: packages, isLoading } = trpc.packages.list.useQuery();
  const addToCart = trpc.cart.add.useMutation();

  const handleAddToCart = async (packageId: number) => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }

    try {
      await addToCart.mutateAsync({ packageId, quantity: 1 });
      toast.success("Added to cart!");
    } catch (error) {
      toast.error("Failed to add to cart");
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-background border-b">
        <div className="container py-20 lg:py-32">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <Badge variant="secondary" className="mb-4">
              <Wifi className="w-3 h-3 mr-1" />
              Global Connectivity
            </Badge>
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-balance">
              Stay Connected
              <span className="block text-primary mt-2">Anywhere in the World</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
              Instant eSIM activation for travelers. No physical SIM cards, no roaming fees. 
              Get connected in over 100 countries with just a few clicks.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Button size="lg" asChild>
                <a href="#packages">Browse eSIM Plans</a>
              </Button>
              {!isAuthenticated && (
                <Button size="lg" variant="outline" asChild>
                  <a href={getLoginUrl()}>Sign In</a>
                </Button>
              )}
              {isAuthenticated && (
                <Button size="lg" variant="outline" asChild>
                  <Link href="/my-esims">My eSIMs</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Instant Activation</h3>
              <p className="text-muted-foreground text-sm">
                Get your eSIM activated within minutes. No waiting, no shipping delays.
              </p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Globe className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Global Coverage</h3>
              <p className="text-muted-foreground text-sm">
                Access reliable networks in over 100 countries worldwide.
              </p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Secure & Reliable</h3>
              <p className="text-muted-foreground text-sm">
                Enterprise-grade security with 24/7 support for peace of mind.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Packages Section */}
      <section id="packages" className="py-20">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">Choose Your Plan</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Select the perfect data plan for your destination and duration
            </p>
          </div>

          {isLoading && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading packages...</p>
            </div>
          )}

          {!isLoading && packages && packages.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No packages available yet. Check back soon!</p>
            </div>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages?.map((pkg) => (
              <Card key={pkg.id} className="flex flex-col hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant={pkg.featured ? "default" : "secondary"}>
                      {pkg.country}
                    </Badge>
                    {pkg.featured && (
                      <Badge variant="default">Featured</Badge>
                    )}
                  </div>
                  <CardTitle className="text-2xl">{pkg.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {pkg.description || `${formatDataAmount(pkg.dataAmount)} data for ${pkg.validityDays} days`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 space-y-3">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Data:</span>
                      <span className="font-medium">{formatDataAmount(pkg.dataAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Validity:</span>
                      <span className="font-medium">{pkg.validityDays} days</span>
                    </div>
                    {pkg.speed && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Speed:</span>
                        <span className="font-medium">{pkg.speed}</span>
                      </div>
                    )}
                    {pkg.network && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Network:</span>
                        <span className="font-medium text-xs">{pkg.network}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-3">
                  <div className="w-full flex items-baseline justify-between">
                    <span className="text-3xl font-bold">{formatPrice(pkg.price)}</span>
                    <span className="text-sm text-muted-foreground">{pkg.currency}</span>
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => handleAddToCart(pkg.id)}
                    disabled={addToCart.isPending}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add to Cart
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container text-center space-y-6">
          <h2 className="text-4xl font-bold">Ready to Get Started?</h2>
          <p className="text-xl opacity-90 max-w-2xl mx-auto">
            Join thousands of travelers who trust our eSIM service for seamless connectivity worldwide.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <a href="#packages">Browse Plans</a>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>&copy; 2025 {APP_TITLE}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

