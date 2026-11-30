<!-- Created: 2026-11-28 | Updated: 2026-11-29 -->

# Architecture — LogisticManagement (Website Logistic)

## ✅ สิ่งที่สร้างจริงตอนนี้ (v1 — Web App จัดเส้นทางส่งของ, 2026-11-29)

> ส่วนนี้คือของจริง — หัวข้อถัดลงไป (shipment / AWB / D365 / roles) **ยังเป็นของโปรเจคต้นแบบ ไม่ได้ใช้ใน v1**
> requirement: `docs/requirement/requirement-v1.md` · แผน: `docs/plans/implementation-plan-v1.md` · test cases: `docs/test-cases/test-cases-v1.md`

```
apps/api  (Node + Express + TS)              apps/web  (React + Vite + TS)
  routes/  locations · vehicles · places        pages/  Plan · History · Report · Data
           trips · reports                      components/RouteMap (@vis.gl/react-google-maps)
  trips/planTrip      ── validate R1–R3         api.ts → API (VITE_API_BASE_URL)
  routing/nearestNeighbor (pure, R4/R5)         i18n.tsx (ทุก label ไทย/EN)
  google/googleGateway ── จุดเดียวที่เรียก Google · field mask คงที่ · log ทุก call
  storage/ JsonCollection (ไฟล์ JSON atomic) · JsonlLog (log รายเดือน)
  data/    seed/ · pricing.json · *.json (runtime, gitignore) · google-api-calls/
```

- **ไม่มี database ใน v1** — ไฟล์ JSON ผ่าน repository interface · API ต้องรัน **โปรเซสเดียว**
- **ไม่ cache ระยะทาง** (Q4 = ก) — Route Matrix ทุกครั้งที่วางเที่ยว · ไม่เก็บ polyline
- Google key: server key ใน `apps/api/.env` · browser key ใน `apps/web/.env.local` (แสดงแผนที่เท่านั้น)
- ไม่มี login — ใช้ในเครือข่ายภายใน

> ที่มาของข้อมูลทั้งหมดในไฟล์นี้: `docs/requirement/BLUEPRINT.pdf` (Blueprint — ⏳ กำลังทำใหม่)
> ⚠️ เนื้อหา domain ด้านล่างยกมาจากโปรเจคต้นแบบ — **ต้องตรวจทานใหม่เมื่อ Blueprint ใหม่เสร็จ**
> ถ้าข้อมูลขัดแย้งกัน → **ยึด Blueprint เป็นหลัก** แล้วบันทึกความต่างไว้ใน `.memory/decisions/`

---

## Project Context

| | |
|---|---|
| **เจ้าของระบบ** | Quick Transformation (โปรเจค demo — ไม่มีลูกค้า) |
| **ผู้พัฒนา/Vendor** | Quick Transformation Public Company Limited |
| **ชื่อระบบ** | Website Logistic (ตัวย่อในเอกสาร: **WEB**) |
| **ระบบหลังบ้านที่เชื่อมต่อ** | Microsoft Dynamics 365 Business Central (**D365 BC**) |
| **Blueprint** | ⏳ กำลังทำใหม่ |

### Scope of work (ตาม Blueprint)

1. การขนส่งทางเรือ (Sea Freight)
2. การขนส่งทางเครื่องบิน (Air Freight)
3. การเข้ารับพัสดุ / ฝากส่งพัสดุ
4. การเคลมสินค้า
5. การขอคืนสินค้า
6. การออกเอกสารใบลดหนี้ / ใบเพิ่มหนี้ (Credit Note / Debit Note)

---

## Repo Map

| Repo | Path | หน้าที่ | สถานะ |
|------|------|--------|-------|
| **Docs** (this) | `.` | Coordination hub — requirement, docs, plans, backlog, memory | ✅ ใช้งานอยู่ |
| **Frontend** | `../frontend` | Angular app (ตาม mockup README) | ⏳ ยังไม่มี |
| **Backend** | `../LogisticManagement-api` | API — Express + TypeScript + PostgreSQL + Redis (docker) | ⏳ ยังไม่มี |

> ยังไม่มี repo code ทั้ง backend และ frontend
> เมื่อสร้าง/clone repo code แล้ว: อัปเดตตารางนี้ + `CLAUDE.md`

---

## Roles — **9 role + Super Admin**

> ⚠️ Blueprint §1.18 ระบุแค่โครง Role — **mockup มี 9 role จริง** ยึดตาม mockup

| Role | ขอบเขตงาน |
|------|-----------|
| **Admin** *(= Super Admin)* | เห็นทุกหน้าจอ + สิทธิ์เต็ม *(ยกเว้นหน้างานคนขับ)* |
| **Supervisor** | งานปฏิบัติการประจำสาขา · อนุมัติ/แก้ราคา · ถอยสถานะหลังยิง API |
| **Accounting** | ใบแจ้งหนี้ · CN/DN · วิธีชำระ · Exchange Rate · รายงานการเงิน |
| **Packing** | *(view อย่างเดียว)* สินค้าเข้ารับ · Scan Out · รอบเรือ |
| **Driver** | งานเข้ารับพัสดุ *(หน้าจอเฉพาะ — Admin ไม่เห็นด้วยซ้ำ)* |
| **Sales · Support Admin · Receiver · User** | *(view อย่างเดียว)* 6 หน้าจอเปิดทุก role |

สิทธิ์จริงมาจาก **Permission Matrix** — **39 หน้าจอ × 9 role × 4 action** (`อ่าน/สร้าง/แก้ไข/ลบ`)
+ **สิทธิ์เสริมอีก 4 แกน**: เห็นราคาระดับไหน · ให้ส่วนลดได้ลึกแค่ไหน · override เครดิต · แก้ส่วนลดรายบรรทัด

📖 รายละเอียดเต็ม → `docs/requirement/mockup-spec-2026-10-08/02-roles-and-permissions.md` (8 role · สร้าง role ได้ — mockup 2026-10-08) · *เดิม `mockup-spec/02-…` (9 role) Superseded*

---

## Module Map

### 1. Configuration & Master Data (Blueprint §1 — 18 หัวข้อ)

| # | Master | หมายเหตุสำคัญ |
|---|--------|---------------|
| 1.1 | ลูกค้า (ผู้ส่ง) | Customer No. auto format `CSBXXXXXXX` |
| 1.2 | ผู้ใช้งาน | ผูกกับ Role |
| 1.3 | วิธีการชำระ | บัญชีธนาคารที่แสดงบน Invoice |
| 1.4 | รายการพิเศษ | ค่าบริการพิเศษที่บวกเพิ่มใน Invoice |
| 1.5 | สาขา | คลัง/จุด Scan Out |
| 1.6 | โซน | จัดกลุ่มประเทศ **อ้างอิงตาม Courier** |
| 1.7 | Running No Series | Prefix + reset ตามปี หรือ ปี+เดือน, auto/manual |
| 1.8 | Courier Master | ผู้ให้บริการขนส่ง + endpoint interface |
| 1.9 | ประเภทค่าบริการ | Service charge type |
| 1.10 | Postal Code Master | |
| 1.11 | เวลาเข้ารับพัสดุ | ช่วงเวลา pickup ที่ให้ลูกค้าเลือก |
| 1.12 | Exchange Rate | ใช้แปลงค่าขนส่งสกุลต่างประเทศ |
| 1.13 | Courier Cost Control | สูตรคิด **Overweight / Oversize / Remote Area** |
| 1.14 | หมวดหมู่สินค้าหลัก | |
| 1.15 | หมวดหมู่สินค้า | |
| 1.16 | ตั้งค่า (ระบบ/บริษัท) | |
| 1.17 | ตั้งค่า D365 BC | credential + mapping ที่ใช้ sync |
| 1.18 | ตั้งค่ากำหนดสิทธิ์ | Permission Matrix |

### 2. Flow การทำงาน (Blueprint §2 — 7 flows)

| Flow | หน้าจอ | สรุป |
|------|--------|------|
| 2.1 **Shipment** | การทำงาน > รายการพัสดุ | ตั้งแต่ลูกค้าแจ้งส่ง → แพ็ค → Invoice → AWB → Interface → Scan Out |
| 2.2 **รับเข้าพัสดุ (Pickup)** | การทำงาน > แจ้งให้เข้ารับสินค้า | ลูกค้าแจ้ง → ยืนยัน → assign คนขับ (export CarTrack) → ถ่ายรูป → เข้าคลัง |
| 2.3 **Scan Out** | การทำงาน > Scan Out | คนขับสแกนออกจากคลังสาขาอ้างอิง **Box No.** |
| 2.4 **รอบเรือ / พาเลท** | Sea Freight > รอบเรือ (Voyage) | สร้างรอบเรือ → สร้าง Pallet → สแกน Box เข้า Pallet → ปิดรอบเรือ |
| 2.5 **เคลมพัสดุ** | เคลม/คืนพัสดุ > เคลมพัสดุ | 2 ทาง: **คืนเครดิต (Credit)** หรือ **คืนเงิน (Refund)** |
| 2.6 **คืนพัสดุ** | เคลม/คืนพัสดุ > คืนพัสดุ | เปลี่ยนใจ / ติดด่าน / ตีกลับ / น้ำหนักเกิน → ลูกค้าจ่ายค่าส่งกลับ |
| 2.7 **CN/DN** | การทำงาน > ใบเพิ่มหนี้/ลดหนี้ | ออกเมื่อราคาเปลี่ยนหลังออก Invoice แล้ว |

### 3. Documents & Reports (Blueprint §3)

**เอกสาร (A4 แนวตั้ง):** `DOC01` สรุปรอบเรือ · `DOC02` Invoice · `DOC03` Credit/Debit Note
**เอกสารพิมพ์จากหน้าจอ (ตาม mockup):** ITEM LIST · Packing List (มี barcode) · Box Barcode label ต่อกล่อง · Invoice/Receipt (VAT + เลขบัญชี)
**Dashboard:** `D01` ภาพรวม · `D02` Order Summary · `D03` ค่าใช้จ่ายรายวัน/รายเดือน · `D04` ค่าใช้จ่ายตามประเภท · `D05` ส่งออก AIR รายวัน (แยกสาขา) · `D06` รายงานสินค้า · `D07` KPI พนักงาน

---

## Order Lifecycle

```
Data Entry → Draft → Packing → Invoice → Interfaced → Closed
```

Wizard สร้างพัสดุ 8 แท็บ (ตาม mockup):
`ผู้รับ → แพ็คสินค้า → ใบแจ้งหนี้ → รายการ AWB → เลือกกล่อง → ข้อมูล AWB → สรุป AWB → บันทึกภายใน`

ลำดับงานจริงตาม Blueprint §2.1:

| # | ขั้นตอน | ผู้รับผิดชอบ | เอกสารที่ได้ |
|---|---------|--------------|--------------|
| 1 | ลูกค้าแจ้งความประสงค์เข้ารับพัสดุ | ลูกค้า | — |
| 2 | สร้างรายการพัสดุ (Shipment) | พนักงาน | — |
| 3 | บันทึกข้อมูลแพ็ค ขนาด/น้ำหนัก | Packing | — |
| 4 | สร้างใบแจ้งหนี้ | พนักงาน | Invoice |
| 5 | คำนวณค่าขนส่งจาก Courier + Rate Card | พนักงาน | Freight Charge |
| 5.1 | ตรวจสอบการชำระเงิน / เครดิตลูกค้า | พนักงาน | — |
| 6 | สร้างเลข AWB | พนักงาน | AWB Number |
| 7 | ส่งข้อมูล Interface ไป Courier | ระบบ | — |
| 8 | ส่ง Shipment Summary ให้ลูกค้ายืนยัน | พนักงาน | — |
| 9 | นำพัสดุไปวางจุดรอสแกนออก | พนักงาน | — |
| 10 | สแกนพัสดุออก | Driver | — |

---

## Business Rules ที่ยืนยันแล้ว

- **Dimensional Weight** = `กว้าง × ยาว × สูง ÷ 5000` *(ตัวหารตั้งค่าได้ที่ Company Settings)*
- **Chargeable Weight** = `max(1, max(actual weight, dim weight))` — **ขั้นต่ำ 1 kg**
- **น้ำหนักรวมของใบแจ้งหนี้** ปัดขึ้นทีละ **0.5 kg** *(แก้ทับด้วยมือได้)*
- **Girth** = `ด้านยาวสุด + 2 × (อันดับ 2 + สั้นสุด)` — ใช้ตัดสินกฎ Oversize
- **CBM** = `กว้าง × ยาว × สูง ÷ 1,000,000`
- **ค่าขนส่ง** ดึงจากตารางราคา key = `ประเทศ × Courier × ช่วงน้ำหนัก` แล้วบวก Overweight/Oversize/Remote ตาม Courier Cost Control (1.13)
- **แก้ไขรายการหลังออก AWB** (Blueprint §2.1 ข้อ 8.1):
  - Scan Out ไปแล้ว → โทรแจ้ง Courier แก้ ไม่แก้ในระบบ
  - ยังไม่ Scan Out **และไม่มีผลกับราคา** → ยกเลิก AWB → สร้าง AWB ใหม่ → Interface ใหม่
  - ยังไม่ Scan Out **และมีผลกับราคา** → ยกเลิก AWB → ออก CN/DN → Supervisor แก้ราคา → สร้าง AWB ใหม่ → Interface ใหม่
- **พาเลทเรือ**: 1 Box อยู่ได้ Pallet เดียว (สแกนซ้ำ = ระบบเตือน ต้องลบออกก่อนย้าย)
- **ปิดรอบเรือ**: ปิดได้ต่อเมื่อ **ทุก Box ของทุก Shipment ในรอบนั้นถูกสแกนครบ** (เช่น SB2609000037 มี 3 กล่อง ลงพาเลทแค่ 1 → ปิดรอบไม่ได้)
- **Permission** อ่านจาก Permission Matrix เสมอ — ห้าม hardcode เช็คจากชื่อ role
- **สองภาษา**: ทุก label ต้องมีคู่ ไทย/EN

---

## Integrations

| ระบบ | ใช้ทำอะไร | ทิศทาง |
|------|-----------|--------|
| **Courier API** | สร้าง/ยกเลิก AWB, ส่ง Interface, รับ tracking | Website Sent API ↔ Website Receive API |
| **D365 BC** | sync เอกสาร/สถานะ (ตั้งค่าที่ 1.17) | Website → D365 BC |
| **CarTrack** | export งานเข้ารับให้คนขับ + กำหนดเส้นทาง | Website → CarTrack |
| **Exchange Rate** | แปลงสกุลเงินค่าขนส่ง | master data (1.12) |

---

## Docs Index

| Path | เนื้อหา |
|------|--------|
| `docs/requirement/` | Blueprint PDF + mockup (**source of truth**) |
| ⭐ `docs/requirement/mockup-spec-2026-10-08/` | **Spec ระดับฟิลด์ของ mockup 2026-10-08 (แหล่งหลัก)** *(เริ่มที่ `00-INDEX.md`)* · ฉบับเดิม `mockup-spec/` (mockup 1.zip) Superseded 2026-10-08 |
| `docs/reference/` | คู่มือ/เช็คลิสต์ Claude Code (ไม่เกี่ยวกับ domain) |
| `docs/bugs/` | bug docs จาก `/bug-report` |
| `docs/inbox/proposals/` `docs/inbox/archive/` | proposal ที่รอ `/review-proposal` |
| `docs/timeline-docs.md` | สารบัญเอกสารทั้งหมด — **ต้องอัปเดตทุกครั้งที่สร้าง/แก้ไฟล์ใน `docs/`** |
| `_archive-thaibaan/` | เอกสาร/config ของโปรเจคเดิมที่โคลนมา (gitignored — ห้ามใช้อ้างอิง domain) |
