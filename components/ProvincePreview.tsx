"use client";

import { useState, useMemo } from "react";
import { Memory } from "@/lib/types";
import { useImages } from "@/lib/useImages";
import { MapPin, Calendar, Pencil, Trash2, Plus, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import ImageViewer from "./ImageViewer";

interface ProvincePreviewProps {
  provinceName: string;
  memories: Memory[];
  onAdd: () => void;
  onEdit: (memory: Memory) => void;
  onDelete: (id: string) => void;
}

export default function ProvincePreview({ provinceName, memories, onAdd, onEdit, onDelete }: ProvincePreviewProps) {
  const [viewerImages, setViewerImages] = useState<string[] | null>(null);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [activeImgIndex, setActiveImgIndex] = useState<Record<string, number>>({});

  // Collect all image IDs and load them
  const allImageIds = useMemo(() => memories.flatMap((m) => m.imageIds), [memories]);
  const imageMap = useImages(allImageIds);

  const getIdx = (id: string) => activeImgIndex[id] || 0;
  const setIdx = (id: string, i: number) => setActiveImgIndex((p) => ({ ...p, [id]: i }));

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });

  const getResolvedImages = (m: Memory) => m.imageIds.map((id) => imageMap[id]).filter(Boolean);

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 to-rose-500 flex items-center justify-center shadow-sm">
              <MapPin size={16} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 leading-tight">{provinceName}</h3>
              <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                <Heart size={10} className="text-rose-400" fill="currentColor" />
                {memories.length} ความทรงจำ
              </p>
            </div>
          </div>
          <button onClick={onAdd} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-gradient-to-r from-rose-500 to-rose-400 text-white rounded-xl hover:from-rose-600 hover:to-rose-500 transition shadow-sm shadow-rose-200/50 btn-press">
            <Plus size={13} /> เพิ่ม
          </button>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-rose-100 to-transparent" />

        <div className="space-y-3 pr-0.5">
          {memories.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((m) => {
            const imgs = getResolvedImages(m);
            const idx = getIdx(m.id);
            return (
              <div key={m.id} className="bg-gray-50/80 rounded-2xl overflow-hidden border border-gray-100/60 animate-fade-in">
                {imgs.length > 0 && (
                  <div className="relative aspect-[16/10] bg-gray-100 group overflow-hidden">
                    <img src={imgs[idx]} alt={`${m.title} - รูปที่ ${idx + 1}`} className="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-105" onClick={() => { setViewerImages(imgs); setViewerIndex(idx); }} />
                    <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />
                    {imgs.length > 1 && (
                      <>
                        <button onClick={() => setIdx(m.id, (idx - 1 + imgs.length) % imgs.length)} className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm" aria-label="รูปก่อนหน้า"><ChevronLeft size={12} /></button>
                        <button onClick={() => setIdx(m.id, (idx + 1) % imgs.length)} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm" aria-label="รูปถัดไป"><ChevronRight size={12} /></button>
                        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
                          {imgs.map((_, i) => (
                            <button key={i} onClick={() => setIdx(m.id, i)} className={`rounded-full transition-all ${i === idx ? "w-3.5 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/40"}`} aria-label={`ดูรูปที่ ${i + 1}`} />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
                <div className="p-3.5">
                  <h4 className="font-medium text-gray-800 text-sm truncate">{m.title}</h4>
                  <span className="inline-flex items-center gap-1 mt-1 text-[11px] text-gray-400"><Calendar size={10} />{formatDate(m.date)}</span>
                  {m.detail && <p className="text-xs text-gray-500 mt-2 leading-relaxed">{m.detail}</p>}
                  <div className="flex gap-1 mt-2.5 pt-2.5 border-t border-gray-100/80">
                    <button onClick={() => onEdit(m)} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition btn-press"><Pencil size={10} /> แก้ไข</button>
                    <button onClick={() => { if (confirm("ลบความทรงจำนี้?")) onDelete(m.id); }} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition btn-press"><Trash2 size={10} /> ลบ</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {viewerImages && <ImageViewer images={viewerImages} initialIndex={viewerIndex} onClose={() => setViewerImages(null)} />}
    </>
  );
}
