Pre-refactor checklist — snapshot ก่อน refactor ใหญ่เพื่อป้องกัน regression

Scope: $ARGUMENTS

## Instructions

### Step 0: Check Backlog

ตรวจว่า refactor นี้มาจาก Backlog task หรือไม่:

```bash
backlog task list --labels refactor
```

- ถ้ามี task อยู่แล้ว → `backlog task edit LGM-X --status "In Progress"`
- ถ้าไม่มี → สร้างก่อน:

```bash
backlog task create "Refactor: {scope}" \
  --priority medium \
  --labels refactor \
  --ac "Response shapes ตรงกับ snapshot 100%" \
  --ac "All existing tests pass" \
  --ac "No regression in camelCase/snake_case format"
```

### Step 1: Identify Endpoints/Functions ที่จะ refactor

อ่าน source files ใน scope → list ทุก endpoint/function ที่จะถูกแก้

### Step 2: Snapshot Current Behavior

สำหรับแต่ละ endpoint/function:
1. **Response shape**: field names, types, nesting, null handling
2. **Status codes**: success, error cases
3. **Side effects**: DB writes, notifications, events emitted
4. **Edge cases**: empty data, unauthorized, not found

สรุปเป็นตาราง:

| Endpoint | Method | Response Fields | Status Codes | Side Effects |
|----------|--------|----------------|-------------|--------------|
| ... | ... | ... | ... | ... |

### Step 3: Create Assertion Checklist

สร้าง checklist ที่ต้อง verify หลัง refactor:

```
## Post-Refactor Verification: [scope]

### Response Shape (ต้องตรง 100%)
- [ ] [endpoint]: fields match snapshot
- [ ] [endpoint]: ...

### Status Codes
- [ ] [endpoint]: success → [code]
- [ ] [endpoint]: error → [code]

### Side Effects
- [ ] [function]: still writes to [table]
- [ ] [function]: still emits [event]

### camelCase/snake_case
- [ ] Request params: [format]
- [ ] Response body: [format]
```

### Step 4: Ask User

"Snapshot พร้อมแล้ว — Backlog task [LGM-X] อยู่ใน In Progress
เริ่ม refactor ได้เลย แนะนำให้ใช้ Superpowers สำหรับ implementation
verify ตาม checklist หลังเสร็จ แล้ว mark task Done"
