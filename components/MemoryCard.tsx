"use client";

import { useState } from "react";
import { Memory } from "@/lib/types";
import { useImageArray } from "@/lib/useImages";
import { Pencil, Trash2, MapPin, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import ImageViewer from "./ImageViewer";

interface MemoryCardProps {
  memory: Memory;
  onEdit: (memory: Memory) => void;
  onDelete: (id: string) => void;
}

export default function MemoryCard({ memory, onEdit, onDelete }: MemoryCardProps) {
  const images = useImageArray(memory.imageIds);
  const [imgIndex, setImgIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });

  return (
    <>
      <div className="card-elevated rounded-2xl overflow-hidden animate-fade-in">
        {images.length > 0 && (
          <div className="relative aspect-[4/3] bg-gray-50 group overflow-hidden">
            <img
              src={images[imgIndex]}
              alt={`${memory.title} - รูปที่ ${imgIndex + 1}`}
              className="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-105"
              onClick={() => setViewerOpen(true)}
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
            {images.length > 1 && (
              <>
                <button onClick={(e) => { e.stopPropagation(); setImgIndex((p) => (p - 1 + images.length) % images.length); }} className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm btn-press" aria-label="รูปก่อนหน้า"><ChevronLeft size={14} className="text-gray-600" /></button>
                <button onClick={(e) => { e.stopPropagation(); setImgIndex((p) => (p + 1) % images.length); }} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm btn-press" aria-label="รูปถัดไป"><ChevronRight size={14} className="text-gray-600" /></button>
                <div className="absolute bottom-2.5 left-0 right-0 flex justify-center gap-1.5">
                  {images.map((_, i) => (
                    <button key={i} onClick={(e) => { e.stopPropagation(); setImgIndex(i); }} className={`rounded-full transition-all ${i === imgIndex ? "w-4 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/50"}`} aria-label={`ดูรูปที่ ${i + 1}`} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        <div className="p-4">
          <h4 className="font-semibold text-gray-800 truncate">{memory.title}</h4>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-rose-400"><MapPin size={11} />{memory.provinceName}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-400"><Calendar size={11} />{formatDate(memory.date)}</span>
          </div>
          {memory.detail && <p className="text-sm text-gray-500 mt-2.5 line-clamp-3 leading-relaxed">{memory.detail}</p>}
          <div className="flex gap-1 mt-3 pt-3 border-t border-gray-50">
            <button onClick={() => onEdit(memory)} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition btn-press"><Pencil size={12} />แก้ไข</button>
            <button onClick={() => { if (confirm("ลบความทรงจำนี้?")) onDelete(memory.id); }} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition btn-press"><Trash2 size={12} />ลบ</button>
          </div>
        </div>
      </div>
      {viewerOpen && <ImageViewer images={images} initialIndex={imgIndex} onClose={() => setViewerOpen(false)} />}
    </>
  );
}
