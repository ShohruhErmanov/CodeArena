import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui Badge, restyled with CodeArena tokens. Used for status, never as decoration. */
const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", {
  variants: {
    tone: {
      neutral: "border-line bg-surface-raised text-muted",
      success: "border-success/30 bg-success/10 text-success",
      warning: "border-accent/40 bg-accent/10 text-violet-200",
      danger: "border-danger/40 bg-danger/10 text-danger",
      info: "border-primary/40 bg-primary/10 text-blue-200",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}
