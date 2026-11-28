---
name: master-data
description: Master data & configuration ของ LogisticManagement — ลูกค้า, ผู้ใช้งาน, สาขา, โซน, Courier, Running No Series, Postal Code, Exchange Rate, Courier Cost Control, หมวดหมู่สินค้า, ตั้งค่า D365 BC และ Permission Matrix
---

# Master Data & Configuration

**Activate เมื่อ:** master data, ตั้งค่า, config, ลูกค้า/ผู้ส่ง, ผู้ใช้งาน, role, สิทธิ์/permission, สาขา, โซน/zone, running no, courier master, postal code, exchange rate, cost control, หมวดหมู่สินค้า, D365 BC settings

> รายละเอียดเต็ม: `docs/requirement/BLUEPRINT.pdf` §1

## รายการ Master ทั้ง 18 หัวข้อ

| # | Master | จุดที่ต้องระวัง |
|---|--------|-----------------|
| 1.1 | ลูกค้า (ผู้ส่ง) | Customer No. **auto** format `CSBXXXXXXX` — ห้ามให้คีย์เอง |
| 1.2 | ผู้ใช้งาน | ผูกกับ Role ที่นิยามใน 1.18 |
| 1.3 | วิธีการชำระ | บัญชีธนาคารที่ถูกพิมพ์ลง Invoice |
| 1.4 | รายการพิเศษ | ค่าบริการพิเศษที่บวกเพิ่มใน Invoice |
| 1.5 | สาขา | ใช้เป็นคลัง/จุด Scan Out และเป็น dimension ของรายงาน D05 |
| 1.6 | โซน | จัดกลุ่มประเทศ **อ้างอิงตาม Courier** — โซนของ Courier A ≠ Courier B |
| 1.7 | Running No Series | CODE, ชื่อเอกสาร, รูปแบบ (auto/manual), PREFIX, reset (ปี / ปี+เดือน), preview |
| 1.8 | Courier Master | ผู้ให้บริการ + ข้อมูลเชื่อมต่อ interface |
| 1.9 | ประเภทค่าบริการ | Service charge type |
| 1.10 | Postal Code Master | ใช้ resolve พื้นที่/remote area |
| 1.11 | เวลาเข้ารับพัสดุ | ช่วงเวลาที่ให้ลูกค้าเลือกตอน Request Pickup |
| 1.12 | Exchange Rate | ใช้แปลงค่าขนส่งสกุลต่างประเทศ — ต้องมี effective date |
| 1.13 | Courier Cost Control | สูตร **Overweight / Oversize / Remote Area** |
| 1.14 | หมวดหมู่สินค้าหลัก | |
| 1.15 | หมวดหมู่สินค้า | อยู่ใต้หมวดหลัก |
| 1.16 | ตั้งค่า (บริษัท/ระบบ) | ข้อมูลบริษัทที่ขึ้นหัวเอกสาร |
| 1.17 | ตั้งค่า D365 BC | credential + mapping ที่ใช้ sync |
| 1.18 | กำหนดสิทธิ์ | Permission Matrix (ดูด้านล่าง) |

## Permission Matrix (1.18) — สำคัญที่สุด

โครงสร้าง Role:

| Field | Type | หมายเหตุ |
|-------|------|----------|
| Role | Text(100) | ชื่อกลุ่มสิทธิ์ |
| คำอธิบาย | Text(255) | หน้าที่ของ Role |
| เปิดใช้งาน (In Use) | Checkbox | เปิด/ปิด Role |

ต่อ 1 เมนู กำหนดได้:

- **ระดับสิทธิ์ข้อมูล**: `อ่าน` (ดู) · `สร้าง` (เพิ่ม) · `แก้ไข` · `ลบ`
- **สิทธิ์การเข้าถึงหน้าจอ**: `เข้าถึงได้` / `ปิดใช้งาน`
- ค้นหาสิทธิ์จาก **ชื่อเมนู หรือ Code Permission** + ปุ่ม เลือกทั้งหมด / ล้างทั้งหมด

**กฎเหล็ก:**
- สิทธิ์ทุกจุดต้องอ่านจาก Matrix — **ห้าม hardcode เช็คจากชื่อ role**
- `Super Admin` มีสิทธิ์เท่ากับ `Admin` ทุกประการ (normalize ก่อนเช็ค)
- ซ่อนเมนูใน UI ไม่พอ — ฝั่ง API ต้อง guard ด้วยเสมอ
- Role ที่ `In Use = false` ต้องเข้าระบบไม่ได้ทันที

## Running No Series (1.7)

```
PREFIX + รูปแบบ reset  →  ตัวอย่างเลขที่ระบบ generate
reset: รันตามปี  |  รันตามปี+เดือน
รูปแบบ: ระบบรันอัตโนมัติ  |  คีย์ Manual
```

- ห้าม generate เลขเอกสารเองในโค้ด — เรียกจาก Running No Series เสมอ
- ต้องกัน race: ขอเลขพร้อมกัน 2 request ห้ามได้เลขซ้ำ
- ตอนข้ามปี/ข้ามเดือน ต้อง reset ตาม rule ที่ตั้งไว้

## Checklist เวลาแก้ Master

- [ ] แก้ master แล้วกระทบเอกสารเก่าไหม → ราคา/เลขเอกสารที่ออกไปแล้วต้องไม่เปลี่ยนย้อนหลัง
- [ ] มีสถานะ `ใช้งาน / ปิดใช้งาน` แทนการลบทิ้ง (กัน FK พัง + เก็บประวัติ)
- [ ] ลบได้เฉพาะรายการที่ยังไม่ถูกอ้างอิง — ถ้าถูกอ้างแล้วให้ปิดใช้งานแทน
- [ ] Zone / Postal Code / Cost Control เปลี่ยน → ต้องรู้ว่ากระทบการคำนวณค่าขนส่งของรายการที่ยังไม่ออก Invoice
- [ ] ทุก label มีคู่ ไทย/EN
