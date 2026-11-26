import { Card } from "@/components/ui/Card";

/**
 * Context-specific empty state (spec §81). Never "No data found" when a more
 * useful sentence is possible.
 */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-10 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[color:var(--color-ink-500)]">
        {body}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}
