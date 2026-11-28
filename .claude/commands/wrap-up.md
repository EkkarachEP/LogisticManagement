End-of-session wrap-up for LogisticManagement docs repo.

## 1. Files Changed — สรุปสั้นๆ

Check git status:
- `git -C C:/AIPrj/LogisticManagement status --short`

- `git -C ../LogisticManagement-api status --short` (backend)

> เมื่อ clone frontend แล้ว ให้เพิ่ม `git -C ../frontend status --short`

List each changed/added file with **one-line summary** of what changed and why.

## 2. Backlog Sync

ตรวจ tasks ที่ทำในรอบนี้:

```bash
backlog task list --status "In Progress"
```

- ถ้า AC ครบแล้ว → mark Done:
  `backlog task edit LGM-X --status Done`
- ถ้ายังค้าง → note ไว้ใน handoff.md (Step 8)
- ถ้าพบ issue ใหม่ระหว่าง session → สร้าง task:
  `backlog task create "{issue}" --labels bug --priority [high|medium]`

## 3. Decisions Made — บันทึกสิ่งสำคัญ

List any architecture decisions, convention changes, or important choices made this session.
If significant → propose adding to relevant module:
- Architecture → `.claude/ARCHITECTURE.md`
- Conventions → `.claude/CONVENTIONS.md`
- Workflows → `.claude/WORKFLOWS.md`

Ask me before writing to CLAUDE.md files.

## 4. Corrections & Learned Rules

If I corrected you during this session:
- List each correction
- Propose a rule for CLAUDE.md Learned Rules (one line each)
- Ask: "Should I add these to CLAUDE.md?"

## 5. .memory/ Updates — วิเคราะห์แล้วเสนอ

<CRITICAL>
ห้ามข้าม step นี้ — ถ้าไม่เขียน .memory/ ความรู้จาก session นี้จะหายไป
ถ้า user corrected Claude แม้แต่ครั้งเดียว → ต้องมี learnings entry เสมอ
</CRITICAL>

**ขั้นตอน (ห้ามข้าม):**

1. **อ่าน** `.memory/` ที่มีอยู่:
   - `ls .memory/learnings/` → วันนี้มีไฟล์หรือยัง
   - `ls .memory/decisions/` → มี decision ที่เกี่ยวข้องหรือยัง
   - `ls .memory/patterns/` → มี pattern ที่ซ้ำหรือยัง
   - `ls .memory/incidents/` → มี incident ที่เกี่ยวข้องหรือยัง

2. **วิเคราะห์** session นี้ แล้วเสนอรายการ:

   **Learnings** (`.memory/learnings/YYYY-MM-DD.md`):
   - สิ่งที่เรียนรู้วันนี้ — bug root cause, gotchas, ข้อค้นพบ
   - ถ้าวันนี้มีไฟล์อยู่แล้ว → append ไม่ใช่ overwrite

   **Decisions** (`.memory/decisions/{topic}.md`):
   - Architecture decisions ที่ส่งผลกับ code ในอนาคต
   - Convention changes ที่ทุก session ต้องรู้

   **Patterns** (`.memory/patterns/{topic}.md`):
   - Reusable patterns ที่ใช้ซ้ำได้
   - อัปเดต pattern เดิมถ้ามีข้อมูลใหม่

   **Incidents** (`.memory/incidents/YYYY-MM-{topic}.md`):
   - Bug / incident สำคัญที่ต้องไม่เกิดซ้ำ

3. **แสดงรายการ** ทั้งหมดที่จะเพิ่ม/อัปเดต ให้ user review
4. **ถาม**: "เพิ่มทั้งหมดนี้เลยไหม?"
5. **เขียน** หลัง user approve เท่านั้น

## 6. Docs Sync Check

ตรวจว่า docs/ ที่แก้ในรอบนี้:
- `docs/timeline-docs.md` up to date ไหม
- Date header (`<!-- Created / Updated -->`) ของไฟล์ที่แก้ อัปเดตแล้วไหม

## 7. Unfinished Work

List tasks ที่ยังไม่เสร็จ:
- Done vs remaining
- Complexity: small (< 30 min) / medium (1-2 hr) / large (half day+)
- Blockers หรือ dependencies

## 8. Handoff

เขียน `.claude/handoff.md`:

```
## Session Handoff — {today's date}

### Continue from
{2-3 sentences: งานที่ทำและ state ปัจจุบัน}

### Active Backlog Tasks
{LGM-X: title — In Progress / ค้างอยู่}

### Next steps
{Numbered list เรียงตาม priority}

### Watch out for
{Gotchas, edge cases, context ที่ session ถัดไปต้องรู้}

### Related files
{Key files ที่ session ถัดไปควรอ่านก่อน}
```

Overwrite handoff.md ทุกครั้ง — เก็บแค่ session ล่าสุด

## Output format

ตอบเป็นภาษาไทย สรุปกระชับ ใช้ bullet points
ถ้าไม่มีอะไรใน section นั้น → บอก "ไม่มี" แล้วข้ามไป
