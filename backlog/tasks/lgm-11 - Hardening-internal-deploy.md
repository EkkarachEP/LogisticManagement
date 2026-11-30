---
id: LGM-11
title: Hardening + internal deploy
status: In Progress
assignee: []
created_date: '2026-11-29T12:18:37Z'
updated_date: '2026-11-29T12:35:49Z'
labels:
  - ops
dependencies:
  - LGM-9
  - LGM-10
references:
  - docs/plans/implementation-plan-v1.md
ordinal: 11000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 rate limit + CORS + README + .env.example
- [ ] #2 ยอดหน้า 5 ตรงกับ Google Billing
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
rate limit 60/นาที/IP ที่ endpoint ที่เรียก Google · AC2 ต้องเทียบกับ Google Billing (ผู้ใช้)
<!-- SECTION:NOTES:END -->
