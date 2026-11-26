import { OrderDetail } from "@/components/orders/OrderDetail";

/**
 * Server shell for the order detail route.
 *
 * The param is resolved here so the client component below never has to
 * block a prerender on it. The order data itself lives in the browser store,
 * which is why the detail view is a client component.
 */
export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
