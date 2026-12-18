import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { SiteNavbar } from "@/components/site-navbar";
import { PublicOverview } from "@/components/public-overview";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) redirect("/painel");

  return (
    <div className="font-sans">
      <SiteNavbar />
      <PublicOverview />
    </div>
  );
}
