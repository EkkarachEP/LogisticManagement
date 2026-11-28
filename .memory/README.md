# .memory/ — Persistent Project Memory

> Claude + Background Agents อ่าน memory นี้เพื่อเรียนรู้จาก session ก่อนๆ

## Structure

| Folder | เก็บอะไร | ตัวอย่างชื่อไฟล์ |
|--------|----------|-----------------|
| `learnings/` | สิ่งที่เรียนรู้ต่อวัน — gotchas, tips, corrections | `2026-09-18.md` |
| `decisions/` | ทำไมเลือก pattern นี้ (ADR-lite) | `freight-rate-lookup-strategy.md` |
| `patterns/` | reusable patterns ที่ใช้บ่อย | `idempotent-external-call.md` |
| `incidents/` | postmortem เมื่อเกิดปัญหา | `2026-09-18-awb-duplicate.md` |

## Rules

- ไฟล์ใน `learnings/` ใช้ชื่อวันที่ `YYYY-MM-DD.md` — append ถ้าวันเดียวกัน
- ไฟล์ใน `decisions/` ใช้ชื่อ topic — ต้องมี Context, Decision, Why, Trade-offs
- ไฟล์ใน `patterns/` ใช้ชื่อ pattern — ต้องมี When to use, Example, Gotchas
- ไฟล์ใน `incidents/` ใช้ `YYYY-MM-DD-{topic}.md` — ต้องมี Timeline, Root Cause, Fix, Prevention

## vs CLAUDE.md

- **CLAUDE.md** = กฎสั้นๆ ที่ Claude โหลดอัตโนมัติทุก session (Learned Rules)
- **.memory/** = ละเอียด ไม่จำกัดขนาด, อ่านเมื่อ relevant
- เมื่อ pattern ใน `.memory/` ถูกใช้บ่อย → สรุป 1 บรรทัดขึ้นไปที่ `CLAUDE.md` → Learned Rules
