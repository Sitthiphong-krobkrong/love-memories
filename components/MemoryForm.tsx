"use client";

import { useState, useRef, useEffect } from "react";
import { Memory } from "@/lib/types";
import { saveImage, deleteImage, getImages } from "@/lib/imageStore";
import { MapPin, Camera, X, Save, ArrowLeft, Loader2 } from "lucide-react";

interface MemoryFormProps {
  provinceId: string;
  provinceName: string;
  editMemory?: Memory | null;
  onSave: (memory: Memory) => void;
  onCancel: () => void;
}

// Temp image: has an ID (for IndexedDB) and a preview URL
interface TempImage {
  id: string;
  preview: string;
}

export default function MemoryForm({ provinceId, provinceName, editMemory, onSave, onCancel }: MemoryFormProps) {
  const [title, setTitle] = useState(editMemory?.title || "");
  const [detail, setDetail] = useState(editMemory?.detail || "");
  const [date, setDate] = useState(editMemory?.date || "");
  const [tempImages, setTempImages] = useState<TempImage[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load existing images when editing
  useEffect(() => {
    if (editMemory && editMemory.imageIds.length > 0) {
      getImages(editMemory.imageIds).then((map) => {
        const loaded: TempImage[] = editMemory.imageIds
          .filter((id) => map[id])
          .map((id) => ({ id, preview: map[id] }));
        setTempImages(loaded);
      });
    }
  }, [editMemory]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxSize = 1200;
          let w = img.width, h = img.height;
          if (w > maxSize || h > maxSize) {
            if (w > h) { h = (h / w) * maxSize; w = maxSize; }
            else { w = (w / h) * maxSize; h = maxSize; }
          }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        img.src = ev.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const remaining = 5 - tempImages.length;
    const toProcess = Array.from(files).slice(0, remaining);

    for (const file of toProcess) {
      const compressed = await compressImage(file);
      const id = crypto.randomUUID();
      setTempImages((prev) => [...prev, { id, preview: compressed }].slice(0, 5));
    }
  };

  const removeImage = async (index: number) => {
    const img = tempImages[index];
    // If it was an existing image (from edit), delete from IndexedDB
    if (editMemory?.imageIds.includes(img.id)) {
      await deleteImage(img.id);
    }
    setTempImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    setSaving(true);

    try {
      // Save all images to IndexedDB
      for (const img of tempImages) {
        await saveImage(img.id, img.preview);
      }

      // Delete removed images (if editing)
      if (editMemory) {
        const removedIds = editMemory.imageIds.filter(
          (id) => !tempImages.some((t) => t.id === id)
        );
        for (const id of removedIds) {
          await deleteImage(id);
        }
      }

      onSave({
        id: editMemory?.id || crypto.randomUUID(),
        provinceId,
        provinceName,
        title: title.trim(),
        detail: detail.trim(),
        date,
        imageIds: tempImages.map((t) => t.id),
        createdAt: editMemory?.createdAt || new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onCancel} className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center transition text-gray-400 btn-press">
          <ArrowLeft size={15} />
        </button>
        <div className="flex items-center gap-2 flex-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-400 to-rose-500 flex items-center justify-center shadow-sm">
            <MapPin size={14} className="text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 text-sm leading-tight">{provinceName}</h3>
            <p className="text-[10px] text-gray-400">{editMemory ? "แก้ไขความทรงจำ" : "เพิ่มความทรงจำใหม่"}</p>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="title" className="block text-xs font-medium text-gray-500 mb-1.5">หัวข้อ</label>
        <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น เดทแรกของเรา" className="w-full px-4 py-2.5 bg-gray-50/80 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-rose-200 focus:border-rose-300 focus:bg-white outline-none transition" required />
      </div>

      <div>
        <label htmlFor="detail" className="block text-xs font-medium text-gray-500 mb-1.5">รายละเอียด</label>
        <textarea id="detail" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="เล่าเรื่องราวของเรา..." rows={3} className="w-full px-4 py-2.5 bg-gray-50/80 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-rose-200 focus:border-rose-300 focus:bg-white outline-none transition resize-none" />
      </div>

      <div>
        <label htmlFor="date" className="block text-xs font-medium text-gray-500 mb-1.5">วันที่</label>
        <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50/80 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-rose-200 focus:border-rose-300 focus:bg-white outline-none transition" required />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-2">รูปภาพ ({tempImages.length}/5)</label>
        <div className="flex flex-wrap gap-2 mb-3">
          {tempImages.map((img, i) => (
            <div key={img.id} className="relative w-16 h-16 rounded-xl overflow-hidden group/img shadow-sm">
              <img src={img.preview} alt={`รูปที่ ${i + 1}`} className="w-full h-full object-cover" />
              <button type="button" onClick={() => removeImage(i)} className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center" aria-label={`ลบรูปที่ ${i + 1}`}>
                <X size={14} className="text-white" />
              </button>
            </div>
          ))}
        </div>
        {tempImages.length < 5 && (
          <>
            <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" aria-label="เลือกรูปภาพ" />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 px-4 py-2 text-xs text-rose-500 bg-rose-50/80 rounded-xl border border-rose-100 hover:bg-rose-100 transition btn-press">
              <Camera size={14} /> เพิ่มรูป
            </button>
          </>
        )}
      </div>

      <button type="submit" disabled={saving} className="w-full inline-flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-rose-500 to-rose-400 text-white rounded-xl hover:from-rose-600 hover:to-rose-500 transition font-medium shadow-md shadow-rose-200/50 btn-press disabled:opacity-60">
        {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
        {saving ? "กำลังบันทึก..." : "บันทึกความทรงจำ"}
      </button>
    </form>
  );
}
