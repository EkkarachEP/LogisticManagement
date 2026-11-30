# LogisticManagement — Docs & Coordination Hub

## วิธีเริ่ม Session

```bash
cd C:/AIPrj/LogisticManagement
claude
```

alias (เพิ่มใน `~/.zshrc`):
```bash
alias lgmdev='cd C:/AIPrj/LogisticManagement && claude'
```

> ทำงานฝั่ง backend: เปิดจาก repo api ด้วย `cd ../LogisticManagement-api && claude --add-dir ../LogisticManagement`
> (ให้ใช้ CLAUDE.md + hook schema-first ของ api และยังโหลด skill `shipment-flow`/`master-data` ของ repo นี้ — ทดสอบแล้ว 2026-09-27)
> ทำงานเอกสาร/ข้าม repo จากที่นี่: `claude --add-dir ../LogisticManagement-api` (frontend: เพิ่ม `--add-dir ../frontend` เมื่อ clone แล้ว)

---

## Project Overview

ระบบ **Website Logistic** ของ Quick Transformation เชื่อมกับ **D365 BC**
ครอบคลุม: ขนส่งทางเรือ · ทางอากาศ · เข้ารับ/ฝากส่งพัสดุ · เคลม · คืนพัสดุ · ใบลดหนี้/เพิ่มหนี้

| ส่วน | Path | หน้าที่ | สถานะ |
|------|------|--------|-------|
| **Docs** | `.` | requirement, docs, backlog, memory | ✅ |
| **Backend** | `apps/api` | Node + Express + TS · เก็บข้อมูลเป็นไฟล์ JSON (ยังไม่มี DB) | ✅ v1 |
| **Frontend** | `apps/web` | React + Vite + TS · Google Maps | ✅ v1 |

> v1 (2026-11-29) = **Web App จัดเส้นทางส่งของ** — โค้ดอยู่ใน repo นี้ (npm workspaces) ไม่ได้แยก repo
> รัน: `npm install` → `npm run dev:api` + `npm run dev:web` · test: `npm test` · ดู `README.md`

**Source of truth ของ requirement:** `docs/requirement/BLUEPRINT.pdf` (Blueprint — ⏳ กำลังทำใหม่)
+ mockup / spec — ⏳ ยังไม่มี (ทำหลัง Blueprint)
รายละเอียด module/flow/business rules ทั้งหมด → `.claude/ARCHITECTURE.md`

---

## Working Rules

- ก่อน implement → อ่าน Backlog task + acceptance criteria ก่อนเสมอ
- ข้อมูล domain ต้องอ้างจาก Blueprint เท่านั้น — **ห้ามอ้าง `_archive-thaibaan/`** (เป็นของโปรเจคอื่น)
- ระบุ focus path ในทุก prompt
- Docs ใน repo นี้ → อัปเดตก่อน broadcast changes ไป repo อื่น

---

## Doc Creation Rules

ทุกครั้งที่สร้างหรือแก้ไฟล์ใน `docs/` ต้องทำ 2 อย่างเสมอ:

1. **Date header** — บรรทัดแรกของทุกไฟล์ .md:
   ```
   <!-- Created: YYYY-MM-DD | Updated: YYYY-MM-DD -->
   ```
   ถ้ามีอยู่แล้ว → อัปเดต Updated date เท่านั้น

2. **อัปเดต `docs/timeline-docs.md`** — เพิ่มไฟล์ใหม่เข้าหมวดที่ถูกต้อง อัปเดต status label

---

## Backlog Workflow

> ติดตั้งแล้วบนเครื่องนี้ (2026-09-27 · backlog.md 1.53.0 · CLI + MCP) — เครื่องใหม่ตั้งค่าตามนี้:
> ```bash
> npm i -g backlog.md
> # ลงทะเบียน MCP ในทั้ง repo docs และ repo api — pin ไปที่ repo docs เพราะ task ทุกตัวอยู่ที่นี่
> claude mcp add backlog --scope local -e BACKLOG_CWD=<path เต็มของ LogisticManagement> -- backlog mcp start
> ```
> **สร้าง/แก้ task ผ่าน CLI หรือ MCP เท่านั้น** — ห้ามเขียนไฟล์ใน `backlog/tasks/` ด้วยมือ (Backlog.md agent guidelines)
> ใช้ `--plain` ทุกครั้งเมื่อให้ AI อ่านผล เช่น `backlog task list --plain`
> Task prefix ของโปรเจคนี้คือ **`LGM-`**

```
1. อ่าน task + acceptance criteria
   backlog task view LGM-X

2. Implement ใน repo ที่เกี่ยวข้อง

3. Mark done หลัง AC ครบ
   backlog task edit LGM-X --status Done
```

**Feature development:**
1. `/ccc [feature name]` — load context
2. brainstorming — design + spec
3. writing-plans — implementation plan
4. สร้าง Backlog task: `backlog task create "{feature}" --labels feature`
5. อัปเดต `docs/timeline-docs.md`

<!-- BACKLOG.MD MCP GUIDELINES START -->

<CRITICAL_INSTRUCTION>

## BACKLOG WORKFLOW INSTRUCTIONS

This project uses Backlog.md MCP for all task and project management activities.

- If your client supports MCP resources, read `backlog://workflow/overview`
- If not, call `backlog.get_backlog_instructions()` with selector `task-creation`, `task-execution`, or `task-finalization`
- **First time?** Read the overview IMMEDIATELY before creating tasks

</CRITICAL_INSTRUCTION>

<!-- BACKLOG.MD MCP GUIDELINES END -->

---

## Pre-Implementation Check

ก่อน implement task ใดๆ ให้ score confidence 0-100 ใน 3 ด้าน:
- **Context** — เข้าใจ codebase/files ที่เกี่ยวข้องแค่ไหน
- **Requirements** — รู้ว่าต้องทำอะไรชัดแค่ไหน
- **Risk** — มีโอกาสพัง existing code แค่ไหน

ถ้า overall < 70 → gather context เพิ่มก่อน
ถ้า >= 70 → เริ่ม implement ได้เลย

---

## Learned Rules

เมื่อ user correct Claude → propose rule 1 บรรทัด → approve → เพิ่มที่นี่

- Refactor API → snapshot responses ก่อน + assert shape หลัง
- ถ้า test/build fail 3 ครั้ง → หยุด เปลี่ยน approach รายงาน: สิ่งที่ลอง + hypothesis + ขอ user ช่วย
- ก่อนแก้ code ต้อง `checkout -b` branch ใหม่จาก dev ก่อนเสมอ
- ทุก task ต้องสร้าง Backlog task ก่อน implement แม้ task เล็ก
- ทุกครั้งต้องเขียน TDD (test ก่อน) ก่อนลงมือเขียน implementation code เสมอ
- API/Backend: เขียน unit test ให้ครอบคลุมก่อน implement — Frontend: เขียน test หลัง implement เสร็จ
- Test ต้อง test behavior จริง (request→handler→service→DB) ห้ามเขียนแค่ type-level/interface check
- สิทธิ์การเข้าถึงต้องอ่านจาก Permission Matrix เสมอ — ห้าม hardcode เช็คจากชื่อ role
- ทุก label/ข้อความบน UI ต้องมีคู่ ไทย/EN

---

## Persistent Memory (.memory/)

ต้น session ถ้า task เกี่ยวข้อง → อ่าน `.memory/` ที่ relevant:
- `.memory/learnings/` — สิ่งที่เรียนรู้ต่อวัน (อ่านล่าสุด 3 ไฟล์)
- `.memory/decisions/` — ADR: ทำไมเลือก pattern นี้
- `.memory/patterns/` — reusable patterns ที่ใช้บ่อย
- `.memory/incidents/` — postmortem เมื่อเกิดปัญหา

จบ session → ใช้ `/wrap-up` เพื่อบันทึก learnings, decisions, incidents ใหม่

---

## Workflow Commands

| Command | เมื่อไหร่ | ทำอะไร |
|---------|----------|--------|
| `/ccc [focus]` | เริ่มงานทุกครั้ง | Load memory + git state → Confidence Score |
| `/review-proposal [filename]` | มี proposal รอ review | Review + approve/reject/defer + สร้าง Backlog task |
| `/bug-report [name]` | พบ bug | สร้าง bug doc + Backlog task |
| `/pre-refactor [scope]` | ก่อน refactor ใหญ่ | Snapshot + checklist + Backlog task |
| `/review [focus]` | หลัง code เสร็จ | Project-specific checklist (order flow, AWB, permission) |
| `/presentation [feature]` | นำเสนอผู้บริหาร | สร้าง PDF presentation |
| `/tidy` | ทุกสัปดาห์ | Backlog hygiene — move Done, archive proposals, stale check |
| `/wrap-up` | จบ session | Git summary + Backlog sync + handoff |
| `/insights [ช่วงเวลา]` | ทุกสัปดาห์ | วิเคราะห์ patterns + recommendations |

---

## Skills (load เฉพาะเมื่อ relevant)

| Skill | Activate when |
|-------|--------------|
| `.claude/skills/shipment-flow/SKILL.md` | shipment, packing, invoice, AWB, courier, interface, เอกสารพิมพ์ |
| `.claude/skills/master-data/SKILL.md` | master data, running no, zone, exchange rate, permission matrix |

---

## Module Files

| File | Content |
|------|---------|
| `.claude/ARCHITECTURE.md` | Domain, module map, order lifecycle, business rules, integrations |
| `.claude/CONVENTIONS.md` | Commit convention, branching, doc management, language |
| `.claude/WORKFLOWS.md` | Agent rules, PR workflow, bug report flow |
| `team-memory.md` | Shared project facts — อ่านก่อนเริ่มงานทุกครั้ง |
| `claude-workflow.md` | Workflow เต็ม + ตัวอย่าง flow ทั้ง 9 แบบ |
| `.memory/README.md` | Memory structure, rules |
