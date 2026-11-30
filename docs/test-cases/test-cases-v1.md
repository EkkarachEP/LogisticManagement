<!-- Created: 2026-11-29 | Updated: 2026-11-29 -->

# Test Cases v1 — Web App จัดเส้นทางส่งของ

อ้างอิง: [requirement-v1.md](../requirement/requirement-v1.md) · [implementation-plan-v1.md](../plans/implementation-plan-v1.md)

ประเภท: **Unit** = function เดี่ยว · **API** = request → handler → service → ไฟล์ข้อมูล (Google = fake) · **UI** = React Testing Library · **E2E** = Playwright ทั้ง flow
สถานะเริ่มต้นทุกข้อ: ⏳ ยังไม่รัน

---

## 1. จัดลำดับ nearest neighbor (R4, R5)

ไฟล์ unit test: `apps/api/src/routing/nearestNeighbor.test.ts`

| ID | กรณี | Input | ผลที่คาด | ประเภท |
|---|---|---|---|---|
| TC-NN-01 | ตัวอย่างใน requirement ข้อ 4 | คลัง→A5 B2 C8 D6 · B→A4 C3 D7 · C→A6 D2 (กม.) | คลัง → B → C → D → A → คลัง | Unit |
| TC-NN-02 | จุดเดียว | 1 จุด | ไปจุดนั้นแล้วกลับ · 2 ขา | Unit |
| TC-NN-03 | ระยะมีทิศทาง | A→B ≠ B→A | ใช้ระยะ "จากจุดปัจจุบันไป" ไม่ใช่ขากลับ | Unit |
| TC-NN-04 | ระยะเท่ากัน | 2 จุดห่างเท่ากัน | เลือกจุดที่ถูกเพิ่มเข้ารายการก่อน | Unit |
| TC-NN-05 | ขากลับไม่มีผลต่อลำดับ | จุดใกล้แต่ขากลับไกลมาก | ยังเลือกตามระยะจากจุดก่อนหน้า (greedy) · ขากลับนับแค่ในระยะรวม | Unit |
| TC-NN-06 | 5 จุด (สูงสุด R1) | 5 จุด | ไปครบทุกจุดจุดละ 1 ครั้ง · 6 ขา · ระยะรวม = ผลรวมทุกขา | Unit |
| TC-NN-07 | คู่ที่ไม่มีเส้นทาง | คลัง→A ไม่มีเส้นทาง | ข้ามคู่นั้น ไปจุดอื่นก่อน แล้วไป A จากจุดที่ไปได้ | Unit |
| TC-NN-08 | จุดที่ไปไม่ได้เลย | ไม่มีเส้นทางเข้า A จากที่ไหน | error `NoRouteError` ระบุจุด | Unit |
| TC-NN-09 | กลับคลังไม่ได้ | จุดสุดท้าย→คลัง ไม่มีเส้นทาง | error `NoRouteError` | Unit |
| TC-NN-10 | input ผิดรูป | ไม่มีจุดส่ง / matrix ไม่เป็นสี่เหลี่ยมจัตุรัส | error ทันที | Unit |
| TC-NN-11 | ไม่แก้ input | matrix ใดๆ | matrix เดิมไม่ถูกแก้ | Unit |

## 2. วางเที่ยว `POST /trips/plan` (R1, R2, R3, R9)

| ID | กรณี | Input | ผลที่คาด | ประเภท |
|---|---|---|---|---|
| TC-PL-01 | วางเที่ยวปกติ | รถ + 3 จุด | 200 · ลำดับ, ระยะต่อขา, ระยะรวม, เวลาประมาณ, polyline · บันทึกใน `trips.json` | API |
| TC-PL-02 | ไม่ส่งคลัง | ไม่มี `warehouseId` | ใช้คลังประจำของรถ (R3) | API |
| TC-PL-03 | เปลี่ยนคลัง | `warehouseId` = คลังอื่น | เริ่มและจบที่คลังที่ส่งมา | API |
| TC-PL-04 | 0 จุด | `locationIds: []` | 400 · **ไม่เรียก Google** | API |
| TC-PL-05 | 6 จุด | 6 id | 400 · ไม่เรียก Google (R1) | API |
| TC-PL-06 | จุดซ้ำ | `[1, 1]` | 400 · ไม่เรียก Google (R2) | API |
| TC-PL-07 | ส่งคลังเป็นจุดส่ง | id ของ WAREHOUSE ใน `locationIds` | 400 | API |
| TC-PL-08 | id ไม่มีอยู่ / ถูกปิด | id ไม่มี หรือ `is_active=false` | 400 | API |
| TC-PL-09 | รถไม่มี / ถูกปิด | `vehicleId` ผิด | 404 | API |
| TC-PL-10 | Google error | Route Matrix ตอบ 500 สองครั้ง | 502 · **ไม่บันทึกเที่ยว** · log ทั้ง 2 call | API |
| TC-PL-11 | ไปบางจุดไม่ได้ | matrix มี `ROUTE_NOT_FOUND` ทั้งแถว | 422 ระบุจุด · ไม่บันทึกเที่ยว | API |
| TC-PL-12 | log ผูกเที่ยว | วางเที่ยวสำเร็จ | log Route Matrix + Compute Routes มี `trip_id` ของเที่ยวนั้น | API |

## 3. ข้อมูลรถและสถานที่

| ID | กรณี | ผลที่คาด | ประเภท |
|---|---|---|---|
| TC-MD-01 | เริ่มครั้งแรก ไม่มีไฟล์ข้อมูล | ได้ 3 คลังจาก seed | API |
| TC-MD-02 | เพิ่มสถานที่ CUSTOMER | 201 · มีใน dropdown | API |
| TC-MD-03 | lat/lng นอกช่วง (lat > 90) | 400 | API |
| TC-MD-04 | เพิ่มรถ คลังประจำเป็น CUSTOMER | 400 | API |
| TC-MD-05 | ปิด `is_active` สถานที่ | ไม่ขึ้นใน dropdown · เที่ยวเก่าที่ใช้จุดนี้ยังเปิดดูได้ | API |
| TC-MD-06 | เขียนพร้อมกัน 20 request | ไฟล์ไม่พัง · ครบ 20 record · id ไม่ซ้ำ | API |
| TC-MD-07 | ไฟล์ข้อมูลเสีย (JSON ผิด) | backend ไม่ start + ข้อความบอกไฟล์ที่เสีย · ไม่เขียนทับ | API |

## 4. Google Gateway + log (คุมค่าใช้จ่าย)

| ID | กรณี | ผลที่คาด | ประเภท |
|---|---|---|---|
| TC-GG-01 | Route Matrix body | `travelMode: DRIVE` · `routingPreference: TRAFFIC_UNAWARE` · field mask ตามหน้าอธิบาย | API |
| TC-GG-02 | Route Matrix นับหน่วย | 6 origins × 6 destinations → `billable_units = 36` · SKU Essentials | API |
| TC-GG-03 | Compute Routes body | intermediates ตามลำดับที่จัด · **ไม่มี** `optimizeWaypointOrder` · origin = destination = คลัง | API |
| TC-GG-04 | Place Details field mask | `id,formattedAddress,location` เท่านั้น · **ไม่มี** `displayName` / `*` | API |
| TC-GG-05 | Autocomplete session | ส่ง `sessionToken` · Place Details ใช้ token เดียวกัน | API |
| TC-GG-06 | ไม่มี key ใน log | ทุก call | request ใน log ไม่มี API key ทั้งใน header และ URL | API |
| TC-GG-07 | log ทุก call | สำเร็จ / 4xx / 5xx / timeout | 1 บรรทัดต่อ call · มี http_status, latency_ms | API |
| TC-GG-08 | retry | 5xx → retry 1 ครั้ง · 4xx → ไม่ retry | API |

## 5. ประวัติเที่ยว + รายงาน

| ID | กรณี | ผลที่คาด | ประเภท |
|---|---|---|---|
| TC-HI-01 | กรองวันที่ + รถ | ได้เฉพาะเที่ยวที่ตรง · เรียงใหม่ → เก่า | API |
| TC-HI-02 | เปิดเที่ยวเก่า | หมุด + ลำดับ · **ไม่เรียก Google** | API |
| TC-HI-03 | กด "วาดเส้นทางใหม่" | เรียก Compute Routes 1 ครั้ง · ไม่บันทึก polyline | API |
| TC-RP-01 | สรุปรายเดือน | log ตัวอย่าง → units / free / billable / USD ต่อ SKU ตรงกับตัวคำนวณในหน้าอธิบาย | API |
| TC-RP-02 | ยังไม่เกินโควตาฟรี | USD = 0 | API |
| TC-RP-03 | job ล้าง body | log เก่ากว่า 30 วัน → ไม่มี `response_body` · บรรทัดยังอยู่ · ยอดรายงานไม่เปลี่ยน | API |
| TC-RP-04 | แก้ `pricing.json` | ยอดคำนวณใหม่ตามราคาใหม่โดยไม่แก้ code | API |

## 6. หน้าจอ

| ID | กรณี | ผลที่คาด | ประเภท |
|---|---|---|---|
| TC-UI-01 | หน้า 1 เลือกรถ | dropdown คลังเปลี่ยนเป็นคลังประจำของรถนั้นอัตโนมัติ | UI |
| TC-UI-02 | หน้า 2 ครบ 5 จุด | ปุ่มเพิ่ม/ค้นหา/คลิกแผนที่ ถูกปิด · ตัวนับ `5 / 5` | UI |
| TC-UI-03 | หน้า 2 เลือกจุดซ้ำ | จุดที่เลือกแล้วไม่ขึ้นใน dropdown | UI |
| TC-UI-04 | หน้า 2 ค้นหา | พิมพ์เร็ว 10 ตัว → เรียก autocomplete ≤ 3 ครั้ง (debounce 300ms) | UI |
| TC-UI-05 | หน้า 2 คลิกแผนที่ | แสดงที่อยู่ให้ยืนยันก่อนเพิ่ม · มีตัวเลือก "บันทึกสถานที่นี้" | UI |
| TC-UI-06 | หน้า 3 ผลลัพธ์ | หมุดมีเลข 1..n ตามลำดับ · ตารางระยะต่อขา · ระยะรวม | UI |
| TC-UI-07 | สองภาษา | ทุก label มีคู่ ไทย/EN · สลับภาษาแล้วไม่มีข้อความตกหล่น | UI |
| TC-UI-08 | error จาก backend | แสดงข้อความบอกวิธีแก้ ไม่ใช่หน้าว่าง | UI |
| TC-E2E-01 | flow หลัก | เลือกรถ → 3 จุด → จัดเส้นทาง → เห็นลำดับ → เปิดหน้าประวัติเจอเที่ยวนั้น | E2E |
| TC-E2E-02 | รายงาน | หลัง TC-E2E-01 หน้า 5 มี call Route Matrix + Compute Routes ของเที่ยวนั้น · ดู request/response ได้ | E2E |
