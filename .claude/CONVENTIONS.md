# Conventions — LogisticManagement

## Doc Management Rules

- `docs/timeline-docs.md` = สารบัญของทุกไฟล์ใน docs/
- ทุกไฟล์ .md ใน docs/ ต้องมี `<!-- Created: YYYY-MM-DD | Updated: YYYY-MM-DD -->` บรรทัดแรก
- เมื่อสร้าง/แก้ไขไฟล์ใน docs/ → อัพเดท `docs/timeline-docs.md` ด้วยเสมอ
- Status labels: Active | Final | Draft | Pending | Superseded | Research
- ชื่อไฟล์: `{topic}.md` หรือ `{topic}-{subtopic}.md` — สื่อความหมาย กระชับ

## Commit Convention (ใช้ทุก repo)

ใช้ Conventional Commits — ผูกกับ CHANGELOG generation (`docs/changelog.md`)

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
**Em-dash pattern**: ใช้ `—` คั่นระหว่าง title กับ detail เช่น `fix: correct chargeable weight — use max(actual, dim) with 1kg floor`
**Bug fix commits**: ต้องรวม test ที่ reproduce bug เดิมด้วยเสมอ
**Co-Author**: ทุก commit ที่ Claude เขียน ต้องลงท้ายด้วย `Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>`

## Branching Strategy (ใช้ทุก repo)

- **`main`** — Production release
- **`staging`** — Pre-production deployment
- **`dev`** — Integration branch (feature PRs merge เข้าที่นี่)
- **`feature/{name}`** — ฟีเจอร์ใหม่ (e.g. `feature/voyage-pallet-scan`)
- **`fix/{name}`** — แก้ bug (e.g. `fix/freight-rate-weight-boundary`)
- Flow: `feature/*` or `fix/*` → PR → `dev` → `staging` → `main`

## Doc Versioning

- Minor updates: เพิ่ม `v1.1` ใน header (`<!-- Status: Active | Version: v1.1 -->`)
- Phase tracking: ใช้ Phase A/B/C/D สำหรับ docs ที่ทยอยทำหลายรอบ
- Multi-round edits: append changelog ด้านล่างของไฟล์
- **Enchantment docs** (ปรับ behavior เดิมให้ดีขึ้น): Planning/Research only — ห้าม implement จนกว่าจะ approve

## Language

- User communicates in Thai — respond in Thai when appropriate
- Code, variable names, commits in English
