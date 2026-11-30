<!-- Created: 2026-11-29 | Updated: 2026-11-29 -->

# Implementation Plan v1 — Web App จัดเส้นทางส่งของ

อ้างอิง: [requirement-v1.md](../requirement/requirement-v1.md) · สถานะ: **Draft** (รอ review)

## สมมติฐานที่แผนนี้ใช้ (ต้องยืนยัน)

| # | สมมติฐาน | ถ้าไม่ใช่ |
|---|---|---|
| A1 | **Q4 = (ก) ไม่ cache ระยะทาง** — ยิง Route Matrix ทุกครั้งที่จัดเส้นทาง · ตัด `location_distances` / `route_cache` ออกจาก v1 · `trips` เก็บลำดับ + ระยะรวม ไม่เก็บ polyline | ถ้าเลือก (ข) → เพิ่ม task "distance cache 1 วัน" ใน Phase 4 (~1 วัน) |
| A2 | Frontend = **React + Vite + TS** ตาม requirement (CLAUDE.md / team-memory ยังเขียนว่า Angular → แก้ใน Phase 0) | ถ้าจะใช้ Angular → Phase 7 เปลี่ยน library แผนที่ |
| A3 | **โค้ดอยู่ใน repo นี้** (`apps/api`, `apps/web`) แทน 2 repo แยก · branch `main` + `dev` · ทำงานบน `feature/*` แตกจาก `dev` | แยก repo ทีหลังได้ (ย้ายโฟลเดอร์) |
| A5 | **v1 ยังไม่ใช้ database** — เก็บข้อมูลเป็นไฟล์ JSON ในโปรเจค (ตัดสิน 2026-11-29) · เข้าถึงผ่าน repository interface เพื่อเปลี่ยนเป็น PostgreSQL ทีหลังโดยไม่แก้ service | — |
| A4 | Deploy: v1 รันในเครือข่ายภายใน (ไม่มี login) · เป้าหมาย hosting ยังไม่กำหนด | กำหนดก่อน Phase 8 |

## Stack ที่เลือก

| ส่วน | ใช้ | เหตุผล |
|---|---|---|
| Backend | Node.js 22+ (เครื่องนี้ 26 LTS) + Express 5 + TypeScript | ตาม requirement |
| Storage | **ไฟล์ JSON** ใน `apps/api/data/` ผ่าน `JsonFileStore` (ดูหัวข้อ "การเก็บข้อมูลแบบไฟล์") · ไม่ต้องมี Docker | ตาม A5 |
| Validation | zod | ใช้ทั้ง validate request และ validate ไฟล์ตอนอ่าน |
| Backend test | **vitest + supertest + ไฟล์จริงใน temp dir** ต่อ test · Google ใช้ **fake HTTP (msw)** | ตามกฎ "test behavior จริง request→handler→service→storage" |
| Frontend | React 18 + Vite + TS · `@vis.gl/react-google-maps` · react-router · TanStack Query · i18n TH/EN | ตาม requirement + กฎ label สองภาษา |
| Frontend test | vitest + React Testing Library (หลัง implement) · Playwright smoke 1 flow | ตามกฎ Frontend test หลัง implement |

## หลักออกแบบที่ทุก phase ต้องยึด

- **API key ฝั่ง server เท่านั้น** — browser key แยก จำกัด HTTP referrer + เปิดแค่ Maps JavaScript API
- Google ทุกตัวเรียกผ่าน `GoogleGateway` ตัวเดียวใน backend → **บังคับ field mask คงที่** (ห้าม `*`, ห้าม `displayName`) · `routingPreference: TRAFFIC_UNAWARE` · ไม่มี `optimizeWaypointOrder` → อยู่ SKU Essentials เสมอ
- `GoogleGateway` **log ทุก call** ลง `google_api_calls` (SKU, billable_units, request/response body ไม่รวม key)
- Places Autocomplete / Details / Geocoding เรียก **ผ่าน backend proxy** (ให้ log ได้) · frontend ใช้ Maps JS แค่วาดแผนที่
- จัดลำดับ (nearest neighbor) เป็น **pure function** แยกจาก I/O — test ง่าย

## การเก็บข้อมูลแบบไฟล์ (A5)

```
apps/api/data/
├── seed/                      ← commit: ข้อมูลตั้งต้น (3 คลัง, รถตัวอย่าง)
│   ├── locations.json
│   └── vehicles.json
├── locations.json             ← runtime (gitignore) · copy จาก seed ตอนรันครั้งแรก
├── vehicles.json
├── trips.json                 ← เที่ยว + stops ฝังอยู่ในเที่ยว
├── pricing.json               ← commit: SKU → ราคา/1000, free cap
└── google-api-calls/
    └── 2026-11.jsonl          ← gitignore · 1 บรรทัด = 1 call · แยกไฟล์ต่อเดือน
```

- โครงข้อมูลแต่ละ record = คอลัมน์เดียวกับตารางใน requirement ข้อ 6 (id เป็นตัวเลขเพิ่มทีละ 1) → ย้ายเข้า PostgreSQL ทีหลังได้ตรงๆ
- **เขียนแบบปลอดภัย:** เขียนไฟล์ชั่วคราวแล้ว rename ทับ (ไฟล์ไม่พังถ้าโปรแกรมตายกลางทาง) · มี lock ในโปรเซสกันเขียนซ้อน · รัน backend **โปรเซสเดียว** เท่านั้น
- log Google เป็น append-only (`.jsonl`) ไม่ต้องอ่านทั้งไฟล์ตอนเขียน
- `.gitignore` ข้อมูล runtime + log — log มี response จาก Google (Q1) และไม่ควรขึ้น git
- ข้อจำกัดที่ยอมรับ: ไม่มี transaction ข้ามไฟล์ · ช้าเมื่อข้อมูลเยอะ (หลักหมื่นเที่ยว) → ถึงตอนนั้นค่อยเปลี่ยนเป็น DB

---

## Phases

### Phase 0 — เตรียมงาน (0.5–1 วัน)
- ยืนยัน A1–A4
- Google Cloud: สร้าง project · เปิด Maps JavaScript, Places API (New), Geocoding, Routes API · สร้าง server key + browser key (จำกัดตามด้านบน) · ตั้ง **budget alert** + **quota ต่อวัน** ของ Route Matrix
- ติดตั้ง Node.js 22 LTS · สร้าง branch `dev` · โครง `apps/api`, `apps/web` (npm workspaces)
- แก้ docs: CLAUDE.md / team-memory / ARCHITECTURE ให้ตรงโปรเจคนี้ (React, โค้ดอยู่ใน repo นี้, เก็บไฟล์แทน DB, domain จัดเส้นทาง แทน domain ต้นแบบ)

**AC:** key ทั้ง 2 ใช้ได้ + จำกัดสิทธิ์แล้ว · budget alert ตั้งแล้ว · `npm install` ที่ root ผ่าน · docs ไม่มี Angular/domain เก่าค้าง

### Phase 1 — Backend foundation (1 วัน)
- Express + TS · โครง `routes → handlers → services → repositories`
- `JsonFileStore` (อ่าน/เขียน atomic + lock + zod validate) · repository: `locations`, `vehicles`, `trips` (stops ฝังใน trip), `googleApiCalls` (jsonl รายเดือน) · ตัด cache ตาม A1 · copy seed 3 คลังตอนไฟล์ยังไม่มี
- error format กลาง · `/health` · config จาก env (zod ตรวจตอน start) · `DATA_DIR` ตั้งได้
- test harness: แต่ละ test ใช้ `DATA_DIR` เป็น temp dir ใหม่

**AC:** `npm test` ผ่านบนไฟล์จริง · ลบโฟลเดอร์ `data/` runtime แล้ว start ใหม่ → ได้ 3 คลังจาก seed · เขียนพร้อมกัน 20 request แล้วไฟล์ไม่พังและไม่หาย record

### Phase 2 — Master data API (1 วัน) · TDD
- `GET/POST/PATCH /locations` (type WAREHOUSE|CUSTOMER, is_active) · `GET/POST/PATCH /vehicles` (home warehouse ต้องเป็น WAREHOUSE)
- พิกัด lat/lng เปลี่ยน → `updated_at` · บันทึก `place_id` ถ้ามาจาก Google

**AC:** test ครอบ validation (lat/lng ช่วงถูก, home warehouse ผิด type → 400) · ปิด is_active แล้วไม่ขึ้นใน dropdown

### Phase 3 — GoogleGateway + log (1.5 วัน) · TDD
- `computeRouteMatrix(points)` · `computeRoutes(origin, stops, dest)` · `autocomplete(input, sessionToken)` · `placeDetails(placeId, sessionToken)` · `reverseGeocode(lat, lng)`
- field mask คงที่ต่อ method · คำนวณ `sku` + `billable_units` (matrix = origins × destinations)
- เขียน `google_api_calls` ทุก call ทั้งสำเร็จและ error · timeout + retry 1 ครั้งเฉพาะ 5xx
- Proxy endpoints: `POST /places/autocomplete`, `GET /places/:placeId`, `GET /geocode/reverse`

**AC:** test (msw) ยืนยัน body/headers ที่ส่ง **ตรงตามหน้าอธิบาย** (TRAFFIC_UNAWARE, field mask ไม่มี displayName) · log 1 แถวต่อ call พร้อม units ถูก · ไม่มี API key ใน log

### Phase 4 — จัดเส้นทาง (1.5 วัน) · TDD
- `nearestNeighbor(matrix, startIndex)` pure: เลือกจุดยังไม่ไปที่ระยะ (meters) น้อยสุดจากจุดปัจจุบัน → กลับคลัง · ระยะเท่ากัน → จุดที่ถูกเพิ่มเข้ารายการก่อน (requirement ข้อ 4) · คู่ที่ `ROUTE_NOT_FOUND` → ข้าม ถ้าไปไม่ได้เลย → error
- `POST /trips/plan { vehicleId, warehouseId?, locationIds[1..5] }` — R1 (1–5), R2 (ไม่ซ้ำ), R3 (warehouseId default = home warehouse) → matrix → NN → computeRoutes → บันทึก `trips` + `trip_stops` (+ `trip_id` ใน log) → ตอบ ลำดับ, ระยะต่อช่วง, ระยะรวม, เวลาประมาณ, polyline
- `POST /trips/:id/route` — วาดเส้นทางใหม่สำหรับเที่ยวเก่า (ไม่บันทึก polyline)

**AC:** unit test NN ด้วย matrix ตัวอย่างใน requirement ข้อ 4 ได้ คลัง→B→C→D→A→คลัง · test ระยะไม่สมมาตร (A→B ≠ B→A) · integration test plan end-to-end (Google fake) บันทึก DB ครบ · 6 จุด/ซ้ำ → 400 ไม่ยิง Google

### Phase 5 — ประวัติเที่ยว API (0.5 วัน) · TDD
- `GET /trips?from&to&vehicleId` (paging) · `GET /trips/:id` (stops + พิกัด)

**AC:** filter ทำงาน · เที่ยวเก่าดูได้โดยไม่ยิง Google

### Phase 6 — รายงาน Google API (1 วัน) · TDD
- `pricing.json`: SKU → price per 1000, free cap (แก้ได้ไม่ต้องแก้ code)
- `GET /reports/google-usage?month=YYYY-MM` → ต่อ SKU: units, free, billable, USD
- `GET /google-calls?from&to&tripId&api` (list) · `GET /google-calls/:id` (request/response body)
- job รายวัน: เขียนไฟล์ log เดือนที่เก่ากว่า N วันใหม่โดยตัด `response_body` ออก (config, default 30) — ตัวเลขนับหน่วยเก็บไว้ (Q1)

**AC:** ยอดรายเดือนจาก log ตัวอย่างคำนวณตรงกับตัวคำนวณในหน้าอธิบาย · job ล้างเฉพาะ body ไม่ลบบรรทัด

### Phase 7 — Frontend (4–5 วัน) · test หลัง implement
1. โครง: Vite + router + TanStack Query + i18n (TH/EN ทุก label) + layout
2. หน้าจัดการข้อมูล: รถ (คลังประจำ) · สถานที่ (รวม 3 คลัง)
3. หน้า 1 เลือกรถ + dropdown คลัง (default คลังประจำ)
4. หน้า 2 เลือกจุด: dropdown จาก `locations` + ค้นหา (proxy autocomplete, debounce 300ms, sessionToken ใหม่ต่อการค้นหา) + คลิกแผนที่ (reverse geocode) + "บันทึกสถานที่นี้" · ตัวนับ x/5 · กันซ้ำ
5. หน้า 3 ผลลัพธ์: แผนที่ + polyline + หมุดมีเลขลำดับ + ตารางระยะต่อช่วง · ปุ่มเปิด Google Maps นำทาง
6. หน้า 4 ประวัติ: filter วันที่/รถ · รายละเอียด = หมุด + ลำดับ + ปุ่ม "วาดเส้นทางใหม่"
7. หน้า 5 รายงาน: สรุปรายเดือนต่อ SKU + list call + ดู request/response (JSON viewer)

**AC:** RTL test ทุกหน้า (state ว่าง/โหลด/error) · Playwright: เลือกรถ → 3 จุด → จัดเส้นทาง → เห็นลำดับ + บันทึกในประวัติ (backend ต่อ Google fake)

### Phase 8 — Hardening + deploy ภายใน (1 วัน)
- rate limit endpoint ที่ยิง Google · CORS เฉพาะ origin frontend · log ฝั่ง server
- README วิธีรัน · `.env.example` · ทดสอบกับ Google จริง 1 รอบ แล้วเทียบยอดใน Billing Reports กับหน้า 5

**AC:** ยอด units ในหน้า 5 ตรงกับ Google Cloud Billing (ภายในวันเดียวกัน)

---

## ลำดับ / dependency

```
P0 → P1 → P2 → P3 → P4 → P5 → P6
                └──────────→ P7 (เริ่มหน้าจัดการข้อมูลได้หลัง P2, หน้าแผนที่หลัง P3–P4)
P7 + P6 → P8
```

รวมประมาณ **12–14 วันทำงาน** (คนเดียว)

## Backlog tasks ที่จะสร้าง (หลังอนุมัติแผน)

| Task | Phase | Labels |
|---|---|---|
| LGM-1 เตรียม Google Cloud + Node + โครง apps + แก้ docs | P0 | setup |
| LGM-2 Backend foundation + JsonFileStore | P1 | backend |
| LGM-3 Master data API (locations, vehicles) | P2 | backend, feature |
| LGM-4 GoogleGateway + proxy + log | P3 | backend, google |
| LGM-5 Route planning (NN + /trips/plan) | P4 | backend, feature |
| LGM-6 Trip history API | P5 | backend, feature |
| LGM-7 Google usage report API + retention job | P6 | backend, google |
| LGM-8 Frontend shell + data management | P7.1–2 | frontend |
| LGM-9 Frontend plan flow (หน้า 1–3) | P7.3–5 | frontend, feature |
| LGM-10 Frontend history + report (หน้า 4–5) | P7.6–7 | frontend, feature |
| LGM-11 Hardening + internal deploy | P8 | ops |
