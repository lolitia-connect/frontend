import ServerDetail from "@/sections/servers/server-detail";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ServerDetail id={id} key={id} />;
}
