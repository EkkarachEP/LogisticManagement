# team-memory.md — LogisticManagement Shared Memory

> อัปเดตล่าสุด: 29 พ.ย. 2026 — v1 Web App จัดเส้นทางส่งของ (apps/api + apps/web)
>
> ไฟล์นี้คือ "ข้อเท็จจริงกลาง" ที่ทุก agent/session ต้องอ่านก่อนเริ่มงาน
> ถ้าข้อมูลขัดแย้งกับ `CLAUDE.md` → ยึด `CLAUDE.md`
> ถ้าขัดแย้งเรื่อง domain → ยึด Blueprint (`docs/requirement/BLUEPRINT.pdf`)

---

## Core Project Facts

| | |
|---|---|
| ชื่อโปรเจกต์ | LogisticManagement — Website Logistic (WEB) |
| เจ้าของระบบ | Quick Transformation (โปรเจค demo — ไม่มีลูกค้า) |
| ผู้พัฒนา | Quick Transformation Public Company Limited |
| Blueprint | ⏳ กำลังทำใหม่ |
| Repo | `C:/AIPrj/LogisticManagement` — docs + โค้ด (npm workspaces) |
| Frontend | `apps/web` — React + Vite + TS |
| Backend | `apps/api` — Node + Express + TS · ไฟล์ JSON แทน DB |
| Task prefix | `LGM-` |

### สถานะปัจจุบันของโปรเจค (อัปเดต 2026-11-29)

- **v1 = Web App จัดเส้นทางส่งของ** (requirement-v1) — backend + frontend ทำแล้ว · task LGM-1..11
- ตัดสินแล้ว: ไม่ cache ระยะทาง (Q4) · React · เก็บไฟล์แทน DB · โค้ดอยู่ใน repo นี้ · ไม่มี login
- ⚠️ หัวข้อ Scope / Roles / Lifecycle / Business Rules ด้านล่างยังเป็นของโปรเจคต้นแบบ (shipment) — **ไม่ใช่ขอบเขต v1**
- Blueprint กำลังทำใหม่ · mockup ยังไม่มี
- สถานะงาน/ลำดับถัดไป → `.claude/CHECKLIST.md` + backlog (`backlog task list --plain`)

---

## Scope (Blueprint)

1. การขนส่งทางเรือ 2. การขนส่งทางเครื่องบิน 3. การเข้ารับ/ฝากส่งพัสดุ
4. การเคลมสินค้า 5. การขอคืนสินค้า 6. ใบลดหนี้/ใบเพิ่มหนี้ (CN/DN)

## Roles — **9 role + Super Admin**

`Admin` *(= Super Admin)* · `Supervisor` · `Sales` · `Support Admin` · `Receiver` · `Packing` · `Accounting` · `Driver` · `User`

สิทธิ์จริงอ่านจาก **Permission Matrix 39 หน้าจอ × 9 role × 4 action** + **สิทธิ์เสริม 4 แกน**
(เห็นราคา · ให้ส่วนลด · override เครดิต · แก้ส่วนลดรายบรรทัด) — **ห้าม hardcode ชื่อ role**

## Order Lifecycle

```
Data Entry → Draft → Packing → Invoice → Interfaced → Closed
```
Wizard 8 แท็บ: ผู้รับ → แพ็คสินค้า → ใบแจ้งหนี้ → รายการ AWB → เลือกกล่อง → ข้อมูล AWB → สรุป AWB → บันทึกภายใน

## Critical Business Rules

| กฎ | รายละเอียด |
|---|---|
| Dimensional Weight | `กว้าง × ยาว × สูง ÷ 5000` *(ตัวหารตั้งค่าได้)* |
| Chargeable Weight | `max(1, max(actual, dim))` — **ขั้นต่ำ 1 kg** |
| น้ำหนักรวมใบแจ้งหนี้ | ปัดขึ้นทีละ **0.5 kg** |
| Girth | `ยาวสุด + 2 × (อันดับ 2 + สั้นสุด)` |
| ค่าขนส่ง | ตารางราคา key = `ประเทศ × Courier × ช่วงน้ำหนัก` + Overweight/Oversize/Remote (Blueprint 1.13) |
| เลขที่เอกสาร | มาจาก **Running No Series** (1.7) เท่านั้น — ห้าม generate เอง |
| แก้หลังออก AWB | Scan Out แล้ว → แจ้ง Courier · ยังไม่ Scan Out + ไม่กระทบราคา → ยกเลิก AWB สร้างใหม่ · กระทบราคา → ยกเลิก AWB + CN/DN + Supervisor แก้ราคา |
| พาเลทเรือ | 1 Box อยู่ได้ Pallet เดียว · ปิดรอบเรือได้เมื่อสแกน Box ครบทุก Shipment |
| Exchange Rate | แปลงสกุลเงินจาก master (1.12) เท่านั้น |
| สองภาษา | ทุก label มีคู่ ไทย/EN |

## Integrations

| ระบบ | ใช้ทำอะไร |
|------|-----------|
| Courier API | สร้าง/ยกเลิก AWB, Interface, tracking — ต้อง **idempotent** |
| D365 BC | sync เอกสาร/สถานะ (ตั้งค่าที่ Blueprint 1.17) |
| CarTrack | export งานเข้ารับให้คนขับ + เส้นทาง |

## เอกสาร & Dashboard

- เอกสาร A4: `DOC01` สรุปรอบเรือ · `DOC02` Invoice · `DOC03` CN/DN
- พิมพ์จากหน้าจอ: ITEM LIST · Packing List (barcode) · Box Barcode label · Invoice/Receipt (VAT + เลขบัญชี)
- Dashboard: `D01` ภาพรวม · `D02` Order Summary · `D03` ค่าใช้จ่ายรายวัน/เดือน · `D04` ค่าใช้จ่ายตามประเภท · `D05` AIR รายวันแยกสาขา · `D06` รายงานสินค้า · `D07` KPI พนักงาน

---

## Doc Management Rules

- `docs/timeline-docs.md` = สารบัญของทุกไฟล์ใน `docs/`
- ทุกไฟล์ .md ใน `docs/` ต้องมี `<!-- Created: YYYY-MM-DD | Updated: YYYY-MM-DD -->` บรรทัดแรก
- เมื่อสร้าง/แก้ไขไฟล์ใน `docs/` → อัพเดท `docs/timeline-docs.md` ด้วยเสมอ
- Status labels: `Active` | `Final` | `Draft` | `Pending` | `Superseded` | `Research`
- ชื่อไฟล์: `{topic}.md` หรือ `{topic}-{subtopic}.md` — สื่อความหมาย กระชับ
- ไฟล์แก้หลายรอบ → ใช้ version tag (`Draft v4`) หรือ append changelog ด้านล่าง
- **ห้ามอ้างอิง `_archive-thaibaan/` เป็นข้อมูล domain** — เป็นของโปรเจคอื่น

---

## Bug → Test Workflow

> เมื่อพบ bug หรือแก้ไข bug ต้องทำตามขั้นตอนนี้เสมอ

1. **เจอ bug → เช็ค test ก่อน** — ดูว่า test ที่มีอยู่ครอบคลุม bug นี้หรือไม่
2. **ถ้า test ไม่ครอบคลุม → เพิ่ม/อัพเดท test ให้จับ bug ได้** (assert ค่าที่เกี่ยวข้องให้ครบ)
3. **แก้ bug แล้ว → run test ยืนยันว่าผ่าน**
4. **commit ต้องมีทั้ง fix + test update** — ไม่ commit fix โดยไม่อัพเดท test

**หลักการ:** assert **ทุก field ที่ควรเปลี่ยน** ไม่ใช่แค่ field หลัก
เช่น ยกเลิก AWB แล้ว — นอกจาก `status` ต้องเช็คด้วยว่า เลข AWB, ค่าขนส่งที่ผูกไว้ และสถานะ interface ถูกล้าง/ย้อนครบ

---

## AI Guidelines for All Agents

1. **อ่าน `team-memory.md` + `.claude/ARCHITECTURE.md` ก่อนตอบทุก prompt**
2. **ถ้าต้องการข้อมูลเพิ่ม ให้ถาม human แทนที่จะเดา** — โดยเฉพาะ domain rule ที่ไม่มีใน Blueprint
3. **ข้อมูล domain อ้างจาก Blueprint เท่านั้น** — mockup ใช้ยืนยัน UI/flow ได้ แต่ Blueprint ชนะเสมอ
4. **ทุก commit ใช้ conventional commit** — ตาม mapping ด้านล่าง

   | Commit Prefix | CHANGELOG Section | เมื่อไหร่ใช้ | SemVer Bump |
   |---|---|---|---|
   | `feat:` / `feat(scope):` | **Added** | เพิ่มฟีเจอร์ใหม่ | MINOR |
   | `fix:` / `fix(scope):` | **Fixed** | แก้ bug | PATCH |
   | `refactor:` | **Changed** | ปรับโครงสร้างโค้ด ไม่เปลี่ยน behavior | PATCH |
   | `perf:` | **Changed** | ปรับปรุง performance | PATCH |
   | `docs:` | **Changed** | แก้เอกสาร (เฉพาะ user-facing) | PATCH |
   | `test:` | *Skip* | เพิ่ม/แก้ test | — |
   | `chore:` / `ci:` / `style:` | *Skip* | งาน maintenance, CI, formatting | — |
   | `BREAKING CHANGE:` (ใน body) หรือ `feat!:` | **Breaking Changes** | เปลี่ยน API/behavior ที่ไม่ backward compatible | MAJOR |

   **Format**: `prefix(scope): summary` — scope optional, summary ขึ้นต้นตัวเล็ก, ไม่มี `.` ปิดท้าย
5. **ถ้า context ยาวเกิน ให้สรุปและขอ human สรุปใหม่**
6. **ระบุ focus path ใน agent prompt** — Docs → repo นี้, Frontend → `../frontend`, Backend → `../LogisticManagement-api`
7. **อัปเดท shared docs ใน `docs/` ก่อน broadcast ข้าม repo**
8. **ไม่แก้ไฟล์นอก focus path ของตัวเอง** ยกเว้น shared docs
9. **Component / service < 300 lines** — split ถ้าเกิน
10. **สร้าง/แก้ไฟล์ใน `docs/` → อัพเดท `docs/timeline-docs.md` ด้วยเสมอ**
11. **เจอ bug → เช็ค test → แก้ + อัพเดท test → commit ด้วยกัน**
12. **สิทธิ์อ่านจาก Permission Matrix เสมอ** และ **ทุก label มีคู่ ไทย/EN**

---

## Open Questions

- [ ] Blueprint ใหม่ — เสร็จเมื่อไหร่ / ขอบเขตเหมือนเดิมไหม
- [ ] backend repo — สร้างที่ `../LogisticManagement-api` หรือที่อื่น
- [ ] frontend repo — สร้างที่ `../frontend` เมื่อไหร่
- [ ] endpoint + auth ของ Courier API แต่ละราย
- [ ] รูปแบบ payload ที่ D365 BC รับ
- [ ] deployment target (server/cloud) และ environment (dev/staging/prod)
