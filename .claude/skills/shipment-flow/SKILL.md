---
name: shipment-flow
description: Order lifecycle ของ LogisticManagement — สร้าง Shipment, แพ็ค/ชั่งวัด, Invoice, ดึงค่าขนส่ง, AWB, Interface Courier/D365, รอบเรือ/พาเลท, เคลม/คืนพัสดุ, CN/DN และเอกสารพิมพ์
---

# Shipment Flow

**Activate เมื่อ:** shipment, พัสดุ, packing, กล่อง/Box, dim weight, ค่าขนส่ง, invoice, AWB, courier, interface, D365, รอบเรือ/voyage, pallet, scan out, เคลม, คืนพัสดุ, CN/DN, เอกสารพิมพ์

> รายละเอียดเต็ม: `docs/requirement/BLUEPRINT.pdf` §2 · ภาพรวม: `.claude/ARCHITECTURE.md`

## Order Lifecycle

```
Data Entry → Draft → Packing → Invoice → Interfaced → Closed
```

Wizard 8 แท็บ: `ผู้รับ → แพ็คสินค้า → ใบแจ้งหนี้ → รายการ AWB → เลือกกล่อง → ข้อมูล AWB → สรุป AWB → บันทึกภายใน`

ลำดับงานจริง (Blueprint §2.1):

| # | ขั้นตอน | ผู้รับผิดชอบ | ได้เอกสาร |
|---|---------|--------------|-----------|
| 1 | ลูกค้าแจ้งความประสงค์ (Chat / โทร / Walk-in / Request Pickup) | ลูกค้า | — |
| 2 | สร้างรายการพัสดุ (Shipment) | พนักงาน | — |
| 3 | แพ็ค + ชั่งน้ำหนัก/วัดขนาด + ถ่ายรูป + พิมพ์ Label + สแกน Label เข้า Shipment | Packing | Label/Sticker |
| 4 | สร้างใบแจ้งหนี้ | พนักงาน | Invoice |
| 5 | ดึง/คำนวณค่าขนส่งจาก Courier + Rate Card | พนักงาน | Freight Charge |
| 5.1 | ตรวจสอบการชำระเงิน / เครดิตลูกค้า | พนักงาน | — |
| 6 | สร้างเลข AWB | พนักงาน | AWB Number |
| 7 | ส่ง Interface ไป Courier | ระบบ | — |
| 8 | ส่ง Shipment Summary ให้ลูกค้ายืนยัน | พนักงาน | — |
| 9 | นำพัสดุไปวางจุดรอสแกนออก | พนักงาน | — |
| 10 | สแกนพัสดุออก | Driver | — |

## กฎคำนวณค่าขนส่ง

```
dimWeight       = width * length * height / 5000
chargeableWeight = max(actualWeight, dimWeight)   // ขั้นต่ำ 1 kg
```

- ดึงราคาจากตารางราคา key = **ประเทศ × Courier × ช่วงน้ำหนัก**
- บวกเพิ่มตาม **Courier Cost Control** (Blueprint 1.13): Overweight / Oversize / Remote Area
- บวก **รายการพิเศษ** (1.4) และ **ประเภทค่าบริการ** (1.9) ถ้ามี
- สกุลเงินต่างประเทศ → แปลงด้วย **Exchange Rate** (1.12) จาก master เท่านั้น
- ระวังขอบช่วงน้ำหนัก (boundary) — ต้องนิยามชัดว่า `<=` หรือ `<` ฝั่งไหน แล้วใช้ให้เหมือนกันทั้งระบบ

## กฎแก้ไขรายการหลังออก AWB (Blueprint §2.1 ข้อ 8.1)

```
ลูกค้าแจ้งแก้ไขข้อมูล
├─ Scan Out ไปแล้ว           → โทรแจ้ง Courier แก้ (ไม่แก้ในระบบ)
└─ ยังไม่ Scan Out
   ├─ ไม่มีผลกับราคา         → ยกเลิก AWB → สร้าง AWB ใหม่ → Interface ใหม่
   └─ มีผลกับราคา            → ยกเลิก AWB → ออก CN/DN → Supervisor แก้ราคา
                               → สร้าง AWB ใหม่ → Interface ใหม่
```

## รอบเรือ & พาเลท (Blueprint §2.4)

- สร้างรอบเรือ: ชื่อเรือ, วันที่ออกเรือ, วันที่ถึงปลายทาง
- สร้าง Pallet แล้วสแกน **Box No.** เข้า Pallet
- **1 Box อยู่ได้ Pallet เดียว** — สแกนซ้ำต้องเตือน ถ้าจะย้ายต้องลบออกจาก Pallet เดิมก่อน
- ยืนยัน "ขึ้นของครบ" ต่อ Pallet
- **ปิดรอบเรือได้ต่อเมื่อทุก Box ของทุก Shipment ในรอบถูกสแกนครบ**
  (เช่น SB2609000037 มี 3 กล่อง ลงพาเลทแค่ 1 → ปิดรอบไม่ได้)

## เคลม & คืนพัสดุ

- **เคลม (§2.5)** — พนักงานสร้างรายการ → Supervisor ตรวจ → บัญชีตรวจ → 2 ทาง:
  - **Credit** — คืนเป็นเครดิตลูกค้า
  - **Refund** — โอนเงินคืน + บันทึก slip ในระบบ
- **คืนพัสดุ (§2.6)** — เหตุ: ลูกค้าเปลี่ยนใจ / พัสดุติดด่าน / ตีกลับ / น้ำหนักเกิน
  → ลูกค้าชำระค่าส่งกลับ → บันทึก slip → แพ็คส่งคืน → บันทึก Tracking → แจ้งลูกค้า
- **CN/DN (§2.7)** — ออกเมื่อราคาเปลี่ยนหลังออก Invoice แล้ว (ลดหนี้ = คืนเงิน / เพิ่มหนี้ = เก็บเพิ่ม)

## Integration ที่ต้องระวัง

| ระบบ | กฎ |
|------|-----|
| Courier API | สร้าง/ยกเลิก AWB ต้อง **idempotent** — ยิงซ้ำห้ามได้ AWB ซ้ำ; เก็บ request/response ไว้ตรวจสอบ; มี timeout + retry |
| D365 BC | sync เอกสาร/สถานะ — ถ้า fail กลางทาง สถานะฝั่งเราต้องไม่ commit ว่า Interfaced |
| CarTrack | export งานเข้ารับให้คนขับ + กำหนดเส้นทาง |

## เอกสารพิมพ์

| เอกสาร | หมายเหตุ |
|--------|----------|
| ITEM LIST | รายการสินค้าใน Shipment |
| Packing List | มี barcode |
| Box Barcode label | 1 ใบต่อกล่อง |
| Invoice / Receipt | มี VAT + เลขบัญชีธนาคาร |
| `DOC01` สรุปรอบเรือ · `DOC02` Invoice · `DOC03` CN/DN | A4 แนวตั้ง (Blueprint §3.1) |

ตรวจทุกครั้ง: barcode สแกนติดจริง, ยอดเงินตรงกับข้อมูลในระบบ, ฟอนต์ไทยไม่เพี้ยนตอน print

## Checklist ก่อนปิดงาน

- [ ] status เปลี่ยนแบบมี guard เช็คสถานะปัจจุบัน (ห้ามข้าม/ย้อนสถานะ)
- [ ] chargeable weight + ค่าขนส่ง คำนวณซ้ำได้ผลเดิม (มี test ครอบ boundary)
- [ ] เลขเอกสารมาจาก Running No Series
- [ ] เรียก external API แล้ว retry/ยิงซ้ำ ไม่เกิดเอกสารซ้ำ
- [ ] label/ข้อความมีคู่ ไทย/EN
