import { Memory } from "./types";

const STORAGE_KEY = "love-memories";

export function getMemories(): Memory[] {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  // Migrate old format: rename "images" to "imageIds" if needed
  const parsed = JSON.parse(data);
  return parsed.map((m: Record<string, unknown>) => {
    if ("images" in m && !("imageIds" in m)) {
      return { ...m, imageIds: m.images, images: undefined };
    }
    return m;
  });
}

export function saveMemory(memory: Memory): void {
  const memories = getMemories();
  const index = memories.findIndex((m) => m.id === memory.id);
  if (index >= 0) {
    memories[index] = memory;
  } else {
    memories.push(memory);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
}

export function deleteMemory(id: string): void {
  const memories = getMemories().filter((m) => m.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
}
