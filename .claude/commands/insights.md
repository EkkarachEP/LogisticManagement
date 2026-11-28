วิเคราะห์ session history + .memory/ แล้วสรุป insights

ช่วงเวลา: $ARGUMENTS (default: ทั้งหมด)

## Instructions

### Step 1: Load Data
อ่านทุกไฟล์ใน:
1. `.memory/learnings/` — ทุกไฟล์
2. `.memory/incidents/` — ทุกไฟล์
3. `.memory/patterns/` — ทุกไฟล์
4. `.memory/decisions/` — ทุกไฟล์
5. `git log --oneline -30` ของทุก repo ที่มีอยู่ (docs + frontend/backend ถ้า clone แล้ว)

### Step 2: Analyze & Output

```
## Insights: [ช่วงเวลา]

### 1. Correction Patterns — ผิดซ้ำบ่อย
- [pattern]: เกิดกี่ครั้ง, กระทบอะไร
- [pattern]: ...
→ ควรเพิ่ม rule/hook/skill อะไร?

### 2. Time Wasted — เสียเวลาตรงไหน
- [เรื่อง]: กี่ iterations/commits กว่าจะ fix
- [เรื่อง]: ...
→ ถ้า research/อ่าน Blueprint ก่อน จะลดได้กี่ iterations?

### 3. Incident Frequency — bugs ประเภทไหนเกิดบ่อย
- [ประเภท]: จำนวน incidents, severity
→ ควรสร้าง prevention hook/test/guard อะไร?

### 4. Patterns ที่ work ดี
- [pattern]: ใช้กี่ครั้ง, ป้องกัน bug ได้กี่ครั้ง
→ ควร promote เป็น skill/rule ไหม?

### 5. Recommendations
สรุป 3-5 action items เรียงตาม impact:
1. [ ] [action] — เพิ่ม rule ใน CLAUDE.md / สร้าง hook / เพิ่ม skill / สร้าง command
2. [ ] ...
```

### Step 3: Ask User

ถาม: "จะ apply recommendation ไหนเลย? หรือบันทึกไว้ก่อน?"

ถ้า user เลือก apply → ทำเลย (เพิ่ม rule, สร้าง hook, etc.)
ถ้า user เลือกบันทึก → append ลง `.memory/learnings/YYYY-MM-DD.md`
