import { useState, useEffect } from "react";
import { getImages } from "./imageStore";

/**
 * Hook to resolve image IDs to base64 data URLs from IndexedDB.
 * Returns a map of id → dataURL.
 */
export function useImages(imageIds: string[]): Record<string, string> {
  const [images, setImages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (imageIds.length === 0) {
      setImages({});
      return;
    }
    let cancelled = false;
    getImages(imageIds).then((result) => {
      if (!cancelled) setImages(result);
    });
    return () => { cancelled = true; };
  }, [imageIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  return images;
}

/**
 * Resolve image IDs to an ordered array of data URLs.
 */
export function useImageArray(imageIds: string[]): string[] {
  const map = useImages(imageIds);
  return imageIds.map((id) => map[id]).filter(Boolean);
}
