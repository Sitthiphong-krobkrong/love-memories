# 💕 ความทรงจำของเรา — Love Memories

ปักหมุดความทรงจำคู่รักบนแผนที่ไทย 77 จังหวัด

## Features

- แผนที่ไทย GeoJSON จริง 77 จังหวัด พร้อม zoom / pan / pinch-to-zoom
- เพิ่มความทรงจำ: หัวข้อ, รายละเอียด, วันที่, รูปภาพ 1-5 รูป
- ดูรูปเต็มจอ (lightbox) พร้อม swipe ซ้ายขวา
- 3 มุมมอง: แผนที่ / รายการ / ไทม์ไลน์
- กรองตามจังหวัด, แก้ไข / ลบได้
- สถิติ: จำนวนความทรงจำ, จังหวัดที่ไป, รูปภาพ
- รูปภาพเก็บใน IndexedDB (ไม่บวม localStorage)
- Metadata เก็บใน localStorage
- ฟรี ไม่ต้องมี backend / database
- Responsive รองรับมือถือ
- Font Kanit

## Tech Stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS v4
- d3-geo (แผนที่)
- Lucide React (icons)
- IndexedDB (เก็บรูป)
- localStorage (เก็บ metadata)

## Getting Started

```bash
cd love-memories
npm install
npm run dev
```

เปิด http://localhost:3000

## Build

```bash
npm run build
npm start
```
