<!-- Created: 2026-11-29 | Updated: 2026-11-30 -->

# Timeline Docs — สารบัญเอกสารใน `docs/`

Status labels: `Active` | `Final` | `Draft` | `Pending` | `Superseded` | `Research`

## Plans

| ไฟล์ | สถานะ | สร้าง | หมายเหตุ |
|------|-------|------|---------|
| `plans/implementation-plan-v1.md` | Active (implement แล้ว P0–P7, P8 บางส่วน · 2026-11-29) | 2026-11-29 | แผน implement 9 phase (P0–P8) · ~12–14 วัน · สมมติ Q4 = ไม่ cache · v1 เก็บไฟล์ JSON แทน DB · โค้ดอยู่ใน repo นี้ (`apps/`) · 11 backlog tasks รอสร้าง |

## Explainers

| ไฟล์ | สถานะ | สร้าง | หมายเหตุ |
|------|-------|------|---------|
| `explainers/google-api-units.html` | Active | 2026-11-30 | หน้า HTML สรุป Google API ของแอป v1 · 1 หน่วยคืออะไร · ตัวคำนวณหน่วย/ราคาต่อเที่ยว (1–5 จุด) · ตัวอย่างจริง บางนา→รังสิต→อยุธยา→สระบุรี · ผลจำลองงบ 100 บาท · โควตาฟรี/เครดิตทดลอง · ทางเลือกลดค่าใช้จ่ายเส้นทางประจำ |

## Test Cases

| ไฟล์ | สถานะ | สร้าง | หมายเหตุ |
|------|-------|------|---------|
| `test-cases/test-cases-v1.md` | Draft | 2026-11-29 | 55 test case (NN, plan, master data, Google gateway, ประวัติ/รายงาน, UI/E2E) · unit test ชุดแรก = `apps/api/src/routing/nearestNeighbor.test.ts` |

## Requirement

| ไฟล์ | สถานะ | สร้าง | หมายเหตุ |
|------|-------|------|---------|
| `requirement/requirement-v1.md` | Draft | 2026-11-29 | ⭐ Requirement หลัก — web app · เลือกรถ → 1–5 จุด → จัดลำดับใกล้สุดถัดไป (ระยะทาง ไม่ดูจราจร) → กลับคลัง · cache ระยะคู่จุด · 3 คลัง · ประวัติเที่ยว · หน้ารายงาน Google API (`google_api_calls`) · ⚠️ caching ขัดเงื่อนไข Google (Q1/Q4) |
| `requirement/app-description.md` | Research | 2026-11-29 | Logistics App – Google Maps API Technical Guide v1.0 (1 คัน / 20 จุด · Flutter) — ใช้อ้างอิงเทคนิค Google API · ถูกแทนด้วย requirement-v1 ในส่วนที่ขัดกัน |
