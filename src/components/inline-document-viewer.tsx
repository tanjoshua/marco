"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2, AlertCircle, Eye, EyeOff, Maximize2, X } from 'lucide-react';
import { Document } from '@/lib/db/schema/applications';
import { toast } from 'sonner';
import Image from 'next/image';

interface InlineDocumentViewerProps {
    document: Document;
    className?: string;
    autoLoad?: boolean;
}

export function InlineDocumentViewer({ document, className = "", autoLoad = true }: InlineDocumentViewerProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(true);
    const [isFullScreen, setIsFullScreen] = useState(false);

    const loadDocument = useCallback(async () => {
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
    }, [document.id, previewUrl]);

    const handleToggleExpanded = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (!isExpanded && !previewUrl) {
            loadDocument();
        }
        setIsExpanded(!isExpanded);
    };

    const handleFullScreen = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (!previewUrl) {
            loadDocument();
        }
        setIsFullScreen(true);
    };

    const handleCloseFullScreen = () => {
        setIsFullScreen(false);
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
    }, [autoLoad, loadDocument, previewUrl]);

    // Handle escape key to close full screen
    useEffect(() => {
        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isFullScreen) {
                handleCloseFullScreen();
            }
        };

        if (isFullScreen) {
            window.document.addEventListener('keydown', handleEscapeKey);
        }

        return () => {
            window.document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [isFullScreen]);

    const handleDownload = async (e?: React.MouseEvent) => {
        e?.stopPropagation();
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
            toast('Download failed', {
                description: 'Could not download the file'
            });
        }
    };

    const getFileExtension = () => {
        return document.fileName.split('.').pop()?.toLowerCase();
    };

    const isPDF = () => getFileExtension() === 'pdf';
    const isImage = () => ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(getFileExtension() || '');

    return (
        <div
            className={`border rounded-lg bg-background cursor-pointer group relative ${className}`}
            onClick={handleFullScreen}
            title="Click to view in full screen"
        >
            {/* Full screen overlay hint for entire card */}
            {isExpanded && previewUrl && (
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200 rounded-lg z-10 flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="bg-black/75 text-white px-3 py-2 rounded-lg text-sm flex items-center space-x-2">
                        <Maximize2 className="h-4 w-4" />
                        <span>Click to view full screen</span>
                    </div>
                </div>
            )}

            {/* Document Header */}
            <div className="flex items-center justify-between p-4 border-b relative z-20">
                <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                        <p className="text-sm font-medium">{document.fileName}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                            {document.documentType}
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
                    {(isExpanded && previewUrl) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleFullScreen}
                            title="View in full screen"
                        >
                            <Maximize2 className="h-4 w-4" />
                        </Button>
                    )}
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
                <div className="p-4 relative z-20">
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
                                        alt={document.fileName}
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

            {/* Full Screen Modal */}
            {isFullScreen && previewUrl && (
                <div
                    className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
                    onClick={handleCloseFullScreen}
                >
                    {/* Close button */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleCloseFullScreen();
                        }}
                        className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
                    >
                        <X className="h-6 w-6" />
                    </Button>

                    {/* Document header in full screen */}
                    <div className="absolute top-4 left-4 z-10 text-white">
                        <div className="flex items-center space-x-2">
                            <FileText className="h-5 w-5" />
                            <span className="text-sm font-medium">{document.fileName}</span>
                        </div>
                    </div>

                    {/* Download button in full screen */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(e);
                        }}
                        className="absolute top-4 right-16 z-10 text-white hover:bg-white/20"
                    >
                        <Download className="h-5 w-5" />
                    </Button>

                    {/* Full screen document content - prevent close on content click */}
                    <div
                        className="w-full h-full p-16 flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {isPDF() ? (
                            <embed
                                src={previewUrl}
                                type="application/pdf"
                                className="w-full h-full rounded-lg"
                            />
                        ) : isImage() ? (
                            <Image
                                src={previewUrl}
                                alt={document.fileName}
                                width={1200}
                                height={800}
                                className="max-w-full max-h-full object-contain"
                                unoptimized={true}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full bg-background/10 rounded-lg border border-white/20">
                                <div className="text-center space-y-4">
                                    <FileText className="h-16 w-16 mx-auto text-white" />
                                    <div>
                                        <p className="font-medium text-white text-lg">
                                            Preview not available
                                        </p>
                                        <p className="text-white/80">
                                            This file type cannot be previewed in the browser.
                                        </p>
                                        <p className="text-white/80">
                                            Please download the file to view it.
                                        </p>
                                    </div>
                                    <Button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDownload(e);
                                        }}
                                        variant="secondary"
                                    >
                                        <Download className="h-4 w-4 mr-2" />
                                        Download File
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
} 