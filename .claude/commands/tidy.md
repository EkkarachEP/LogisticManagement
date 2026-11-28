Tidy up — ตรวจสอบและจัดระเบียบ backlog + proposals + commit

## Instructions

### Step 1: ตรวจ Backlog Tasks — Done อยู่ผิดที่

สแกนทุกไฟล์ใน `backlog/tasks/` → อ่าน frontmatter `status:`

- ถ้า `status: Done` → ย้ายไป `backlog/completed/`
  ```bash
  git mv "backlog/tasks/{filename}" "backlog/completed/{filename}"
  ```
- แสดงผลเป็นตาราง:

```
### Backlog Tasks Cleanup
| File | Status | Action |
|------|--------|--------|
| lgm-X - title.md | Done | → ย้ายไป completed/ |
| lgm-Y - title.md | To Do | ✓ อยู่ถูกที่ |
```

### Step 2: ตรวจ Proposals — linked task Done แล้ว

สแกนทุกไฟล์ใน `docs/inbox/proposals/` → อ่าน frontmatter `backlog_task:`

- ถ้า `backlog_task` มีค่า → ตรวจ status ของ task นั้น (อ่านจาก backlog task file)
- ถ้า linked task มี `status: Done` → ย้าย proposal ไป `docs/inbox/archive/`
  ```bash
  git mv "docs/inbox/proposals/{filename}" "docs/inbox/archive/{filename}"
  ```
- ถ้า proposal ไม่มี `backlog_task` → ข้าม (ยังเป็น pending proposal)
- แสดงผลเป็นตาราง:

```
### Proposals Cleanup
| Proposal | Linked Task | Task Status | Action |
|----------|-------------|-------------|--------|
| 2026-03-20-performance-xxx.md | LGM-2 | Done | → ย้ายไป archive/ |
| 2026-03-20-security-xxx.md | - | - | ✓ ยังไม่มี task |
```

### Step 3: ตรวจ Tasks ค้าง In Progress นานเกินไป

สแกนทุกไฟล์ใน `backlog/tasks/` ที่มี `status: In Progress`
→ อ่าน `updated_date` หรือ `created_date` จาก frontmatter
→ ถ้าเกิน 7 วันจากวันนี้ → แจ้งเตือน

```
### Stale In Progress Tasks
| Task | Status | Last Updated | Days Ago | ⚠️ |
|------|--------|-------------|----------|-----|
| LGM-5 | In Progress | 2026-03-19 | 7 | อาจ block หรือลืม — ควร review |
```

ถ้าไม่มี task ค้าง → แสดง "✓ ไม่มี task ค้างเกิน 7 วัน"

### Step 4: ตรวจ Proposals เก่าที่ยังไม่มี Backlog Task

สแกนทุกไฟล์ใน `docs/inbox/proposals/` ที่ **ไม่มี** `backlog_task:` (หรือมีแต่เป็นค่าว่าง)
→ อ่าน `date:` จาก frontmatter
→ ถ้าเกิน 7 วันจากวันนี้ → แจ้งเตือนว่าควร review หรือ reject

```
### Unreviewed Proposals (>7 days)
| Proposal | Created | Days Ago | Action |
|----------|---------|----------|--------|
| 2026-03-20-security-xxx.md | 2026-03-20 | 6 | ⚠️ ควร /review-proposal หรือ reject |
```

ถ้าไม่มี → แสดง "✓ ไม่มี proposal ค้างเกิน 7 วัน"

### Step 5: ตรวจ Handoff ว่า Stale ไหม

อ่าน `.claude/handoff.md` → ดู task IDs ที่ mention (เช่น LGM-2, LGM-5)
→ ตรวจ status ของแต่ละ task
→ ถ้า task ที่ mention มี `status: Done` แต่ handoff ยังบอกว่าค้าง/ต้องทำต่อ → แจ้งเตือน

```
### Handoff Freshness
| Mentioned Task | Current Status | Handoff Says | ⚠️ |
|---------------|---------------|-------------|-----|
| LGM-2 | Done | "รอ merge" | ❌ Stale — handoff outdated |
| LGM-5 | In Progress | "verify บน Railway" | ✓ ยังถูกต้อง |
```

ถ้า stale → แนะนำให้ update handoff ด้วย `/wrap-up` หรือแก้มือ

### Step 6: แสดง Git Branch ปัจจุบัน

```bash
cd C:/AIPrj/LogisticManagement && git branch --show-current
```

> ตรวจ `../LogisticManagement-api` ด้วย (`git -C ../LogisticManagement-api branch --show-current`) · เมื่อ clone frontend แล้วให้เพิ่ม `../frontend`

```
### Current Git Branches
| Repo | Branch |
|------|--------|
| LogisticManagement | main |
```

### Step 7: สรุป + แนะนำ Commit

หลังย้ายไฟล์เสร็จ (หรือถ้าไม่มีอะไรต้องย้าย) → ตรวจ git status ของ repo นี้:

```bash
cd C:/AIPrj/LogisticManagement && git status --short
```

ถ้ามี changes → แนะนำ commit message:

```
### Recommended Commit
จากการเปลี่ยนแปลงทั้งหมด (ทั้งที่ tidy ย้าย + changes อื่นที่ค้าง) แนะนำ:

git add [specific files]
git commit -m "docs: tidy — move done tasks + archived proposals"
git push
```

⏸️ หยุดรอ user confirm ก่อน commit + push
