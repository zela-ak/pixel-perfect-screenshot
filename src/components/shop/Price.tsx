import { formatPrice, getPricing, type Book } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Props = { book: Book; className?: string; size?: "sm" | "lg" };

export function Price({ book, className, size = "sm" }: Props) {
  const pricing = getPricing(book);
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-semibold", size === "lg" ? "text-xl" : "text-sm")}>
        {formatPrice(pricing.price)}
      </span>
      {pricing.originalPrice != null && (
        <>
          <s className="text-xs text-muted-foreground">
            <span className="sr-only">Was </span>
            {formatPrice(pricing.originalPrice)}
          </s>
          <span className="text-xs font-semibold text-glow">Save {pricing.percentOff}%</span>
        </>
      )}
    </span>
  );
}
