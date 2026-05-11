import { Sparkles, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { ImageWithFallback } from "./image-with-fallback";
import { useState } from "react";

const fmtVND = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Math.round(n));

interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  reviews: number;
  image: string;
  reason: string;
}

const recommendedProducts: Product[] = [
  { id: "1", name: "Cashmere Blend Cardigan", price: 169.00, rating: 4.7, reviews: 892, image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400", reason: "Based on your browsing in Sweaters" },
  { id: "2", name: "Leather Ankle Boots", price: 249.00, rating: 4.9, reviews: 1234, image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=400", reason: "Complements your recent purchases" },
  { id: "3", name: "Silk Scarf Collection", price: 89.00, rating: 4.8, reviews: 2103, image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=400", reason: "Trending in Accessories" },
  { id: "4", name: "High-Waist Wide Leg Pants", price: 159.00, rating: 4.6, reviews: 567, image: "https://images.unsplash.com/photo-1594633313593-bab3825d0caf?w=400", reason: "Frequently bought together" },
  { id: "5", name: "Structured Wool Blazer", price: 289.00, rating: 4.5, reviews: 423, image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400", reason: "Perfect for your style" },
  { id: "6", name: "Minimalist Leather Belt", price: 79.00, rating: 4.7, reviews: 1089, image: "https://images.unsplash.com/photo-1624222247344-40a65c4e41d5?w=400", reason: "Complete your wardrobe" },
];

interface AIRecommendationsProps {
  onProductClick?: (productId: string) => void;
}

export function AIRecommendations({ onProductClick }: AIRecommendationsProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const itemsPerPage = 4;
  const maxIndex = Math.max(0, recommendedProducts.length - itemsPerPage);

  const handlePrevious = () => setCurrentIndex((prev) => Math.max(0, prev - 1));
  const handleNext = () => setCurrentIndex((prev) => Math.min(maxIndex, prev + 1));

  const visibleProducts = recommendedProducts.slice(currentIndex, currentIndex + itemsPerPage);

  return (
    <div className="py-12">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="flex items-center gap-2">
            <Sparkles className="size-6 text-primary" />
            AI Recommendations for You
          </h2>
          <p className="text-muted-foreground">Personalized picks based on your preferences and browsing history</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={handlePrevious} disabled={currentIndex === 0}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleNext} disabled={currentIndex >= maxIndex}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {visibleProducts.map((product) => (
          <Card key={product.id} className="cursor-pointer hover:shadow-lg transition-shadow group relative" onClick={() => onProductClick?.(product.id)}>
            <Badge className="absolute top-4 left-4 z-10 bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0">
              <Sparkles className="size-3 mr-1" />
              AI Pick
            </Badge>
            <CardContent className="p-0">
              <div className="relative aspect-square overflow-hidden rounded-t-lg">
                <ImageWithFallback src={product.image} alt={product.name} className="object-cover w-full h-full group-hover:scale-105 transition-transform" />
              </div>
              <div className="p-4">
                <h4 className="mb-2 line-clamp-2">{product.name}</h4>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="size-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm">{product.rating}</span>
                  <span className="text-xs text-muted-foreground">({product.reviews.toLocaleString()})</span>
                </div>
                <p className="text-lg text-primary mb-2">{fmtVND(product.price)}</p>
                <p className="text-xs text-muted-foreground italic line-clamp-1">{product.reason}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
