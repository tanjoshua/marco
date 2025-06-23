import { put, del } from '@vercel/blob'

export interface UploadResult {
  url: string
  pathname: string
  downloadUrl: string
}

export async function uploadFile(
  file: File,
  organizationId: string,
  jobId: string,
  documentType: string = 'resume'
): Promise<UploadResult> {
  try {
    // Generate unique filename
    const timestamp = Date.now()
    const fileExtension = file.name.split('.').pop()
    const fileName = `${documentType}_${timestamp}.${fileExtension}`
    
    // Create organized path structure
    const pathname = `${organizationId}/jobs/${jobId}/applications/${timestamp}/${fileName}`
    
    // Upload to Vercel Blob
    const blob = await put(pathname, file, {
      access: 'public',
      addRandomSuffix: false,
    })

    return {
      url: blob.url,
      pathname: blob.pathname,
      downloadUrl: blob.downloadUrl,
    }
  } catch (error) {
    console.error('Error uploading file to Vercel Blob:', error)
    throw new Error('Failed to upload file')
  }
}

export async function deleteFile(pathname: string): Promise<void> {
  try {
    await del(pathname)
  } catch (error) {
    console.error('Error deleting file from Vercel Blob:', error)
    throw new Error('Failed to delete file')
  }
}

export function getFileUrl(pathname: string): string {
  // Vercel Blob URLs follow a predictable pattern
  return `https://blob.vercel-storage.com/${pathname}`
}

export function validateFileType(file: File): boolean {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ]
  
  return allowedTypes.includes(file.type)
}

export function validateFileSize(file: File, maxSizeMB: number = 5): boolean {
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  return file.size <= maxSizeBytes
}