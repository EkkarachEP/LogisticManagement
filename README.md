# LogisticManagement

โปรเจค demo ของ Quick Transformation · v1 = **Web App จัดเส้นทางส่งของ**
เลือกรถ → เลือกคลัง → เลือก 1–5 จุดส่ง → ระบบจัดลำดับ "ใกล้จุดก่อนหน้าที่สุด" ตามระยะถนนจริง → กลับคลัง
พร้อมประวัติเที่ยว และหน้ารายงานการเรียก Google API + ค่าใช้จ่าย

| ส่วน | Path |
|---|---|
| Backend (Node + Express + TS, เก็บข้อมูลเป็นไฟล์ JSON) | `apps/api` |
| Frontend (React + Vite + TS, Google Maps) | `apps/web` |
| Requirement / แผน / test cases | `docs/` |

## รันบนเครื่อง

ต้องมี Node.js 22 ขึ้นไป

```bash
npm install
```

ตั้งค่า key (ไฟล์เหล่านี้ไม่ถูก commit):

```
# apps/api/.env
GOOGLE_SERVER_KEY=...        # Routes API, Places API (New), Geocoding API
PORT=3000
CORS_ORIGIN=http://localhost:5173

# apps/web/.env.local
VITE_GOOGLE_MAPS_BROWSER_KEY=...   # Maps JavaScript API เท่านั้น (จำกัด referrer)
VITE_API_BASE_URL=http://localhost:3000
VITE_GOOGLE_MAP_ID=...             # ไม่ใส่ = DEMO_MAP_ID
```

```bash
npm run dev:api    # http://localhost:3000
npm run dev:web    # http://localhost:5173
npm test           # test ทั้ง api + web
```

ข้อมูลเริ่มต้น (3 คลัง, ลูกค้าตัวอย่าง 6 จุด, รถ 3 คัน) ถูก copy จาก `apps/api/data/seed/` ตอนรันครั้งแรก
ลบไฟล์ `apps/api/data/*.json` (ยกเว้น `pricing.json`) เพื่อเริ่มใหม่ · API ต้องรันโปรเซสเดียว

## เอกสาร

- `CLAUDE.md` — วิธีทำงานกับ repo นี้
- `docs/requirement/requirement-v1.md` — requirement หลัก
- `docs/plans/implementation-plan-v1.md` — แผน implement
- `docs/test-cases/test-cases-v1.md` — test cases
- `.claude/ARCHITECTURE.md` — โครงสร้างระบบ

> `_archive-thaibaan/` คือเอกสาร/config ของโปรเจคอื่น — gitignored ไม่ใช้อ้างอิง
