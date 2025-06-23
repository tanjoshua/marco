import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { workos } from "@/lib/workos";

// Fallback component for sidebar loading
function SidebarSkeleton() {
  return (
    <div className="w-64 border-r bg-sidebar p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-md" />
        ))}
      </div>
      <div className="absolute bottom-4 left-4 right-4">
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    </div>
  );
}

export default async function DashboardLayout({
  params,
  children,
}: {
  params: Promise<{ orgId: string }>
  children: React.ReactNode;
}) {
  const { orgId } = await params;

  const org = await workos.organizations.getOrganization(orgId);
  const userInfo = await withAuth({ ensureSignedIn: true });


  return (
    <SidebarProvider>
      <Suspense fallback={<SidebarSkeleton />}>
        <AppSidebar userInfo={userInfo} org={org} />
      </Suspense>
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center px-4">
            <SidebarTrigger />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
