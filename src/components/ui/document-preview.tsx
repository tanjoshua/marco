"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Eye, Download, Loader2, AlertCircle } from 'lucide-react';
import { Document } from '@/lib/db/schema/applications';
import { toast } from 'sonner';
import Image from 'next/image';

interface DocumentPreviewProps {
    document: Document;
    children?: React.ReactNode;
}

export function DocumentPreview({ document, children }: DocumentPreviewProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handlePreview = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Use the secure API route to get the document
            const response = await fetch(`/api/documents/${document.id}`);

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to load document: ${response.status} - ${errorText}`);
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setPreviewUrl(url);
        } catch (error) {
            console.error('Error loading document:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            setError(errorMessage);
            toast('Error loading document', {
                description: errorMessage
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClosePreview = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
    };

    const handleDownload = async () => {
        try {
            const response = await fetch(`/api/documents/${document.id}`);

            if (!response.ok) {
                throw new Error('Failed to download document');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = window.document.createElement('a');
            link.href = url;
            link.download = document.fileName;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading document:', error);
        }
    };

    const getFileExtension = () => {
        return document.fileName.split('.').pop()?.toLowerCase();
    };

    const isPDF = () => getFileExtension() === 'pdf';
    const isImage = () => ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(getFileExtension() || '');

    return (
        <Dialog onOpenChange={(open) => !open && handleClosePreview()}>
            <DialogTrigger asChild>
                {children || (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handlePreview}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Eye className="h-4 w-4" />
                        )}
                    </Button>
                )}
            </DialogTrigger>

            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <FileText className="h-5 w-5" />
                            <span>{document.fileName}</span>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleDownload}
                        >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                        </Button>
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 overflow-hidden">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-center space-y-4">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                                <p className="text-sm text-muted-foreground">Loading document...</p>
                            </div>
                        </div>
                    ) : previewUrl ? (
                        <div className="h-full">
                            {isPDF() ? (
                                <embed
                                    src={previewUrl}
                                    type="application/pdf"
                                    className="w-full h-96 rounded-lg border"
                                />
                            ) : isImage() ? (
                                <div className="flex justify-center">
                                    <Image
                                        src={previewUrl}
                                        alt={document.fileName}
                                        width={800}
                                        height={600}
                                        className="max-w-full max-h-96 object-contain rounded-lg border"
                                        unoptimized={true}
                                    />
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-96 bg-muted/30 rounded-lg border">
                                    <div className="text-center space-y-4">
                                        <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
                                        <div>
                                            <p className="font-medium text-foreground">
                                                Preview not available
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                This file type cannot be previewed in the browser.
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                Please download the file to view it.
                                            </p>
                                        </div>
                                        <Button onClick={handleDownload}>
                                            <Download className="h-4 w-4 mr-2" />
                                            Download File
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-center space-y-4">
                                <AlertCircle className="h-12 w-12 mx-auto text-destructive" />
                                <div>
                                    <p className="font-medium text-destructive">
                                        Failed to load document
                                    </p>
                                    <p className="text-sm text-destructive/80 mt-2">
                                        {error}
                                    </p>
                                </div>
                                <Button onClick={handlePreview} disabled={isLoading}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    Try Again
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-96">
                            <Button onClick={handlePreview} disabled={isLoading}>
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                ) : (
                                    <Eye className="h-4 w-4 mr-2" />
                                )}
                                Preview Document
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
} 