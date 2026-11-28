# Bug Report

สร้าง bug report document ใน `docs/bugs/` ตาม standard structure และสร้าง Backlog task

## Input

`$ARGUMENTS` = ชื่อ bug หรือคำอธิบายสั้นๆ (e.g. "ดึงค่าขนส่งผิดช่วงน้ำหนัก", "Interface AWB ไป Courier ค้าง")

## Steps

### 1. Generate filename

แปลง arguments เป็น kebab-case filename: `docs/bugs/{topic}.md`
ถ้า arguments ว่าง → ถามชื่อ bug ก่อน

### 2. Research

ก่อนเขียน ต้องค้นหาข้อมูลจาก codebase:
- ค้นหาไฟล์ที่เกี่ยวข้องใน `../LogisticManagement-api/` (และ `../frontend/` เมื่อ clone แล้ว) + Blueprint ส่วนที่เกี่ยวข้อง
- อ่าน `.claude/ARCHITECTURE.md` + Blueprint (`docs/requirement/BLUEPRINT.pdf`) ส่วนที่เกี่ยวข้อง
- ดู git log สำหรับ commits ที่เกี่ยวข้อง

### 3. Write document

สร้างไฟล์ตาม template นี้:

```markdown
<!-- Created: YYYY-MM-DD | Updated: YYYY-MM-DD -->
<!-- Status: Active -->
# Bug Report: {Title}

## Summary
สรุปปัญหาใน 1-2 ประโยค

## Symptoms
- อาการที่ user เห็น
- Error message (ถ้ามี)
- สถานการณ์ที่ reproduce ได้

## Root Cause
วิเคราะห์สาเหตุ — เช่น race condition, SQL logic error, state machine violation

## Affected Code
| File | Issue |
|------|-------|
| `path/to/file.ts` | คำอธิบายปัญหาในไฟล์นี้ |

## Fix
### SQL Fix (ถ้ามี)
```sql
-- Migration or query fix
```

### Code Fix (ถ้ามี)
อธิบาย approach การแก้ไข

## Edge Cases
- กรณีพิเศษที่ต้องระวัง
- Side effects ที่อาจเกิด

## Test Coverage
- [ ] E2E test ที่ต้องเพิ่ม/แก้
- [ ] Unit test (ถ้าจำเป็น)

## Timeline
| Date | Action |
|------|--------|
| YYYY-MM-DD | Bug reported |
```

### 4. Update timeline-docs

เพิ่มไฟล์ใหม่ใน `docs/timeline-docs.md` ในหมวด Bugs

### 5. Create Backlog Task

หลังเขียน bug doc เสร็จ → สร้าง Backlog task ทันที:

```bash
backlog task create "{Bug title}" \
  --priority [critical|high|medium] \
  --labels bug \
  --ac "{Acceptance criteria หลักจาก bug doc}" \
  --ac "E2E test ครอบคลุม case นี้" \
  --note "Bug doc: docs/bugs/{topic}.md"
```

**Priority mapping:**
| Impact | Priority |
|---|---|
| Data loss / financial (duplicate charge, double-booking) | critical |
| User-facing broken flow (checkout, payment, login) | high |
| Minor / cosmetic / edge case | medium |

หลังสร้าง task → แสดง task ID (เช่น LGM-X) ให้ user รู้

### 6. Summary

แสดง:
- Path ของ bug doc ที่สร้าง
- Backlog task ID + priority
- Root cause สั้นๆ
- Next step: "approve LGM-X แล้ว move to In Progress เพื่อเริ่ม fix"
