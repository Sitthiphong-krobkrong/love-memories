"use client";

import { useState, useEffect, useMemo } from "react";
import ThailandMap from "@/components/ThailandMap";
import MemoryForm from "@/components/MemoryForm";
import MemoryCard from "@/components/MemoryCard";
import MemoryModal from "@/components/MemoryModal";
import ProvincePreview from "@/components/ProvincePreview";
import { Memory } from "@/lib/types";
import { getMemories, saveMemory, deleteMemory } from "@/lib/storage";
import { deleteImages } from "@/lib/imageStore";
import { Map as MapIcon, List, Clock, Heart, MapPin, Image, ChevronDown } from "lucide-react";

type View = "map" | "list" | "timeline";
type ModalMode = "form" | "preview";

export default function Home() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [view, setView] = useState<View>("map");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>("form");
  const [selectedProvince, setSelectedProvince] = useState<{ id: string; name: string } | null>(null);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [filterProvince, setFilterProvince] = useState<string>("");

  useEffect(() => {
    setMemories(getMemories());
  }, []);

  const handleProvinceClick = (provinceId: string, provinceName: string) => {
    setSelectedProvince({ id: provinceId, name: provinceName });
    setEditingMemory(null);
    const hasMemories = memories.some((m) => m.provinceId === provinceId);
    setModalMode(hasMemories ? "preview" : "form");
    setModalOpen(true);
  };

  const handleSave = (memory: Memory) => {
    saveMemory(memory);
    const updated = getMemories();
    setMemories(updated);
    // After saving, switch to preview if there are memories
    const provinceMemories = updated.filter((m) => m.provinceId === memory.provinceId);
    if (provinceMemories.length > 0) {
      setModalMode("preview");
      setEditingMemory(null);
    } else {
      setModalOpen(false);
      setEditingMemory(null);
    }
  };

  const handleDelete = async (id: string) => {
    const memory = memories.find((m) => m.id === id);
    if (memory) {
      await deleteImages(memory.imageIds);
    }
    deleteMemory(id);
    const updated = getMemories();
    setMemories(updated);
    if (selectedProvince && !updated.some((m) => m.provinceId === selectedProvince.id)) {
      setModalOpen(false);
    }
  };

  const handleEdit = (memory: Memory) => {
    setSelectedProvince({ id: memory.provinceId, name: memory.provinceName });
    setEditingMemory(memory);
    setModalMode("form");
    setModalOpen(true);
  };

  const filteredMemories = useMemo(() => {
    let result = [...memories];
    if (filterProvince) result = result.filter((m) => m.provinceId === filterProvince);
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [memories, filterProvince]);

  const visitedProvinces = useMemo(() => {
    const map = new Map<string, string>();
    memories.forEach((m) => map.set(m.provinceId, m.provinceName));
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [memories]);

  const timeline = useMemo(() => {
    const groups: Record<string, Memory[]> = {};
    filteredMemories.forEach((m) => {
      const key = m.date.substring(0, 7);
      if (!groups[key]) groups[key] = [];
      groups[key].push(m);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredMemories]);

  const stats = useMemo(() => ({
    total: memories.length,
    provinces: new Set(memories.map((m) => m.provinceId)).size,
    photos: memories.reduce((sum, m) => sum + m.imageIds.length, 0),
  }), [memories]);

  const tabs: { key: View; label: string; icon: React.ReactNode }[] = [
    { key: "map", label: "แผนที่", icon: <MapIcon size={16} /> },
    { key: "list", label: "รายการ", icon: <List size={16} /> },
    { key: "timeline", label: "ไทม์ไลน์", icon: <Clock size={16} /> },
  ];

  return (
    <main className="min-h-screen pb-20 sm:pb-12">
      {/* Header */}
      <header className="pt-8 sm:pt-10 pb-5 px-4 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-400 to-rose-500 mb-4 shadow-lg shadow-rose-200/50">
          <Heart size={24} className="text-white" fill="currentColor" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-gradient tracking-tight">ความทรงจำของเรา</h1>
        <p className="text-gray-400 text-xs sm:text-sm mt-1 font-light">ปักหมุดความทรงจำบนแผนที่ไทย</p>

        {/* Stats */}
        <div className="inline-flex gap-1 mt-5 bg-white/70 backdrop-blur-sm rounded-2xl p-3 px-6 shadow-sm border border-white/80">
          {[
            { value: stats.total, label: "ความทรงจำ", icon: <Heart size={11} className="text-rose-400" /> },
            { value: stats.provinces, label: "จังหวัด", icon: <MapPin size={11} className="text-rose-400" /> },
            { value: stats.photos, label: "รูปภาพ", icon: <Image size={11} className="text-rose-400" /> },
          ].map((s, i) => (
            <div key={s.label} className="flex items-center">
              {i > 0 && <div className="w-px h-8 bg-gray-200/60 mx-4" />}
              <div className="text-center">
                <div className="text-lg sm:text-xl font-bold text-gray-800">{s.value}</div>
                <div className="text-[10px] text-gray-400 mt-0.5 inline-flex items-center gap-1 font-light">
                  {s.icon} {s.label}
                </div>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Navigation - sticky on mobile */}
      <nav className="sticky top-0 z-30 flex justify-center px-4 py-3 bg-[#fdf2f8]/80 backdrop-blur-xl sm:relative sm:bg-transparent sm:backdrop-blur-none sm:mb-6" aria-label="เลือกมุมมอง">
        <div className="inline-flex bg-white/80 backdrop-blur-sm rounded-2xl p-1.5 shadow-sm border border-white/90">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setView(tab.key)}
              className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all btn-press ${
                view === tab.key
                  ? "bg-gradient-to-r from-rose-500 to-rose-400 text-white shadow-md shadow-rose-200/40"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-3 sm:px-4">
        {/* Filter */}
        {view !== "map" && visitedProvinces.length > 0 && (
          <div className="mb-4 sm:mb-5 relative inline-block">
            <select
              value={filterProvince}
              onChange={(e) => setFilterProvince(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 bg-white/80 backdrop-blur-sm border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-rose-200 outline-none shadow-sm"
              aria-label="กรองตามจังหวัด"
            >
              <option value="">ทุกจังหวัด</option>
              {visitedProvinces.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        )}

        {/* Map View */}
        {view === "map" && (
          <div className={`glass rounded-2xl sm:rounded-3xl shadow-lg p-3 sm:p-6 ${modalOpen ? "pointer-events-none" : ""}`}>
            <ThailandMap memories={memories} onProvinceClick={handleProvinceClick} />
            <p className="text-center text-[10px] sm:text-xs text-gray-400 mt-2 sm:mt-3">แตะจังหวัดเพื่อเพิ่มความทรงจำ</p>
          </div>
        )}

        {/* List View */}
        {view === "list" && (
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
            {filteredMemories.length === 0 ? (
              <div className="col-span-1 sm:col-span-2 text-center py-12 sm:py-16">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-4">
                  <Heart size={24} className="text-rose-300" />
                </div>
                <p className="text-gray-400">ยังไม่มีความทรงจำ</p>
                <p className="text-sm text-gray-300 mt-1">ไปที่แผนที่แล้วคลิกจังหวัดเพื่อเริ่มต้น</p>
              </div>
            ) : (
              filteredMemories.map((m) => (
                <MemoryCard key={m.id} memory={m} onEdit={handleEdit} onDelete={handleDelete} />
              ))
            )}
          </div>
        )}

        {/* Timeline View */}
        {view === "timeline" && (
          <div className="space-y-8">
            {timeline.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-4">
                  <Clock size={24} className="text-rose-300" />
                </div>
                <p className="text-gray-400">ยังไม่มีความทรงจำ</p>
              </div>
            ) : (
              timeline.map(([month, items]) => {
                const d = new Date(month + "-01");
                const label = d.toLocaleDateString("th-TH", { year: "numeric", month: "long" });
                return (
                  <div key={month}>
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 bg-gradient-to-br from-rose-400 to-rose-500 rounded-full shadow-sm shadow-rose-200" />
                      {label}
                    </h3>
                    <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 ml-4 sm:ml-5 pl-4 sm:pl-5 border-l-2 border-rose-100">
                      {items.map((m) => (
                        <MemoryCard key={m.id} memory={m} onEdit={handleEdit} onDelete={handleDelete} />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      <MemoryModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditingMemory(null); }}>
        {selectedProvince && modalMode === "form" && (
          <MemoryForm
            provinceId={selectedProvince.id}
            provinceName={selectedProvince.name}
            editMemory={editingMemory}
            onSave={handleSave}
            onCancel={() => {
              // If editing, go back to preview
              const hasMemories = memories.some((m) => m.provinceId === selectedProvince.id);
              if (hasMemories) {
                setModalMode("preview");
                setEditingMemory(null);
              } else {
                setModalOpen(false);
                setEditingMemory(null);
              }
            }}
          />
        )}

        {selectedProvince && modalMode === "preview" && (
          <ProvincePreview
            provinceName={selectedProvince.name}
            memories={memories.filter((m) => m.provinceId === selectedProvince.id)}
            onAdd={() => { setEditingMemory(null); setModalMode("form"); }}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </MemoryModal>
    </main>
  );
}
