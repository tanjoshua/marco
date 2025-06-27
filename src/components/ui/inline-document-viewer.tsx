"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Document } from '@/lib/types/database';
import { toast } from 'sonner';
import Image from 'next/image';

interface InlineDocumentViewerProps {
    document: Document;
    className?: string;
    autoLoad?: boolean;
}

export function InlineDocumentViewer({ document, className = "", autoLoad = false }: InlineDocumentViewerProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(autoLoad);

    const loadDocument = async () => {
        if (previewUrl) return; // Already loaded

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

    const handleToggleExpanded = () => {
        if (!isExpanded && !previewUrl) {
            loadDocument();
        }
        setIsExpanded(!isExpanded);
    };

    useEffect(() => {
        if (autoLoad) {
            loadDocument();
        }

        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [autoLoad]);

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
            link.download = document.file_name;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading document:', error);
            toast('Download failed', {
                description: 'Could not download the file'
            });
        }
    };

    const getFileExtension = () => {
        return document.file_name.split('.').pop()?.toLowerCase();
    };

    const isPDF = () => getFileExtension() === 'pdf';
    const isImage = () => ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(getFileExtension() || '');

    return (
        <div className={`border rounded-lg bg-background ${className}`}>
            {/* Document Header */}
            <div className="flex items-center justify-between p-4 border-b">
                <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                        <p className="text-sm font-medium">{document.file_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                            {document.document_type}
                        </p>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleToggleExpanded}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isExpanded ? (
                            <>
                                <EyeOff className="h-4 w-4 mr-1" />
                                Hide
                            </>
                        ) : (
                            <>
                                <Eye className="h-4 w-4 mr-1" />
                                View
                            </>
                        )}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownload}
                    >
                        <Download className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Document Content */}
            {isExpanded && (
                <div className="p-4">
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
                                    className="w-full h-[600px] rounded-lg border"
                                />
                            ) : isImage() ? (
                                <div className="flex justify-center">
                                    <Image
                                        src={previewUrl}
                                        alt={document.file_name}
                                        width={800}
                                        height={600}
                                        className="max-w-full max-h-[600px] object-contain rounded-lg border"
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
                                <Button onClick={loadDocument} disabled={isLoading}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    Try Again
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-96">
                            <Button onClick={loadDocument} disabled={isLoading}>
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                ) : (
                                    <Eye className="h-4 w-4 mr-2" />
                                )}
                                Load Document
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
} 