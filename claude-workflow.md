# Claude Code Workflow — LogisticManagement

> โครง workflow นี้ยกมาจากโปรเจคก่อนหน้าแล้วปรับให้ตรงกับ LogisticManagement
>
> **สถานะเครื่องมือ (28 พ.ย. 2026):**
> | เครื่องมือ | สถานะ | ต้องทำอะไร |
> |---|---|---|
> | Slash commands ใน `.claude/commands/` | ✅ พร้อมใช้ | — |
> | Skills ใน `.claude/skills/` | ✅ พร้อมใช้ | — |
> | `backlog` CLI | ❌ ยังไม่ติดตั้ง | `npm i -g backlog.md` |

> | Superpowers / understand-anything | ❌ ไม่ได้ติดตั้งบนเครื่องนี้ | ใช้ plan mode + Explore agent แทน |

## Quick Reference

```
เช้า: backlog board
         │
    มี task ใหม่?
    (จาก bug / feature / enchantment / proposal)
         │
      lgmdev
         │
    /ccc [focus]  →  Context Brief + Confidence Score
                           │
               ┌───────────┴───────────┐
               │                       │
          Score >= 70             Score < 70
          GO                      อ่าน Blueprint / mockup
               │                  ใช้ Explore agent
               │                  re-score → GO
               │
    backlog task edit LGM-X --status "In Progress"
               │
    ┌──────────┴──────────┐
    │                     │
Task เล็ก             Task ใหญ่
(1-2 ไฟล์)           (>3 ไฟล์ / risk สูง)
implement ตรง        plan mode → design + plan
    │                     │
    │               approve → implement
    │                     │
    └──────────┬──────────┘
               │
    code review (general)
    /review [focus]     ← project-specific
               │
    backlog task edit LGM-X --status "Done"
               │
          /wrap-up
```

---

## Commands ที่ใช้

| Command | เมื่อไหร่ | ทำอะไร |
|---------|----------|--------|
| `/ccc [focus]` | เริ่มงานทุกครั้ง | Load memory + git state + Backlog In Progress → Confidence Score |
| `/review-proposal [filename]` | มี proposal ใน `docs/inbox/proposals/` | Review + approve/reject/defer + สร้าง Backlog task |
| `/bug-report [name]` | พบ bug | สร้าง bug doc ใน `docs/bugs/` + Backlog task พร้อม priority |
| `/pre-refactor [scope]` | ก่อน refactor ใหญ่ | Snapshot behavior + checklist + Backlog task |
| `/review [focus]` | หลัง code เสร็จ | Checklist เฉพาะโปรเจค (order flow, ค่าขนส่ง, AWB, permission, เอกสาร) |
| `/presentation [feature]` | นำเสนอผู้บริหาร | สร้าง PDF presentation |
| `/tidy` | ทุกสัปดาห์ | Backlog hygiene — ย้าย Done, archive proposals, เช็คงานค้าง |
| `/wrap-up` | จบ session ทุกครั้ง | Git summary + Backlog sync + `.memory/` + `handoff.md` |
| `/insights [ช่วงเวลา]` | ทุกสัปดาห์ | วิเคราะห์ patterns + recommendations |

## วิธีเพิ่ม Context (แทน understand-anything)

| สถานการณ์ | ทำอะไร |
|---|---|
| ไม่รู้ requirement ของ flow นี้ | อ่าน Blueprint หน้าที่เกี่ยวข้อง (เลขหน้าอยู่ใน `.claude/ARCHITECTURE.md`) |
| ไม่รู้ว่าหน้าจอควรหน้าตายังไง | เปิด mockup — `unzip -p "docs/requirement/mockup 1.zip" mockup/js/views-core.js` |
| ไม่รู้ว่า code อยู่ตรงไหน | ใช้ Explore agent สแกน repo |
| อยากเข้าใจ domain ก่อนออกแบบ | โหลด skill `shipment-flow` หรือ `master-data` |

**ดึงข้อความจาก Blueprint เฉพาะหน้าที่ต้องการ:**
```bash
python3 -c "
import fitz
d = fitz.open('docs/requirement/BLUEPRINT.pdf')
for p in range(39, 44):          # หน้า 40-44 (index เริ่ม 0)
    print(d[p].get_text())
"
```

---

## 4 Input Channels

### 1. Proposal (จาก review / background agent)
```
เขียน proposal ลง docs/inbox/proposals/
    ↓
/review-proposal → approve/reject/defer
    ↓
approve → ย้ายไป archive/ + สร้าง Backlog task → In Progress → implement
```

### 2. Bug Report (Manual)
```
พบ bug
    ↓
/bug-report "ชื่อ bug"
    ↓
สร้าง docs/bugs/{topic}.md + LGM-X
    ↓
approve → In Progress → implement → /review → Done
```

### 3. Feature Request (Manual)
```
ต้องการ feature ใหม่
    ↓
/ccc "feature name"
    ↓
อ่าน Blueprint ส่วนที่เกี่ยวข้อง → plan mode → design doc
    ↓
(ถ้าต้องนำเสนอ) /presentation → ผู้บริหาร approve
    ↓
backlog task create → In Progress
    ↓
plan → approve → implement
    ↓
/review → Done
```

### 4. Enchantment (Manual) — ปรับพฤติกรรมที่มีอยู่ให้ดีขึ้น
```
อยากเปลี่ยน behavior ที่ไม่ได้ผิด แต่ทำได้ดีกว่า
    ↓
/ccc "enchantment: [topic]"
    ↓
เข้าใจ behavior ปัจจุบันก่อน (Blueprint + code + mockup)
    ↓
plan mode → scope + approach
    ↓
backlog task create --labels enchantment
    ↓
/pre-refactor → snapshot → plan → approve
    ↓
implement → /review → Done
```

**ความต่างจาก bug/feature:**

| | Bug | Feature | Enchantment |
|---|---|---|---|
| สิ่งที่มีอยู่ | พัง | ไม่มี | มี แต่ทำได้ดีกว่า |
| urgency | สูง | ขึ้นกับ business | ต่ำ-กลาง |
| risk | ต้อง fix | สร้างใหม่ | เปลี่ยน behavior เดิม |
| ต้อง snapshot | ไม่จำเป็น | ไม่จำเป็น | **ควรทำ** (`/pre-refactor`) |

---

## Data Flow — Commands อ่าน/เขียนอะไร

```
/wrap-up ──writes──→ .claude/handoff.md    ──reads──→ /ccc
    │                backlog task Done                  │
    │                                                   │
    │──writes──→ .memory/learnings/    ←──reads─────────│
    │──writes──→ .memory/decisions/    ←──reads─────────│
    │──writes──→ .memory/patterns/     ←──reads─────────│
    │──writes──→ .memory/incidents/    ←──reads─────────│
    │                                                   │
    │         Backlog tasks ──reads──→ /ccc (In Progress)
    │         .memory/patterns+incidents ──reads──→ /review
    │                                                   │
    └──── feedback loop: จบ session → เริ่ม session ─────┘

docs/inbox/proposals/ ──reads──→ /review-proposal → archive/ + Backlog task
docs/requirement/     ──reads──→ ทุก command ที่ต้องรู้ domain
```

---

## Full Flow Examples

### Flow 1: Bug ที่รู้ root cause แล้ว (task เล็ก)

```
สถานการณ์: ดึงค่าขนส่งของพัสดุ 5.00 kg ได้ราคาของช่วง 5-10 kg
           แต่ควรได้ช่วง 0-5 kg (boundary คิดผิดฝั่ง)
```

```bash
lgmdev
/ccc "bug: freight rate weight boundary"

/bug-report "ดึงค่าขนส่งผิดช่วงน้ำหนักที่ค่าขอบ"
# → root cause: ใช้ weight >= min && weight >= max แทน <= max
# → สร้าง LGM-X priority high

backlog task edit LGM-X --status "In Progress"

"Fix LGM-X: แก้เงื่อนไขช่วงน้ำหนักให้เป็น min < w <= max
 เพิ่ม test ครอบค่าขอบ 0, 0.5, 1, 5, 5.01, 10"

/review "LGM-X freight rate boundary"

backlog task edit LGM-X --status "Done"
/wrap-up
# → บันทึก .memory/incidents/
```

---

### Flow 2: Bug ที่ไม่รู้ root cause (task ใหญ่)

```
สถานการณ์: กด Interface AWB แล้วบางครั้งได้เลข AWB 2 ใบต่อ shipment เดียว
```

```bash
lgmdev
/ccc "bug: duplicate AWB on interface"
# → Context 45 → NEED MORE CONTEXT

# เพิ่ม context
# 1) อ่าน Blueprint §2.1 ขั้นตอน 6-7 (หน้า 61-64)
# 2) โหลด skill shipment-flow
# 3) Explore agent: หา code ที่เรียก courier interface

# re-score → Context 80 → GO

/bug-report "Interface AWB สร้างเลขซ้ำเมื่อกดซ้ำ/timeout"
backlog task edit LGM-X --status "In Progress"

# plan mode → design (idempotency key + สถานะ pending ก่อนยิง)
# ⏸️ approve → implement

/review "LGM-X AWB idempotency"
backlog task edit LGM-X --status "Done"
/wrap-up
```

---

### Flow 3: Proposal → review → task

```
สถานการณ์: review code แล้วพบว่า query รายการพัสดุไม่มี filter สาขา
           เขียนเป็น proposal ไว้ก่อนเพราะยังไม่ใช่งานด่วน
```

```bash
lgmdev

/review-proposal
# → แสดง list proposals ทั้งหมดพร้อม severity + age

/review-proposal 2026-09-20-performance-order-list-no-branch-filter
# → อ่าน + สรุป severity/area/ปัญหา/วิธีแก้
# ⏸️ ตัดสินใจ: approve

# → ย้ายไป archive/ + สร้าง LGM-X อัตโนมัติ

/ccc "LGM-X order list pagination + branch filter"
backlog task edit LGM-X --status "In Progress"
# implement → /review → Done
/wrap-up
```

---

### Flow 4: Feature ใหม่ (ไม่ต้องนำเสนอผู้บริหาร)

```
สถานการณ์: ต้องการหน้าคำนวณค่าส่งให้ลูกค้าลองคำนวณเองก่อนสร้าง shipment
```

```bash
lgmdev
/ccc "feature: freight calculator"

# เข้าใจกติกาก่อน
# → skill shipment-flow (dim weight, rate lookup, cost control)
# → mockup: route 'calculator' ใน views-master.js

"ต้องการหน้าคำนวณค่าส่ง — ใส่ประเทศ + ขนาด/น้ำหนัก → แสดงราคาแต่ละ courier"
# → plan mode: design
# ⏸️ approve design

backlog task create "feat: freight calculator" \
  --priority high --labels feature \
  --ac "คำนวณ dim weight และ chargeable weight ถูกตามสูตร" \
  --ac "แสดงราคาแยกตาม courier พร้อมค่าธรรมเนียมเพิ่ม" \
  --ac "มี test ครอบค่าขอบช่วงน้ำหนัก"

backlog task edit LGM-X --status "In Progress"
# → plan ⏸️ → implement

/review "LGM-X freight calculator"
backlog task edit LGM-X --status "Done"
/wrap-up
```

---

### Flow 5: Feature ใหญ่ (ต้องนำเสนอผู้บริหารก่อน)

```
สถานการณ์: ต้องการทำระบบรอบเรือ/พาเลทเต็มรูปแบบ (Blueprint §2.4)
```

```bash
lgmdev
/ccc "feature: voyage & pallet management"

# อ่าน Blueprint หน้า 82-92 ก่อน brainstorm
# → เห็นกฎ: 1 Box ต่อ 1 Pallet, ปิดรอบเรือต้องสแกนครบ

"ต้องการทำระบบรอบเรือ — สร้างรอบ, สร้างพาเลท, สแกน Box, ปิดรอบ + DOC01"
# → plan mode: design
# ⏸️ approve design

/presentation "voyage-pallet"
# → สร้าง PDF → ส่งผู้บริหาร → รอ approve

backlog task create "feat: voyage & pallet" \
  --priority high --labels feature \
  --ac "สแกน Box ซ้ำ Pallet อื่นต้องเตือนและกันไว้" \
  --ac "ปิดรอบเรือไม่ได้ถ้า Box ยังไม่ครบทุก Shipment" \
  --ac "พิมพ์ DOC01 เอกสารสรุปรอบเรือได้"

backlog task edit LGM-X --status "In Progress"
# → plan ⏸️ → implement

/review "LGM-X voyage & pallet"
backlog task edit LGM-X --status "Done"
/wrap-up
```

---

### Flow 6: Enchantment — ปรับ behavior ที่มีอยู่ให้ดีขึ้น

```
สถานการณ์: ตอนนี้กด "ดึงค่าขนส่ง" แล้วระบบเขียนทับราคาที่พนักงานแก้เองไปแล้ว
           อยากเปลี่ยนเป็นเตือนก่อนว่าจะทับราคาที่แก้ด้วยมือ
```

```bash
lgmdev
/ccc "enchantment: warn before overwriting manual freight price"

# เข้าใจ behavior ปัจจุบันก่อน
# → Blueprint §2.1 ขั้นตอน 5 + code ปัจจุบัน + mockup แท็บใบแจ้งหนี้

# → plan mode เสนอ approach:
#   A) เตือนเฉพาะเมื่อ detect ว่าเคยแก้มือ (ต้องเก็บ flag)
#   B) เตือนทุกครั้งที่กดดึงซ้ำ
#   C) แยกช่อง "ราคาที่ระบบคำนวณ" กับ "ราคาที่ใช้จริง"
# ⏸️ เลือก approach

# snapshot ก่อนแก้ เพราะเปลี่ยน behavior เดิม
/pre-refactor "freight price recalculation"
# → snapshot response shape + สร้าง LGM-X

backlog task edit LGM-X --status "In Progress"
# → plan ⏸️ → implement

/review "LGM-X freight price enchantment"
backlog task edit LGM-X --status "Done"
/wrap-up
# → บันทึก .memory/decisions/ — เหตุผลที่เลือก approach นี้
```

**จุดสำคัญของ enchantment flow:**
- เข้าใจ behavior เดิมให้ชัดก่อน propose การเปลี่ยน
- `/pre-refactor` เสมอ — snapshot ป้องกัน regression
- เสนอหลาย approach แล้วเลือก
- บันทึก `.memory/decisions/` — อธิบายทำไมถึงเลือก approach นี้

---

### Flow 7: Onboard คนใหม่

```bash
lgmdev
# 1) อ่าน CLAUDE.md + .claude/ARCHITECTURE.md + team-memory.md
# 2) เปิด mockup ดูของจริง:
#    unzip -d /tmp/lgm-mockup "docs/requirement/mockup 1.zip" && open /tmp/lgm-mockup/mockup/index.html
#    login: admin/admin, supervisor/123456, packing/123456, accounting/123456
# 3) อ่าน Blueprint §1 (master data) แล้ว §2.1 (shipment flow)
# 4) โหลด skill shipment-flow + master-data
```

---

## Task ใหญ่ vs เล็ก

| implement ตรง | ใช้ plan mode |
|---|---|
| แก้ 1-2 ไฟล์ | แตะ >3 ไฟล์ |
| Bug fix ที่รู้ root cause แล้ว | Feature/Enchantment ใหม่ |
| เพิ่ม UI component เล็ก | แก้ flow ราคา/AWB/interface (risk สูง) |
| แก้ copy/style | ไม่แน่ใจ approach |
| Pattern ซ้ำที่เคยทำ | Migration + breaking change |

---

## Tips

- `/ccc` ข้ามได้สำหรับ task เล็กมาก (แก้ typo, update copy)
- Confidence < 70 → อ่าน Blueprint หน้าที่เกี่ยวข้องก่อน อย่าเดา domain rule
- Enchantment ต้องใช้ `/pre-refactor` เสมอ — เปลี่ยน behavior เดิมมี regression risk
- ทุกอย่างที่เป็น "กฎธุรกิจ" ต้องมีที่มาจาก Blueprint — ถ้าไม่มี ให้ถาม human แล้วบันทึกลง `.memory/decisions/`
- `/review` ใช้หลัง general code review เสมอ
- `/wrap-up` สำคัญ — ถ้าไม่ทำ session ถัดไปเสียเวลา context loading ซ้ำ
