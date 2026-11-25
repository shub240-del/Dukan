import { cn } from "@/lib/utils/cn";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-[color:var(--surface)]",
        "border-[color:var(--color-sand-300)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
