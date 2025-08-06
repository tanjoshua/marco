"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X, Upload, FileText, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
    onFileSelect: (file: File) => void;
    onFileRemove: () => void;
    acceptedTypes?: string[];
    maxSize?: number;
    label: string;
    description?: string;
    required?: boolean;
    disabled?: boolean;
    className?: string;
    selectedFile?: File | null;
    error?: string | null;
}

export function FileUpload({
    onFileSelect,
    onFileRemove,
    acceptedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown', 'text/x-markdown'],
    maxSize = 5 * 1024 * 1024, // 5MB
    label,
    description,
    required = false,
    disabled = false,
    className,
    selectedFile,
    error
}: FileUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const validateFile = (file: File): string | null => {
        if (!acceptedTypes.includes(file.type)) {
            return 'Invalid file type. Please upload PDF, DOC, DOCX, TXT, or Markdown files only.';
        }

        if (file.size > maxSize) {
            return `File too large. Maximum size is ${formatFileSize(maxSize)}.`;
        }

        return null;
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const validationError = validateFile(file);
        if (validationError) {
            // Error will be handled by parent component
            return;
        }

        onFileSelect(file);
    };

    const handleRemoveFile = () => {
        onFileRemove();

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (!file) return;

        const validationError = validateFile(file);
        if (validationError) {
            // Error will be handled by parent component
            return;
        }

        onFileSelect(file);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
    };

    return (
        <div className={cn("space-y-2", className)}>
            <Label htmlFor="file-upload" className="text-sm font-medium">
                {label} {required && <span className="text-red-500">*</span>}
            </Label>

            {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
            )}

            {!selectedFile ? (
                <div
                    className={cn(
                        "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                        "hover:border-primary/50 hover:bg-accent/50",
                        disabled && "opacity-50 cursor-not-allowed",
                        error && "border-red-500 bg-red-50 dark:bg-red-950/20"
                    )}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onClick={() => !disabled && fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={acceptedTypes.join(',')}
                        onChange={handleFileSelect}
                        className="hidden"
                        disabled={disabled}
                        id="file-upload"
                    />

                    <div className="space-y-2">
                        <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                        <div>
                            <p className="text-sm font-medium">
                                Click to upload or drag and drop
                            </p>
                            <p className="text-xs text-muted-foreground">
                                PDF, DOC, DOCX up to {formatFileSize(maxSize)}
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="border rounded-lg p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <FileText className="h-5 w-5 text-blue-600" />
                            <div>
                                <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                                    {selectedFile.name}
                                </p>
                                <p className="text-xs text-blue-600 dark:text-blue-400">
                                    {formatFileSize(selectedFile.size)} • Ready to upload
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleRemoveFile}
                            disabled={disabled}
                            className="text-blue-600 hover:text-blue-800 hover:bg-blue-100"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {error && (
                <div className="flex items-center space-x-2 text-sm text-red-600 dark:text-red-400">
                    <AlertCircle className="h-4 w-4" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
} 