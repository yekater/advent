import AdventApp from "@/components/advent/AdventApp";
export const dynamic = "force-dynamic";
export default async function RecipientPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <AdventApp recipientToken={token} />;
}
