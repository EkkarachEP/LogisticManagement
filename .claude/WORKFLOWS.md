# Workflows — LogisticManagement

## Agent Rules

- Always specify **focus path** in each agent's prompt (e.g. Backend Agent works only in `../LogisticManagement-api`)
- Coordination: Update shared files in `docs/` **before** broadcasting changes to other agents
- Each agent must read the relevant `docs/` files before starting work

## Working Workflow

1. **Research** — อ่าน docs/ ที่เกี่ยวข้องก่อนเริ่มงาน
2. **Plan** — สร้าง Backlog task (`LGM-X`) พร้อม scope และ acceptance criteria
3. **Implement** — ทำงานใน repo ที่รับผิดชอบ
4. **Sync docs** — อัพเดท `docs/` + `docs/timeline-docs.md` ให้สะท้อนการเปลี่ยนแปลง
5. **Verify** — รัน tests, ตรวจว่าไม่กระทบ flow อื่นตาม Blueprint

## PR Workflow

1. สร้าง branch: `feature/{name}` หรือ `fix/{name}`
2. Implement + commit ตาม Conventional Commits (ดู CONVENTIONS.md)
3. Push → สร้าง PR → merge เข้า `dev`
4. Test บน `staging` → merge เข้า `main` เมื่อพร้อม

## Bug Report Workflow

1. สร้างไฟล์ใน `docs/bugs/` ตาม structure:
   - **Root Cause** — วิเคราะห์สาเหตุ (logic, query, race condition, integration)
   - **Fix** — วิธีแก้ + migration ถ้าจำเป็น
   - **Edge Cases** — กรณีพิเศษที่ต้องระวัง
   - **Test Coverage** — test ที่ต้องเพิ่ม/แก้
2. อัพเดท `docs/timeline-docs.md`
3. ถ้ามี code fix → สร้าง `fix/` branch ใน repo ที่เกี่ยวข้อง
4. Commit ต้องรวม fix + test update ด้วยเสมอ

