
export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
    const { orgId } = await params;

    return <div>org {orgId}</div>
}