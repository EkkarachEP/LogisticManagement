# Review Proposal

Review proposal ใน `docs/inbox/proposals/` แล้ว approve/reject/defer และสร้าง Backlog task

> proposal มาจากการ review เอง หรือจาก background agent

## Input

`$ARGUMENTS` = ชื่อไฟล์ proposal (e.g. "2026-03-20-database-table-bloat")
ถ้าไม่ระบุ → แสดงรายการ proposals ที่รอ review ทั้งหมด

## Steps

### 1. แสดง proposals ที่รอ review (ถ้าไม่ระบุ arguments)

```bash
ls docs/inbox/proposals/
```

แสดงพร้อม severity และ age:
```bash
for f in docs/inbox/proposals/*.md; do
  echo "$(stat -f '%Sm' -t '%Y-%m-%d' $f) | $(grep 'severity:' $f | head -1) | $(basename $f)"
done
```

⏸️ ถาม user ว่าต้องการ review ไฟล์ไหน

### 2. อ่าน proposal

แสดงเนื้อหาทั้งหมดของ:
```
docs/inbox/proposals/{filename}.md
```

สรุปสั้นๆ:
- **Severity**: [critical/warning/suggestion]
- **Area**: [security/performance/database/...]
- **ปัญหา**: [1 บรรทัด]
- **วิธีแก้**: [1 บรรทัด]
- **Created by**: [agent name]

⏸️ **หยุดรอ user ตัดสินใจ:**
```
approve   → สร้าง Backlog task + archive
reject    → archive เท่านั้น (ไม่สร้าง task)
defer     → archive เท่านั้น (ไม่สร้าง task)
```

### 3a. ถ้า approve

**เพิ่ม Resolution Log ต่อท้ายไฟล์:**
```markdown
---

## Resolution Log

| Field | Value |
|---|---|
| Resolved date | YYYY-MM-DD |
| Resolved by | human |
| Status | done |
| Action taken | สร้าง Backlog task [LGM-X] |
| Notes | - |
```

**ย้ายไป archive:**
```bash
mv docs/inbox/proposals/{filename}.md \
   docs/inbox/archive/
```

**สร้าง Backlog task จาก proposal content:**

Priority mapping:
| Severity | Priority |
|---|---|
| critical | high |
| warning | medium |
| suggestion | low |

Label mapping:
| Area | Label |
|---|---|
| security | security |
| performance / scalability / concurrency | performance |
| database | database |
| convention | convention |
| agent-instructions | chore |

```bash
backlog task create "{title จาก proposal}" \
  --priority [mapped priority] \
  --labels [mapped label] \
  --ac "{AC จาก ## วิธีแก้ที่แนะนำ}" \
  --note "จาก proposal: docs/inbox/archive/{filename}.md"
```

### 3b. ถ้า reject

เพิ่ม Resolution Log:
```markdown
---

## Resolution Log

| Field | Value |
|---|---|
| Resolved date | YYYY-MM-DD |
| Resolved by | human |
| Status | rejected |
| Action taken | - |
| Notes | [เหตุผลที่ reject — ถาม user] |
```

```bash
mv docs/inbox/proposals/{filename}.md \
   docs/inbox/archive/
```

### 3c. ถ้า defer

เพิ่ม Resolution Log:
```markdown
---

## Resolution Log

| Field | Value |
|---|---|
| Resolved date | YYYY-MM-DD |
| Resolved by | human |
| Status | deferred |
| Action taken | - |
| Notes | [เหตุผลที่ defer + target date ถ้ามี — ถาม user] |
```

```bash
mv docs/inbox/proposals/{filename}.md \
   docs/inbox/archive/
```

### 4. Summary

แสดง:
- ไฟล์ที่ archive แล้ว
- Backlog task ID + title (ถ้า approve)
- Pending proposals ที่เหลือ: `ls docs/inbox/proposals/ | wc -l` รายการ
