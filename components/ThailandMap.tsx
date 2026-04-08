"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { geoMercator, geoPath, geoCentroid } from "d3-geo";
import { Memory } from "@/lib/types";
import { getThaiName, toProvinceId } from "@/lib/provinces";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import type { FeatureCollection, Feature, Geometry } from "geojson";

interface ThailandMapProps {
  memories: Memory[];
  onProvinceClick: (provinceId: string, provinceName: string) => void;
}

interface ProvinceProperties { name: string; }
interface Transform { x: number; y: number; scale: number; }

export default function ThailandMap({ memories, onProvinceClick }: ThailandMapProps) {
  const [geoData, setGeoData] = useState<FeatureCollection | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number; tx: number; ty: number } | null>(null);

  // Mobile: tap once = show name, tap again = open
  const [tappedProvince, setTappedProvince] = useState<{ id: string; name: string } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastTouchDist = useRef<number | null>(null);

  useEffect(() => {
    fetch("/thailand.json").then((r) => r.json()).then(setGeoData);
  }, []);

  const memoryCounts = useMemo(() =>
    memories.reduce((acc, m) => { acc[m.provinceId] = (acc[m.provinceId] || 0) + 1; return acc; }, {} as Record<string, number>),
  [memories]);

  const width = 400;
  const height = 780;

  const projection = useMemo(() =>
    geoMercator().center([101, 12.0]).scale(1900).translate([width / 2, height / 2]),
  []);

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  // Centroids for labels
  const centroids = useMemo(() => {
    if (!geoData) return {};
    const map: Record<string, [number, number]> = {};
    geoData.features.forEach((f) => {
      const feat = f as Feature<Geometry, ProvinceProperties>;
      const id = toProvinceId(feat.properties.name);
      const c = geoCentroid(feat);
      const projected = projection(c);
      if (projected) map[id] = projected;
    });
    return map;
  }, [geoData, projection]);

  const handleProvinceInteraction = useCallback((feature: Feature<Geometry, ProvinceProperties>) => {
    if (isPanning) return;
    const engName = feature.properties.name;
    const id = toProvinceId(engName);
    const thaiName = getThaiName(engName);
    // Single tap → open directly
    setTappedProvince({ id, name: thaiName });
    onProvinceClick(id, thaiName);
  }, [isPanning, onProvinceClick]);

  // Zoom
  const zoomIn = () => setTransform((t) => ({ ...t, scale: Math.min(t.scale * 1.4, 5) }));
  const zoomOut = () => setTransform((t) => {
    const s = Math.max(t.scale / 1.4, 1);
    return s === 1 ? { x: 0, y: 0, scale: 1 } : { ...t, scale: s };
  });
  const resetZoom = () => setTransform({ x: 0, y: 0, scale: 1 });

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return; // normal scroll passes through
    e.preventDefault();
    const d = e.deltaY > 0 ? 0.85 : 1.18;
    setTransform((t) => {
      const s = Math.max(1, Math.min(t.scale * d, 5));
      return s === 1 ? { x: 0, y: 0, scale: 1 } : { ...t, scale: s };
    });
  }, []);

  // Pan: mouse
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (transform.scale <= 1) return;
    setPanStart({ x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y });
  }, [transform]);
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!panStart) return;
    const dx = e.clientX - panStart.x, dy = e.clientY - panStart.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) setIsPanning(true);
    setTransform((t) => ({ ...t, x: panStart.tx + dx, y: panStart.ty + dy }));
  }, [panStart]);
  const handleMouseUp = useCallback(() => {
    setPanStart(null);
    setTimeout(() => setIsPanning(false), 50);
  }, []);

  // Touch
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastTouchDist.current = Math.sqrt(dx * dx + dy * dy);
    } else if (e.touches.length === 1 && transform.scale > 1) {
      setPanStart({ x: e.touches[0].clientX, y: e.touches[0].clientY, tx: transform.x, ty: transform.y });
    }
  }, [transform]);
  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && lastTouchDist.current !== null) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const delta = dist / lastTouchDist.current;
      lastTouchDist.current = dist;
      setTransform((t) => {
        const s = Math.max(1, Math.min(t.scale * delta, 5));
        return s === 1 ? { x: 0, y: 0, scale: 1 } : { ...t, scale: s };
      });
    } else if (e.touches.length === 1 && panStart) {
      const dx = e.touches[0].clientX - panStart.x, dy = e.touches[0].clientY - panStart.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) setIsPanning(true);
      setTransform((t) => ({ ...t, x: panStart.tx + dx, y: panStart.ty + dy }));
    }
  }, [panStart]);
  const handleTouchEnd = useCallback(() => {
    lastTouchDist.current = null;
    setPanStart(null);
    setTimeout(() => setIsPanning(false), 50);
  }, []);

  if (!geoData) {
    return (
      <div className="flex items-center justify-center h-80">
        <div className="w-8 h-8 border-2 border-rose-300 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const showLabels = transform.scale >= 1.8;

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-xl select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ touchAction: "none" }}
    >
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
        <button onClick={zoomIn} className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-gray-500 hover:text-rose-500 transition btn-press" aria-label="ซูมเข้า"><ZoomIn size={16} /></button>
        <button onClick={zoomOut} className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-gray-500 hover:text-rose-500 transition btn-press" aria-label="ซูมออก"><ZoomOut size={16} /></button>
        {transform.scale > 1 && (
          <button onClick={resetZoom} className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-gray-500 hover:text-rose-500 transition btn-press animate-fade-in" aria-label="รีเซ็ต"><Maximize2 size={14} /></button>
        )}
      </div>

      {/* Zoom indicator */}
      {transform.scale > 1 && (
        <div className="absolute bottom-2 left-2 z-10 px-2 py-0.5 bg-black/40 backdrop-blur-sm rounded-full text-[10px] text-white">
          {Math.round(transform.scale * 100)}%
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full mx-auto"
        role="img"
        aria-label="แผนที่ประเทศไทย"
        style={{ cursor: transform.scale > 1 ? (panStart ? "grabbing" : "grab") : "default" }}
      >
        <defs>
          <filter id="shadow" x="-2%" y="-2%" width="104%" height="104%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#f43f5e" floodOpacity="0.15" />
          </filter>
          <radialGradient id="pin-gradient">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#e11d48" />
          </radialGradient>
        </defs>

        <g transform={`translate(${transform.x / (containerRef.current?.clientWidth || 1) * width + width / 2}, ${transform.y / (containerRef.current?.clientHeight || 1) * height + height / 2}) scale(${transform.scale}) translate(${-width / 2}, ${-height / 2})`}>
          {/* Province shapes */}
          {geoData.features.map((feature, i) => {
            const f = feature as Feature<Geometry, ProvinceProperties>;
            const id = toProvinceId(f.properties.name);
            const hasMemory = (memoryCounts[id] || 0) > 0;
            const isHovered = hoveredProvince === id;
            const isTapped = tappedProvince?.id === id;

            return (
              <path
                key={i}
                d={pathGenerator(f) || ""}
                className="cursor-pointer transition-colors duration-200"
                fill={hasMemory ? (isHovered || isTapped ? "#e11d48" : "#fb7185") : (isHovered || isTapped ? "#fecdd3" : "#fce7f3")}
                stroke={hasMemory ? "#fff" : (isTapped ? "#f43f5e" : "#f9a8d4")}
                strokeWidth={(isHovered || isTapped ? 1.5 : 0.5) / transform.scale}
                onClick={() => handleProvinceInteraction(f)}
                onMouseEnter={(e) => {
                  setHoveredProvince(id);
                  const svg = e.currentTarget.closest("svg");
                  if (svg) {
                    const pt = svg.createSVGPoint();
                    pt.x = e.clientX; pt.y = e.clientY;
                    const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
                    setTooltipPos({ x: svgP.x, y: svgP.y - 12 });
                  }
                }}
                onMouseLeave={() => setHoveredProvince(null)}
              />
            );
          })}

          {/* Province name labels (when zoomed in) */}
          {showLabels && geoData.features.map((feature, i) => {
            const f = feature as Feature<Geometry, ProvinceProperties>;
            const id = toProvinceId(f.properties.name);
            const pos = centroids[id];
            if (!pos) return null;
            const labelScale = 1 / transform.scale;
            return (
              <text
                key={`label-${i}`}
                x={pos[0]}
                y={pos[1]}
                textAnchor="middle"
                className="pointer-events-none select-none fill-gray-600 font-medium"
                style={{ fontSize: `${8 * labelScale}px` }}
              >
                {getThaiName(f.properties.name)}
              </text>
            );
          })}

          {/* Heart pins */}
          {geoData.features.map((feature, i) => {
            const f = feature as Feature<Geometry, ProvinceProperties>;
            const id = toProvinceId(f.properties.name);
            const count = memoryCounts[id] || 0;
            if (count === 0) return null;
            const pos = centroids[id];
            if (!pos) return null;
            const [cx, cy] = pos;
            const pinScale = 1 / transform.scale;

            return (
              <g key={`pin-${i}`} className="pointer-events-none animate-float" style={{ animationDelay: `${i * 0.1}s` }}>
                <g transform={`translate(${cx}, ${cy})`}>
                  <g transform={`scale(${pinScale})`}>
                    <ellipse cx={0} cy={8} rx={4} ry={1.5} fill="rgba(0,0,0,0.1)" />
                    <g transform="translate(0, -4)">
                      <path d="M0,-10 C-5.5,-10 -10,-5.5 -10,0 C-10,5 0,14 0,14 C0,14 10,5 10,0 C10,-5.5 5.5,-10 0,-10Z" fill="url(#pin-gradient)" stroke="#fff" strokeWidth="1.5" filter="url(#shadow)" />
                      <path d="M0,-5 C-1.5,-7.5 -5,-7.5 -5,-4 C-5,-1 0,3 0,3 C0,3 5,-1 5,-4 C5,-7.5 1.5,-7.5 0,-5Z" fill="#fff" />
                    </g>
                    {count > 1 && (
                      <g transform="translate(7, -14)">
                        <circle r="6" fill="#e11d48" stroke="#fff" strokeWidth="1" />
                        <text textAnchor="middle" dy="0.35em" className="text-[7px] fill-white font-bold select-none">{count}</text>
                      </g>
                    )}
                  </g>
                </g>
              </g>
            );
          })}
        </g>

        {/* Tooltip (desktop hover) */}
        {hoveredProvince && (
          <g transform={`translate(${tooltipPos.x}, ${tooltipPos.y})`} className="pointer-events-none">
            <rect x="-55" y="-24" width="110" height="22" rx="6" fill="rgba(0,0,0,0.75)" />
            <text textAnchor="middle" y="-10" className="text-[9px] fill-white font-medium select-none">
              {getThaiName(geoData.features.find((f) => toProvinceId((f as Feature<Geometry, ProvinceProperties>).properties.name) === hoveredProvince)?.properties?.name || "")}
              {memoryCounts[hoveredProvince] ? ` (${memoryCounts[hoveredProvince]})` : ""}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
