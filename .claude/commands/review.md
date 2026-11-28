# Review — Project-Specific Checklist

> ใช้หลัง general code review — checklist นี้ดูกฎเฉพาะของ LogisticManagement
> อ้างอิง: `.claude/ARCHITECTURE.md` + Blueprint `docs/requirement/BLUEPRINT.pdf`

Focus on: $ARGUMENTS

## Checklist

### Security & Permission
- ทุก mutating endpoint มี authentication?
- สิทธิ์เช็คจาก **Permission Matrix** (code เมนู + ระดับ อ่าน/สร้าง/แก้ไข/ลบ) — **ไม่ใช่ hardcode ชื่อ role**?
- เมนูที่ซ่อนใน UI แล้ว ฝั่ง API มี guard ด้วยไหม (ห้ามพึ่ง route guard อย่างเดียว)?
- Input validation ครบ? validate id/เลขเอกสารก่อน query?
- No `SELECT *` — select เฉพาะ column ที่ใช้
- ไม่มี hardcoded secrets / credential ของ Courier API, D365 BC, CarTrack?
- ข้อมูลลูกค้า (ชื่อ, ที่อยู่, เบอร์, พิกัด) ถูก sanitize ใน log?

### Business Logic
- Order status เปลี่ยนตาม lifecycle? (`Data Entry → Draft → Packing → Invoice → Interfaced → Closed`)
- ทุก status change มี guard เช็คสถานะปัจจุบันก่อน (ป้องกัน update ข้ามสถานะ/ย้อนสถานะ)?
- **Chargeable weight** = `max(actual, กxยxส÷5000)` และ **ขั้นต่ำ 1 kg**?
- ดึงค่าขนส่งใช้ key `ประเทศ × Courier × ช่วงน้ำหนัก` ครบ? ขอบช่วงน้ำหนัก (boundary) คิดถูกฝั่ง?
- บวก Overweight / Oversize / Remote Area ตาม Courier Cost Control (Blueprint 1.13)?
- แปลงสกุลเงินใช้ Exchange Rate จาก master (ไม่ hardcode)?
- เลขที่เอกสารสร้างจาก **Running No Series** (prefix + rule reset) ไม่ใช่ generate เอง?
- แก้ไขรายการหลังออก AWB เดินตามกติกา §2.1 ข้อ 8.1:
  - Scan Out แล้ว → ไม่แก้ในระบบ
  - ยังไม่ Scan Out + ไม่กระทบราคา → ยกเลิก AWB → สร้างใหม่ → Interface ใหม่
  - ยังไม่ Scan Out + กระทบราคา → ยกเลิก AWB → ออก CN/DN → Supervisor แก้ราคา → AWB ใหม่
- พาเลทเรือ: 1 Box อยู่ได้ Pallet เดียว — สแกนซ้ำต้องเตือน?
- ปิดรอบเรือได้เฉพาะเมื่อ Box ของทุก Shipment ในรอบถูกสแกนครบ?
- เคลม: แยก path **Credit** กับ **Refund** ถูกต้อง? มีบันทึก slip?
- ยอดเงินใน Invoice/CN/DN คิด VAT และปัดเศษแบบเดียวกันทั้งระบบ?

### Integration & Concurrency
- เรียก Courier API / D365 BC เป็น **idempotent**? ยิงซ้ำไม่สร้างเอกสารซ้ำ?
- มี retry + timeout + บันทึก request/response ไว้ตรวจสอบ?
- ถ้า Interface ล้มเหลวกลางทาง สถานะในระบบยังสอดคล้องกับฝั่ง Courier ไหม?
- Scan (Scan Out / เข้า Pallet) ยิงซ้ำหรือยิงพร้อมกัน 2 เครื่อง → ผลลัพธ์ยังถูก?
- งาน background/ cron มี guard กันรันซ้อน?

### Code Quality
- Component / service ไม่ยาวเกิน ~300 บรรทัด — ถ้าเกินให้แยก
- ไม่มี N+1 query — ใช้ batch query
- Error handling: domain error → JSON ที่ frontend อ่านได้, unknown → ส่งต่อ handler กลาง
- ไม่มี `console.log` ค้างใน production path

### UX & Documents
- ทุก label มีคู่ **ไทย/EN**?
- ตารางมีครบ: search, sort, pagination (เริ่ม 10 แถว/หน้า), empty state, confirm dialog ทุก action ที่มีผลกระทบ?
- จำนวนเงินคั่นหลักพัน + `฿`, วันที่ `DD/MM/YYYY`?
- เอกสารพิมพ์ (ITEM LIST / Packing List / Box Barcode / Invoice / DOC01-03) — A4 แนวตั้ง, barcode สแกนติด, ยอดตรงกับข้อมูลในระบบ?
- Responsive: mobile < 820px ตาราง → card list ครบ label?

### Testing
- Bug fix มี test ที่ reproduce bug เดิมด้วย?
- Feature ใหม่มี test coverage ครอบ happy path + edge case ที่สำคัญ?

---

## Backlog Update

หลัง review ผ่าน:
- [ ] mark task Done: `backlog task edit LGM-X --status Done`
- [ ] ถ้าพบ issue ใหม่ระหว่าง review → สร้าง task แยก:
  `backlog task create "{issue}" --labels bug --priority [high|medium]`
