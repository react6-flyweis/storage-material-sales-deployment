import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type ImageLightboxDialogProps = {
  /** Image to show; `null` keeps the lightbox closed. */
  image: { url: string; title?: string } | null;
  onClose: () => void;
};

/** Full-size view of an image sent in the chat. */
export default function ImageLightboxDialog({ image, onClose }: ImageLightboxDialogProps) {
  return (
    <Dialog open={image !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-3 p-3 sm:max-w-4xl">
        <DialogTitle className="pr-8 text-sm font-medium">
          {image?.title || "Image attachment"}
        </DialogTitle>
        {image && (
          <div className="flex items-center justify-center rounded-md bg-black/90">
            <img
              src={image.url}
              alt={image.title || "Image attachment"}
              className="max-h-[80vh] w-auto max-w-full object-contain"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
