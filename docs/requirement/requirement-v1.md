<!-- Created: 2026-11-29 | Updated: 2026-11-29 -->

# Requirement v1 — Web App จัดเส้นทางส่งของ

> สถานะ: **Draft** — สรุปจากการคุยกับผู้ใช้ 2026-11-29
> อ้างอิงเทคนิค Google Maps Platform: [`app-description.md`](app-description.md) (ใช้เป็นข้อมูลอ้างอิงเท่านั้น — ถ้าขัดกัน **ยึดไฟล์นี้**)

---

## 1. ขอบเขต

Web app ให้ผู้ใช้ทำ 4 ขั้นตอน:

1. **เลือกรถ** 1 คัน + **คลังต้นทาง** (มี 3 คลัง)
2. **เลือกจุดส่ง** 1–5 จุด
3. **แอปจัดลำดับ** ว่าต้องไปที่ไหนก่อนหลัง
4. **แสดงเส้นทางบนแผนที่** — คลัง → จุดส่งตามลำดับ → กลับคลัง
5. **บันทึกเที่ยว** ไว้ดูประวัติย้อนหลัง

ยังไม่อยู่ในขอบเขต v1: **login / สิทธิ์ผู้ใช้** · หลายคันพร้อมกัน · ความจุรถ · ช่วงเวลาส่ง · สถานะการส่ง/หลักฐานการส่ง · ติดตามตำแหน่งรถสด

### Tech stack

| ส่วน | เลือก | เหตุผล |
|---|---|---|
| Frontend | **React + Vite + TypeScript** | ไลบรารีแผนที่ `@vis.gl/react-google-maps` (Google ดูแล) รองรับแผนที่ · หมุด · Places Autocomplete |
| Backend | **Node.js + Express + TypeScript** | ภาษาเดียวกับ frontend · เก็บ server API key ไว้ฝั่ง server |
| Database | **PostgreSQL** | ตามเอกสารอ้างอิง |
| Google | Maps JavaScript API · Places API (New) · Geocoding API · Routes API | ดูข้อ 5 |

---

## 2. กฎทางธุรกิจ

| # | กฎ |
|---|---|
| R1 | รถ 1 คัน เลือกจุดส่งได้ **ต่ำสุด 1 สูงสุด 5 จุด** — ครบ 5 แล้วเลือกเพิ่มไม่ได้ |
| R2 | ห้ามเลือกจุดเดียวกันซ้ำในเที่ยวเดียว |
| R3 | ทุกเที่ยว **เริ่มที่คลัง และจบที่คลังเดียวกัน** — มี 3 คลัง · รถแต่ละคันมี **คลังประจำ** เป็นค่าเริ่มต้น และผู้ใช้เปลี่ยนเป็นคลังอื่นได้ตอนวางเที่ยว |
| R4 | ลำดับจัดแบบ **ใกล้จุดก่อนหน้าที่สุด** (nearest neighbor) — ดูวิธีในข้อ 4 |
| R5 | "ใกล้" วัดจาก **ระยะทางขับจริงตามถนน (เมตร)** — **ไม่ดูสภาพจราจร** (รถใหญ่วิ่งเส้นเดิมทุกวัน) |
| R6 | ระยะทางระหว่างคู่จุด **ดูจากตารางก่อน** — เรียก Google เฉพาะคู่ที่ยังไม่มี/หมดอายุ |
| R7 | เวลาขับแสดงเป็น **ค่าประมาณ** เท่านั้น ไม่ใช้ตัดสินลำดับ |
| R8 | ข้อมูลใน cache (`location_distances`, `route_cache`) **มีอายุ 1 วัน** (`expires_at = fetched_at + 1 วัน`) |
| R9 | ทุกเที่ยวที่จัดแล้ว **บันทึกเก็บไว้** (`trips`, `trip_stops`) เพื่อดูประวัติย้อนหลัง |

---

## 3. การเลือกจุดส่ง

ผู้ใช้เพิ่มจุดส่งได้ 2 ทาง:

| ทาง | วิธี | ผลลัพธ์ |
|---|---|---|
| **A. Dropdown จากที่บันทึกไว้** | เลือกจากรายการสถานที่ในตาราง `locations` (ค้นด้วยชื่อ/ที่อยู่ได้) | ใช้พิกัดที่เก็บไว้ — **ไม่เรียก Google** |
| **B. เลือกจาก Google Maps** | ค้นด้วยช่อง Autocomplete (Places API) **หรือ** คลิกตำแหน่งบนแผนที่ | ได้ชื่อ/ที่อยู่/พิกัด — มีตัวเลือก **"บันทึกสถานที่นี้"** เพื่อให้ครั้งหน้าเลือกจาก dropdown ได้ |

- คลิกบนแผนที่ → ใช้ Geocoding (reverse) แปลงพิกัดเป็นที่อยู่ให้ผู้ใช้ยืนยัน
- **v1 (ตามที่ implement 2026-11-29):** สถานที่จากทาง B **ถูกบันทึกลง `locations` เสมอ** (เที่ยวต้องอ้าง location id) — ไม่มีตัวเลือก "ไม่บันทึก" · ผู้ใช้ตั้งชื่อเองก่อนเพิ่ม (ไม่ดึง `displayName` จาก Google)
- รายการที่เลือกแล้วแสดงเป็นลิสต์ ลบออกได้ · แสดงตัวนับ `x / 5`

---

## 4. วิธีจัดลำดับ (nearest neighbor)

```
ตำแหน่งปัจจุบัน = คลัง
ยังไม่ได้ไป    = จุดส่งที่เลือกทั้งหมด

ทำซ้ำจน "ยังไม่ได้ไป" ว่าง:
  1. หาจุดใน "ยังไม่ได้ไป" ที่ระยะทางจาก "ตำแหน่งปัจจุบัน" น้อยที่สุด
  2. ให้เป็นลำดับถัดไป แล้วตัดออกจาก "ยังไม่ได้ไป"
  3. ตำแหน่งปัจจุบัน = จุดนั้น

สุดท้าย: ต่อขากลับ จุดสุดท้าย → คลัง
```

- ระยะทางใช้แบบ **มีทิศทาง** (A→B อาจไม่เท่า B→A เพราะวันเวย์)
- ถ้าระยะเท่ากัน → เลือกจุดที่ถูกเพิ่มเข้ารายการก่อน
- ขากลับคลังไม่ได้ใช้ตัดสินลำดับ (ตามกฎ R4) — แค่นำมารวมในระยะทางทั้งหมด

ตัวอย่าง (กม.): คลัง→ A=5 · B=2 · C=8 · D=6 → ไป **B** · จาก B: A=4 · C=3 · D=7 → ไป **C** · จาก C: A=6 · D=2 → ไป **D** · เหลือ **A** · แล้วกลับคลัง
ผล: **คลัง → B → C → D → A → คลัง**

---

## 5. การใช้ Google API

| งาน | API | ตั้งค่า |
|---|---|---|
| แสดงแผนที่บนเว็บ | **Maps JavaScript API** | — |
| ค้นสถานที่ (ทาง B) | **Places API (New)** — Autocomplete + Place Details | field mask: `id,formattedAddress,location` เท่านั้น — **ห้าม `displayName`** (ดัน SKU เป็น Pro $17/1000) · ชื่อเอาจาก `mainText` ของ Autocomplete หรือให้ผู้ใช้พิมพ์ |
| คลิกแผนที่ → ที่อยู่ | **Geocoding API** (reverse) | — |
| ระยะทางระหว่างคู่จุด | **Routes API — Compute Route Matrix** | `travelMode: DRIVE` · `routingPreference: TRAFFIC_UNAWARE` · ส่งเฉพาะคู่ที่ขาด |
| วาดเส้นทาง | **Routes API — Compute Routes** | ส่ง intermediates **ตามลำดับที่แอปจัดแล้ว** · `optimizeWaypointOrder: false` · `TRAFFIC_UNAWARE` · origin = destination = คลัง |
| นำทาง (ถ้าต้องการ) | Google Maps URLs | ไม่ต้องใช้ key — ≤5 จุดอาจใส่ในลิงก์เดียวได้ ต้องทดสอบบนมือถือจริง |

จำนวนเรียกต่อเที่ยว (กรณีแย่สุด = ยังไม่มีข้อมูลเลย): Route Matrix ≤ 30 element (คลัง+5 จุด × 5 + ขากลับ) · Compute Routes 1 ครั้ง
กรณีลูกค้าชุดเดิมที่มีในตารางแล้ว: **0 ครั้ง**

---

## 6. ตารางข้อมูล

> **v1 ยังไม่ใช้ database (ตัดสิน 2026-11-29)** — เก็บเป็นไฟล์ JSON ในโปรเจค โครง record ตามตารางด้านล่าง · SQL ด้านล่างใช้เป็นแบบสำหรับย้ายเข้า PostgreSQL ทีหลัง · รายละเอียดไฟล์ → `docs/plans/implementation-plan-v1.md`

```sql
CREATE TABLE vehicles (
    id            SERIAL PRIMARY KEY,
    vehicle_code  VARCHAR(50) UNIQUE NOT NULL,
    vehicle_name  VARCHAR(100) NOT NULL,
    plate_number  VARCHAR(50),
    driver_name   VARCHAR(100),
    home_warehouse_location_id INTEGER REFERENCES locations(id),  -- คลังประจำ (ค่าเริ่มต้นตอนวางเที่ยว)
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- หมายเหตุ: สร้างตาราง locations ก่อน vehicles (มี FK ไปหา locations)

-- คลัง (3 แห่ง) + จุดส่ง ใช้ตารางเดียว เพื่อจับคู่ระยะทางได้
CREATE TABLE locations (
    id            SERIAL PRIMARY KEY,
    location_type VARCHAR(20) NOT NULL,          -- 'WAREHOUSE' | 'CUSTOMER'
    name          VARCHAR(150) NOT NULL,
    address       TEXT,
    place_id      VARCHAR(255),                  -- มีเมื่อมาจาก Google
    latitude      DOUBLE PRECISION NOT NULL,
    longitude     DOUBLE PRECISION NOT NULL,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- cache ระยะทางคู่จุด (ผล Route Matrix) — มีทิศทาง
CREATE TABLE location_distances (
    origin_location_id      INTEGER NOT NULL REFERENCES locations(id),
    destination_location_id INTEGER NOT NULL REFERENCES locations(id),
    travel_mode             VARCHAR(20) NOT NULL DEFAULT 'DRIVE',
    distance_meters         INTEGER NOT NULL,
    duration_seconds        INTEGER NOT NULL,
    fetched_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at              TIMESTAMP NOT NULL,
    PRIMARY KEY (origin_location_id, destination_location_id, travel_mode)
);

-- cache เส้นทางที่วาดแล้ว (ผล Compute Routes)
CREATE TABLE route_cache (
    id                 SERIAL PRIMARY KEY,
    stop_sequence_key  VARCHAR(255) NOT NULL UNIQUE, -- location id ตามลำดับ เช่น '1>7>3>9>1'
    encoded_polyline   TEXT NOT NULL,
    distance_meters    INTEGER NOT NULL,
    duration_seconds   INTEGER NOT NULL,
    fetched_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at         TIMESTAMP NOT NULL
);

-- เที่ยวที่วางแผนแล้ว
CREATE TABLE trips (
    id                     SERIAL PRIMARY KEY,
    vehicle_id             INTEGER NOT NULL REFERENCES vehicles(id),
    warehouse_location_id  INTEGER NOT NULL REFERENCES locations(id),
    trip_date              DATE NOT NULL,
    total_distance_meters  INTEGER,
    total_duration_seconds INTEGER,
    route_cache_id         INTEGER REFERENCES route_cache(id),
    created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE trip_stops (
    trip_id          INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    sequence_number  SMALLINT NOT NULL CHECK (sequence_number BETWEEN 1 AND 5),
    location_id      INTEGER NOT NULL REFERENCES locations(id),
    leg_distance_meters INTEGER,                 -- ระยะจากจุดก่อนหน้า
    PRIMARY KEY (trip_id, sequence_number),
    UNIQUE (trip_id, location_id)                -- R2 ห้ามซ้ำ
);

-- log ทุกครั้งที่ backend เรียก Google (ใช้กับหน้า 5 รายงาน Google API)
CREATE TABLE google_api_calls (
    id              BIGSERIAL PRIMARY KEY,
    called_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    trip_id         INTEGER REFERENCES trips(id),  -- NULL = ไม่ผูกกับเที่ยว (เช่น ค้นหาสถานที่)
    api             VARCHAR(40) NOT NULL,          -- 'ROUTE_MATRIX' | 'COMPUTE_ROUTES' | 'PLACES_AUTOCOMPLETE' | 'PLACE_DETAILS' | 'GEOCODING'
    sku             VARCHAR(40) NOT NULL,          -- เช่น 'Routes: Compute Route Matrix Essentials'
    billable_units  INTEGER NOT NULL,              -- Route Matrix = จำนวน element (origins × destinations) · อื่นๆ = 1
    field_mask      TEXT,
    request_body    JSONB,                         -- ไม่เก็บ API key
    response_body   JSONB,
    http_status     SMALLINT,
    latency_ms      INTEGER
);
```

> Places Autocomplete/Details ต้องเรียกผ่าน backend (proxy) ถึงจะ log ได้ — ถ้าเรียกจาก browser ตรงๆ ด้วย Maps JS SDK จะไม่เห็นใน log
> `response_body` เป็นเนื้อหาจาก Google — ใช้ debug ระยะสั้นเท่านั้น ควรลบหลังครบกำหนด (ดู Q1) · ตัวเลขนับหน่วย (`billable_units`) เก็บได้

กฎ cache:
- เมื่อ **พิกัดของ location เปลี่ยน** → ลบแถวใน `location_distances` ที่มี location นั้น (ทั้งต้นทางและปลายทาง) และ `route_cache` ที่มี id นั้นใน key
- `expires_at` = `fetched_at` + **1 วัน** (R8) — ยังต้องตรวจว่าไม่ขัดเงื่อนไข Google (ข้อ 9 Q1)

---

## 7. Flow การจัดเส้นทาง (backend)

```
POST /trips/plan  { vehicleId, warehouseId, locationIds[1..5] }

1. ตรวจ R1, R2 · โหลดพิกัดคลัง + จุดส่ง
2. สร้างรายการคู่ที่ต้องใช้: คลัง→ทุกจุด · ทุกจุด→ทุกจุด(ยกเว้นตัวเอง) · ทุกจุด→คลัง
3. ดึงจาก location_distances (ยังไม่หมดอายุ)
4. คู่ที่ขาด → Compute Route Matrix (TRAFFIC_UNAWARE) → บันทึก
5. จัดลำดับตามข้อ 4
6. สร้าง stop_sequence_key → มีใน route_cache (ยังไม่หมดอายุ)? ใช้เลย : Compute Routes → บันทึก
7. บันทึก trips + trip_stops → ตอบกลับ: ลำดับ, ระยะแต่ละช่วง, ระยะรวม, เวลาประมาณ, polyline
```

---

## 8. หน้าจอ (web)

| หน้า | องค์ประกอบ |
|---|---|
| **1. เลือกรถ** | ลิสต์/การ์ดรถ (ชื่อ · ทะเบียน · คนขับ) · เลือกได้ 1 คัน · dropdown **คลังต้นทาง** (ค่าเริ่มต้น = คลังประจำของรถ) |
| **2. เลือกจุดส่ง** | dropdown สถานที่ที่บันทึกไว้ · ช่องค้น Google + แผนที่ให้คลิก · ลิสต์จุดที่เลือก (ลบได้) · ตัวนับ `x/5` · ปุ่ม **จัดเส้นทาง** |
| **3. ผลเส้นทาง** | แผนที่: คลัง + หมุดเลขลำดับ 1–5 + เส้นทาง · ตารางลำดับ (ชื่อ · ระยะจากจุดก่อนหน้า) · ระยะรวม · เวลาประมาณ · ปุ่มเปิด Google Maps (ถ้าต้องการ) |
| **4. ประวัติเที่ยว** | ลิสต์เที่ยว (วันที่ · รถ · คลัง · จำนวนจุด · ระยะรวม) กรองตามวันที่/รถ · กดดูรายละเอียด = แผนที่ + ลำดับ ของเที่ยวนั้น |
| **5. รายงาน Google API** | สรุปต่อเดือน: จำนวนหน่วยแต่ละ SKU · หักโควตาฟรี · ค่าใช้จ่ายประมาณ (USD) · กรองตามวันที่/เที่ยว · กดดูแต่ละ call = request body + response body + field mask + SKU ที่โดนคิด (จาก `google_api_calls`) |
| **จัดการข้อมูล** | เพิ่ม/แก้ รถ (รวมคลังประจำ) · เพิ่ม/แก้ สถานที่ (รวม 3 คลัง) |

> v1 **ไม่มี login** — ทุกคนที่เปิดเว็บใช้ได้ทุกหน้า (ควรใช้ในเครือข่ายภายในหรือจำกัดการเข้าถึงที่ระดับ hosting จนกว่าจะมี login)

---

## 9. ประเด็นค้าง

| # | ประเด็น | หมายเหตุ |
|---|---|---|
| Q1 | **เงื่อนไข Google เรื่องการเก็บผลลัพธ์ (caching)** — ตั้ง cache 1 วันแล้ว (R8) แต่ยังต้องตรวจว่าเงื่อนไขอนุญาต · และพิกัดจาก Places ที่ "บันทึกสถานที่" เก็บถาวรได้ไหม | ผลค้นเบื้องต้น 2026-11-29 (จากหน้า Policies ของ Routes/Places API — ยังไม่ได้อ่านตัว Service Specific Terms เต็ม): ① **place_id เก็บถาวรได้** ② **lat/lng จาก Routes/Places/Geocoding cache ได้ไม่เกิน 30 วัน** แล้วต้องลบ ③ ระยะทาง/เวลา/polyline (route matrix, directions) **ไม่มีข้อยกเว้นให้ cache** — cache ได้ "เฉพาะที่ terms อนุญาตชัดเจน" ④ ชื่อ/ที่อยู่จาก Places ไม่มีข้อยกเว้นเช่นกัน ⑤ ผลจาก Routes ต้องแสดงบน Google Map → **`location_distances`/`route_cache` (R6, R8) เสี่ยงขัดเงื่อนไข** ต้องตัดสินใจ (ดู Q4) |
| Q4 | จะทำอย่างไรกับ cache ระยะทาง | ทางเลือก: (ก) ไม่ cache — ยิง Route Matrix ทุกครั้ง (≤6 จุด = ≤36 element/ครั้ง ค่าใช้จ่ายต่ำ) · (ข) เก็บ cache 1 วันต่อไปโดยยอมรับความเสี่ยง · (ค) ถามฝ่ายขาย/ฝ่าย support ของ Google ให้ยืนยัน · ส่วน `locations`: เก็บ place_id ถาวร + lat/lng รีเฟรชทุก ≤30 วัน (หรือพิกัดที่ผู้ใช้กรอก/ปักเอง ถือเป็นข้อมูลของเรา — ยังไม่ยืนยัน) |
| Q2 | Routes API `DRIVE` เป็นเส้นทางรถยนต์ทั่วไป — ไม่รู้ข้อจำกัดรถบรรทุก (ความสูง/น้ำหนัก/ถนนห้าม) | v1 ใช้ระยะเพื่อจัดลำดับเท่านั้น — ยอมรับได้; ถ้ามีปัญหาจริงค่อยดู HERE/TomTom |
| Q3 | ประวัติเที่ยว: ใช้ polyline จาก `route_cache` ซึ่งหมดอายุใน 1 วัน — เปิดดูเที่ยวเก่าจะไม่มีเส้นทาง | จาก Q1: เก็บ polyline ถาวรไม่น่าจะได้ → เสนอ: เก็บแค่ลำดับจุด + ระยะรวม (ตัวเลขสรุปของเที่ยว) · เปิดดูเที่ยวเก่า = แสดงหมุด + ลำดับ และมีปุ่ม "วาดเส้นทางใหม่" (ยิง Compute Routes ตอนกด) |

**ตัดสินแล้ว (2026-11-29):** cache 1 วัน · 3 คลัง (คลังประจำต่อคัน เปลี่ยนได้) · React + Vite + TS / Node.js + Express + TS · v1 ไม่มี login · เก็บประวัติเที่ยว
