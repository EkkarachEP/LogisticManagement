---
id: LGM-2
title: Backend foundation + JsonFileStore
status: Done
assignee: []
created_date: '2026-11-29T12:18:31Z'
updated_date: '2026-11-29T12:35:48Z'
labels:
  - backend
dependencies:
  - LGM-1
references:
  - docs/plans/implementation-plan-v1.md
ordinal: 2000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 npm test ผ่านบนไฟล์จริงใน temp dir
- [x] #2 ไม่มีไฟล์ data runtime -> seed 3 คลัง
- [x] #3 เขียนพร้อมกัน 20 request ไฟล์ไม่พัง id ไม่ซ้ำ
- [x] #4 ไฟล์ JSON เสีย -> start ไม่ได้พร้อมบอกไฟล์ ไม่เขียนทับ
<!-- AC:END -->
