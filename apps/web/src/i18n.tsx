import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

// Every UI label has a Thai and an English text (project rule). Add keys here, never inline strings.
export const dict = {
  appTitle: { th: 'จัดเส้นทางส่งของ', en: 'Delivery Route Planner' },
  navPlan: { th: 'วางเที่ยว', en: 'Plan trip' },
  navHistory: { th: 'ประวัติเที่ยว', en: 'Trip history' },
  navReport: { th: 'รายงาน Google API', en: 'Google API report' },
  navData: { th: 'จัดการข้อมูล', en: 'Master data' },
  switchLang: { th: 'English', en: 'ภาษาไทย' },

  loading: { th: 'กำลังโหลด…', en: 'Loading…' },
  errorPrefix: { th: 'เกิดข้อผิดพลาด', en: 'Something went wrong' },
  errorNetwork: { th: 'ติดต่อ API ไม่ได้ ตรวจว่ารัน backend อยู่ (npm run dev:api)', en: 'Cannot reach the API. Check that the backend is running (npm run dev:api).' },
  retry: { th: 'ลองใหม่', en: 'Try again' },
  save: { th: 'บันทึก', en: 'Save' },
  cancel: { th: 'ยกเลิก', en: 'Cancel' },
  remove: { th: 'ลบ', en: 'Remove' },
  active: { th: 'ใช้งาน', en: 'Active' },
  inactive: { th: 'ปิดใช้งาน', en: 'Inactive' },
  deactivate: { th: 'ปิดใช้งาน', en: 'Deactivate' },
  activate: { th: 'เปิดใช้งาน', en: 'Activate' },
  none: { th: '—', en: '—' },

  step1: { th: '1. เลือกรถและคลัง', en: '1. Vehicle and warehouse' },
  vehicle: { th: 'รถ', en: 'Vehicle' },
  selectVehicle: { th: 'เลือกรถ', en: 'Select a vehicle' },
  warehouse: { th: 'คลัง', en: 'Warehouse' },
  homeWarehouseHint: { th: 'ค่าเริ่มต้นคือคลังประจำของรถ', en: 'Defaults to the vehicle’s home warehouse' },

  step2: { th: '2. เลือกจุดส่ง', en: '2. Delivery stops' },
  stopCounter: { th: 'เลือกแล้ว {n} / {max} จุด', en: '{n} / {max} stops selected' },
  pickSaved: { th: 'เลือกจากสถานที่ที่บันทึกไว้', en: 'Pick a saved location' },
  pickSavedPlaceholder: { th: '— เลือกสถานที่ —', en: '— Select a location —' },
  add: { th: 'เพิ่ม', en: 'Add' },
  searchGoogle: { th: 'ค้นหาจาก Google Maps', en: 'Search Google Maps' },
  searchPlaceholder: { th: 'พิมพ์ชื่อสถานที่หรือที่อยู่', en: 'Type a place name or address' },
  orClickMap: { th: 'หรือคลิกบนแผนที่เพื่อปักหมุด', en: 'Or click the map to drop a pin' },
  confirmPlace: { th: 'ยืนยันสถานที่นี้', en: 'Confirm this place' },
  placeName: { th: 'ชื่อสถานที่', en: 'Place name' },
  addStop: { th: 'เพิ่มเป็นจุดส่ง', en: 'Add as a stop' },
  savedNote: { th: 'สถานที่จาก Google จะถูกบันทึกไว้ เลือกจาก dropdown ได้ครั้งหน้า', en: 'Places from Google are saved so you can pick them next time' },
  maxReached: { th: 'ครบ 5 จุดแล้ว', en: 'Maximum of 5 stops reached' },
  noStops: { th: 'ยังไม่ได้เลือกจุดส่ง', en: 'No stops selected yet' },
  planRoute: { th: 'จัดเส้นทาง', en: 'Plan route' },
  planning: { th: 'กำลังจัดเส้นทาง…', en: 'Planning…' },
  noAddress: { th: 'ไม่พบที่อยู่ของตำแหน่งนี้', en: 'No address found for this point' },

  step3: { th: '3. เส้นทางที่จัดแล้ว', en: '3. Planned route' },
  order: { th: 'ลำดับ', en: 'Order' },
  place: { th: 'สถานที่', en: 'Place' },
  legDistance: { th: 'ระยะจากจุดก่อนหน้า', en: 'From previous stop' },
  legTime: { th: 'เวลาโดยประมาณ', en: 'Approx. time' },
  returnLeg: { th: 'กลับคลัง', en: 'Return to warehouse' },
  total: { th: 'รวม', en: 'Total' },
  openInGoogleMaps: { th: 'เปิดนำทางใน Google Maps', en: 'Navigate in Google Maps' },
  planAnother: { th: 'วางเที่ยวใหม่', en: 'Plan another trip' },
  timeNote: { th: 'เวลาเป็นค่าประมาณ ไม่รวมสภาพจราจร', en: 'Times are estimates without traffic' },

  from: { th: 'ตั้งแต่', en: 'From' },
  to: { th: 'ถึง', en: 'To' },
  allVehicles: { th: 'ทุกคัน', en: 'All vehicles' },
  date: { th: 'วันที่', en: 'Date' },
  stops: { th: 'จุดส่ง', en: 'Stops' },
  distance: { th: 'ระยะทาง', en: 'Distance' },
  noTrips: { th: 'ไม่มีเที่ยวในช่วงนี้ วางเที่ยวแรกได้ที่หน้า "วางเที่ยว"', en: 'No trips in this range. Plan one on the "Plan trip" page.' },
  tripNo: { th: 'เที่ยว #{id}', en: 'Trip #{id}' },
  redraw: { th: 'วาดเส้นทางใหม่', en: 'Redraw route' },
  redrawNote: { th: 'เส้นทางไม่ได้เก็บไว้ (เงื่อนไข Google) กดเพื่อขอจาก Google ใหม่ 1 ครั้ง', en: 'Routes are not stored (Google terms). Click to request it once.' },
  back: { th: 'กลับ', en: 'Back' },

  month: { th: 'เดือน', en: 'Month' },
  sku: { th: 'SKU', en: 'SKU' },
  calls: { th: 'ครั้ง', en: 'Calls' },
  units: { th: 'หน่วย', en: 'Units' },
  freeCap: { th: 'ฟรี/เดือน', en: 'Free / month' },
  billable: { th: 'ต้องจ่าย', en: 'Billable' },
  pricePer1000: { th: 'ราคา/1,000', en: 'Price / 1,000' },
  cost: { th: 'ค่าใช้จ่าย', en: 'Cost' },
  estTotal: { th: 'ประมาณการเดือนนี้', en: 'Estimated this month' },
  reportNote: { th: 'คำนวณจาก log ของเรา ราคา list ขั้นแรก ตรวจเมื่อ {d} · ยอดจริงดูที่ Google Cloud Billing', en: 'From our own log, first-tier list prices checked {d}. Actual charges: Google Cloud Billing.' },
  failedCalls: { th: 'call ที่ error (ไม่คิดเงิน): {n}', en: 'Failed calls (not billed): {n}' },
  callLog: { th: 'รายการเรียก Google', en: 'Google calls' },
  allApis: { th: 'ทุก API', en: 'All APIs' },
  time: { th: 'เวลา', en: 'Time' },
  trip: { th: 'เที่ยว', en: 'Trip' },
  status: { th: 'สถานะ', en: 'Status' },
  latency: { th: 'ใช้เวลา', en: 'Latency' },
  noCalls: { th: 'ยังไม่มีการเรียก Google ในช่วงนี้', en: 'No Google calls in this range' },
  request: { th: 'Request', en: 'Request' },
  response: { th: 'Response', en: 'Response' },
  purged: { th: 'response ถูกลบแล้วตามระยะเก็บ 30 วัน', en: 'Response removed after the 30-day retention' },
  close: { th: 'ปิด', en: 'Close' },

  vehicles: { th: 'รถ', en: 'Vehicles' },
  locations: { th: 'สถานที่', en: 'Locations' },
  code: { th: 'รหัส', en: 'Code' },
  name: { th: 'ชื่อ', en: 'Name' },
  plate: { th: 'ทะเบียน', en: 'Plate' },
  driver: { th: 'คนขับ', en: 'Driver' },
  homeWarehouse: { th: 'คลังประจำ', en: 'Home warehouse' },
  type: { th: 'ประเภท', en: 'Type' },
  typeWAREHOUSE: { th: 'คลัง', en: 'Warehouse' },
  typeCUSTOMER: { th: 'ลูกค้า', en: 'Customer' },
  address: { th: 'ที่อยู่', en: 'Address' },
  latitude: { th: 'ละติจูด', en: 'Latitude' },
  longitude: { th: 'ลองจิจูด', en: 'Longitude' },
  addVehicle: { th: 'เพิ่มรถ', en: 'Add vehicle' },
  addLocation: { th: 'เพิ่มสถานที่', en: 'Add location' },
  saved: { th: 'บันทึกแล้ว', en: 'Saved' },
} as const satisfies Record<string, { th: string; en: string }>;

export type Lang = 'th' | 'en';
export type TKey = keyof typeof dict;
type T = (key: TKey, vars?: Record<string, string | number>) => string;

const I18nContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: T } | null>(null);

export function I18nProvider({ children, initial = 'th' }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('lgm.lang');
      return saved === 'en' || saved === 'th' ? saved : initial;
    } catch {
      return initial;
    }
  });
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem('lgm.lang', l);
    } catch {
      /* storage may be blocked */
    }
  }, []);
  const t = useCallback<T>(
    (key, vars) => {
      let text: string = dict[key][lang];
      if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
      return text;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
