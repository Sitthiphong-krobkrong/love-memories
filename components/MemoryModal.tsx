"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function MemoryModal({ isOpen, onClose, children }: MemoryModalProps) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />

      {/* Centering wrapper — min-height ensures we can scroll if content is tall */}
      <div className="min-h-full flex items-start sm:items-center justify-center pt-4 sm:pt-0 px-3 sm:p-4">
        <div
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close */}
          <div className="flex justify-end px-4 pt-3">
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 transition"
              aria-label="ปิด"
            >
              <X size={14} />
            </button>
          </div>

          {/* Content — no internal scroll, the whole overlay scrolls */}
          <div className="px-4 sm:px-5 pb-6">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
