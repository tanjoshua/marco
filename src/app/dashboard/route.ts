import { workos } from "@/lib/workos";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

export async function GET() {
  const userInfo = await withAuth({ ensureSignedIn: true });

  const orgs = await workos.userManagement.listOrganizationMemberships({
    userId: userInfo.user.id
  })

  const selectedOrg = orgs.data[0];

  if (!selectedOrg) {
    throw new Error("No organization found for user");
  }


  redirect(`/dashboard/org/${selectedOrg.organizationId}`);
}
