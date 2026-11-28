Context loader — อ่าน memory + state ก่อนเริ่มงาน

Focus: $ARGUMENTS

## Instructions

### Step 1: Load Memory
อ่านไฟล์ต่อไปนี้ (skip ถ้าไม่มี):
1. `.claude/handoff.md` — **อ่านก่อนเลย** ดูว่า session ก่อนทำอะไรค้าง
2. `.memory/learnings/` — ล่าสุด 3 ไฟล์
3. `.memory/decisions/` — ทุกไฟล์ (scan ชื่อ, อ่านเฉพาะที่เกี่ยวกับ focus)
4. `.memory/patterns/` — ทุกไฟล์ (scan ชื่อ, อ่านเฉพาะที่เกี่ยวกับ focus)
5. `.memory/incidents/` — ทุกไฟล์ (scan ชื่อ, อ่านเฉพาะที่เกี่ยวกับ focus)

### Step 2: Load Current State
1. `git status` + `git -C ../LogisticManagement-api status --short` — ดู uncommitted changes ทั้ง docs และ backend
2. `git log --oneline -5` (ทั้ง 2 repo) — ดู recent commits
3. `backlog task list --status "In Progress"` — ดูงานที่กำลังทำอยู่
4. อ่าน source files ที่เกี่ยวกับ focus — backend: `../LogisticManagement-api` (เริ่มจาก `CLAUDE.md` + `docs/schema/`) · frontend: ยังไม่มี

### Step 3: Output Context Brief

สรุปเป็น format นี้:

```
## Context Brief: [focus]

### Relevant Memory
- **Decisions**: [list decisions ที่เกี่ยว]
- **Patterns**: [list patterns ที่ต้องใช้]
- **Past Incidents**: [list incidents ที่เกี่ยว — ระวังซ้ำ]
- **Recent Learnings**: [สิ่งที่เรียนรู้ล่าสุดที่เกี่ยว]

### Current State
- **Branch**: [current branch]
- **Uncommitted**: [มี/ไม่มี + สรุป]
- **Recent Work**: [5 commits ล่าสุด]
- **Active Backlog Tasks**: [LGM-X: title — หรือ "ไม่มี"]

### Key Files
- [list ไฟล์ที่เกี่ยวกับ focus + หน้าที่]

### Risks & Gotchas
- [จาก patterns + incidents ที่ต้องระวัง]

### Confidence Score
- Context: [0-100]
- Requirements: [0-100]
- Risk: [0-100]
→ [GO / NEED MORE CONTEXT]
```

### Step 4: ถ้า Context Score < 70 — เพิ่ม Context ก่อน

ก่อน implement ให้เพิ่ม context ด้วย:

- อ่าน Blueprint ส่วนที่เกี่ยวข้อง — `docs/requirement/BLUEPRINT.pdf`
  (ใช้ `python3 -c "import fitz; ..."` ดึงเฉพาะหน้าที่ต้องการ ดูเลขหน้าจาก `.claude/ARCHITECTURE.md`)
- เทียบกับ mockup — `docs/requirement/mockup 1.zip` (`unzip -p` อ่านได้โดยไม่ต้องแตกไฟล์)
- ใช้ Explore agent สแกน pattern ที่ยังไม่รู้จักใน repo code
- อ่าน `.claude/ARCHITECTURE.md` + `team-memory.md`

แล้ว re-score confidence ก่อนดำเนินการต่อ

### Step 5: แนะนำ Implementation Approach

เมื่อ Confidence >= 70 (GO) → ประเมิน task size แล้วแนะนำ approach:

| เงื่อนไข | Approach | ทำอะไร |
|----------|----------|--------|
| แก้ 1-2 ไฟล์, pattern ชัด, ไม่มี design decision | **Implement ตรง** | แก้เลย → `/review` → commit |
| แก้ 3-5 ไฟล์, มี logic change แต่ scope ชัด | **Brainstorm สั้น** | `Superpowers:brainstorming` (quick) → implement → `/review` |
| แก้ >5 ไฟล์, cross-repo, risk สูง, หรือมี design choice | **Full Superpowers** | `brainstorming` → `writing-plans` → `subagent-driven-development` → `/review` |

ใน Context Brief output เพิ่มบรรทัด:

```
### Recommended Approach
→ [Implement ตรง / Brainstorm สั้น / Full Superpowers] — เหตุผล: [1 บรรทัด]
```

⏸️ หยุดรอ user — ถามว่า "พร้อม implement หรือต้อง gather context เพิ่ม?"
