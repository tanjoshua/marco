import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function OnboardingLoading() {
    return (
        <div className="min-h-screen bg-background">
            <div className="container max-w-4xl mx-auto py-16 px-4">
                <div className="text-center mb-12">
                    <Skeleton className="h-12 w-64 mx-auto mb-4" />
                    <Skeleton className="h-6 w-48 mx-auto mb-2" />
                    <Skeleton className="h-4 w-96 mx-auto" />
                </div>

                <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
                    {[1, 2].map((item) => (
                        <Card key={item} className="border-2">
                            <CardHeader className="text-center">
                                <Skeleton className="h-16 w-16 rounded-full mx-auto mb-4" />
                                <Skeleton className="h-6 w-32 mx-auto mb-2" />
                                <Skeleton className="h-4 w-48 mx-auto" />
                            </CardHeader>
                            <CardContent className="text-center">
                                <div className="space-y-2 mb-6">
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-3/4 mx-auto" />
                                </div>
                                <Skeleton className="h-10 w-full" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}