# Presentation

สร้างเอกสารนำเสนอสำหรับผู้บริหาร จาก feature-doc ที่มีอยู่ → `docs/presentation/`

## Input

`$ARGUMENTS` = ชื่อ feature หรือ path ของ feature-doc (e.g. "voyage", "docs/features/claim-flow-feature-plan.md")

## Steps

### 1. Find source feature-doc

- ค้นหาใน `docs/features/` ที่ตรงกับ arguments
- ถ้าไม่เจอ → ถามให้เลือกจากรายการที่มี
- อ่าน feature-doc ทั้งไฟล์เพื่อเข้าใจ scope

### 2. Study existing presentations

อ่าน presentation ที่มีอยู่ใน `docs/presentation/` เพื่อให้ได้ tone และ structure เดียวกัน
(ถ้ายังไม่มีเล่มไหนเลย → เล่มนี้เป็นเล่มแรก ให้สร้าง `presentation-style.html` +
`presentation-config.json` เป็น template กลางไว้ใช้ซ้ำในเล่มถัดไป)

### 3. Generate filename

> ถ้ายังไม่มีโฟลเดอร์ → `mkdir -p docs/presentation`

- Content: `docs/presentation/{feature}-feature-presentation.md`
- Config: `docs/presentation/{feature}-presentation-config.json`
- Script: `docs/presentation/generate-{feature}-pdf.sh`

### 4. Write presentation markdown

เขียนเป็นภาษาไทย สำหรับผู้บริหารที่ไม่ได้เป็น developer — ต้อง:

**หน้าปก:**
```markdown
<!-- Created: YYYY-MM-DD | Updated: YYYY-MM-DD -->

<div style="text-align:center; padding-top:80px; padding-bottom:40px;">

<div style="font-size:14px; color:#059669; font-weight:700; letter-spacing:2px; margin-bottom:8px;">Quick Transformation</div>

# {ชื่อภาษาไทย}

<div style="font-size:18px; color:#475569; margin-top:4px;">{English subtitle}</div>

<br>

<div style="display:inline-block; background:#ecfdf5; border:2px solid #a7f3d0; border-radius:12px; padding:20px 40px; margin:20px 0;">

| | |
|---|---|
| **เวอร์ชัน** | v1.0 |
| **วันที่** | {วันที่ภาษาไทย} |
| **สถานะ** | นำเสนอผู้บริหาร |
| **จัดทำโดย** | ทีมพัฒนา LogisticManagement |

</div>

</div>
```

**โครงสร้างหลัก (8 หน้า):**

| หน้า | หัวข้อ | เนื้อหา |
|------|--------|---------|
| 1 | ทำไมต้องมี? | ปัญหาปัจจุบัน → ทางออก (ใช้ flow diagram) |
| 2 | ภาพรวมระบบ | Flow การทำงาน (ใช้ `<div class="ui-flow">`) |
| 3 | ประสบการณ์ฝั่งผู้ใช้ | UI mockup ด้วย styled div |
| 4 | ประสบการณ์ฝั่ง Admin | Dashboard / management view |
| 5 | การเชื่อมต่อระบบ | Courier API, D365 BC, CarTrack |
| 6 | ความปลอดภัย | Security measures, fraud prevention |
| 7 | แผนงาน & Timeline | Phase breakdown + timeline table |
| 8 | ประโยชน์ต่อธุรกิจ & สรุป | ROI, metrics, call-to-action |

**กฎการเขียน:**
- ใช้ภาษาไทย 100% (ยกเว้น technical terms)
- ไม่มี code blocks — ผู้บริหารไม่อ่าน code
- ใช้ตาราง, flow diagram, emoji เพื่อให้เข้าใจง่าย
- ทุกหน้าคั่นด้วย `<div style="page-break-before:always;height:0;margin:0;padding:0;"></div>`
- ใช้ CSS classes จาก `presentation-style.html`: `ui-flow`, `ui-flow-step`, `ui-flow-down`, `metric-card`

### 5. Write config JSON

สร้าง `{feature}-presentation-config.json`:
```json
{
  "pdf_options": {
    "format": "A4",
    "margin": { "top": "25mm", "bottom": "22mm", "left": "22mm", "right": "22mm" },
    "printBackground": true,
    "displayHeaderFooter": true,
    "headerTemplate": "<div style=\"width:100%;font-size:7.5px;font-family:'Sarabun',sans-serif;color:#94a3b8;padding:0 14mm;display:flex;justify-content:space-between;border-bottom:0.5px solid #e2e8f0;padding-bottom:4px;\"><span style=\"color:#059669;font-weight:600;\">Quick Transformation</span><span>{Feature Name} — Presentation v1.0</span></div>",
    "footerTemplate": "<div style=\"width:100%;font-size:7.5px;font-family:'Sarabun',sans-serif;color:#94a3b8;padding:0 14mm;display:flex;justify-content:space-between;border-top:0.5px solid #e2e8f0;padding-top:4px;\"><span>เอกสารนำเสนอ — สำหรับผู้บริหาร | {วันที่}</span><span>หน้า <span class=\"pageNumber\"></span> / <span class=\"totalPages\"></span></span></div>"
  },
  "launch_options": { "args": ["--no-sandbox", "--font-render-hinting=none"] },
  "marked_options": { "gfm": true, "breaks": false }
}
```

### 6. Write generate script

สร้าง `generate-{feature}-pdf.sh`:
```bash
#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

SOURCE="{feature}-feature-presentation.md"
STYLE="presentation-style.html"
CONFIG="{feature}-presentation-config.json"
TEMP="_temp_{feature}_presentation.md"
OUTPUT="{feature}-feature-presentation.pdf"

for f in "$SOURCE" "$STYLE" "$CONFIG"; do
  [ ! -f "$f" ] && echo "❌ ไม่พบไฟล์: $f" && exit 1
done

echo "📄 สร้าง PDF: {Feature Name} Presentation"
cat "$STYLE" > "$TEMP"
echo "" >> "$TEMP"
cat "$SOURCE" >> "$TEMP"

echo "🖨️  Generating PDF..."
npx md-to-pdf "$TEMP" --config-file "$CONFIG"

GENERATED="${TEMP%.md}.pdf"
[ -f "$GENERATED" ] && mv "$GENERATED" "$OUTPUT"
rm -f "$TEMP"

echo "✅ สร้างเสร็จ: $OUTPUT"
ls -lh "$OUTPUT"
```

แล้ว `chmod +x` ให้ script

### 7. Update timeline-docs

เพิ่มใน `docs/timeline-docs.md` หมวด **Presentations**

### 8. Generate PDF

ถามว่าต้องการสร้าง PDF เลยไหม:
```bash
cd docs/presentation/
./generate-{feature}-pdf.sh
```

### 9. Summary

แสดง:
- ไฟล์ที่สร้าง (3 ไฟล์: .md, .json, .sh)
- จำนวนหน้า
- คำสั่งสร้าง PDF: `cd docs/presentation/ && ./generate-{feature}-pdf.sh`
