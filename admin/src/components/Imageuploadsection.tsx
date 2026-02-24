import { X, Upload, Image as ImageIcon, Edit } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ImageUploadSectionProps {
  imageFile: File | null
  currentImageUrl?: string
  onImageChange: (file: File | null) => void
}

export function ImageUploadSection({
  imageFile,
  currentImageUrl,
  onImageChange,
}: ImageUploadSectionProps) {
  const previewUrl = imageFile ? URL.createObjectURL(imageFile) : currentImageUrl

  const handleRemoveImage = () => {
    onImageChange(null)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    onImageChange(file)
    // Reset input value to allow selecting the same file again
    e.target.value = ''
  }

  return (
    <div className="space-y-2 col-span-full">
      <label className="text-sm font-medium text-primary">Image</label>
      
      {previewUrl ? (
        <div className="space-y-3">
          {/* Image Preview */}
          <div className="relative w-full h-48 rounded-[4px] border-2 border-dashed border-border overflow-hidden bg-muted/30">
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full h-full object-contain"
            />
          </div>

          {/* Image Info */}
          <div className="flex items-center justify-between">
            <div>
              {imageFile && (
                <p className="text-xs text-muted-foreground">
                  New: {imageFile.name}
                </p>
              )}
              {!imageFile && currentImageUrl && (
                <p className="text-xs text-muted-foreground">
                  Current image
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => document.getElementById('image-upload')?.click()}
                className="rounded-[4px]"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
{     !previewUrl.startsWith('http')    &&     <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleRemoveImage}
                className="rounded-[4px]"
              >
                <X className="w-4 h-4 mr-2" />
                Remove
              </Button>}
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor="image-upload"
          className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-border rounded-[4px] cursor-pointer bg-muted/30 hover:bg-muted/50 transition-colors"
        >
          <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
            <ImageIcon className="w-12 h-12 text-muted-foreground mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">
              Click to upload image
            </p>
            <p className="text-xs text-muted-foreground">
              PNG, JPG, WEBP up to 10MB
            </p>
          </div>
        </label>
      )}

      <input
        id="image-upload"
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  )
}