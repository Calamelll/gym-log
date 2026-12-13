import type { Cardio, DayId, EntryLog, Exercise, Kind, Session, Unit } from './types'

type Row = [key: string, name: string, kind: Kind, unit: Unit, sets: number, min: number, max: number, restSec: number, perSide: boolean, step: number, note: string]

const PROGRAM: Record<DayId, Row[]> = {
  UA: [
    ['smith-low-incline-press', 'Smith Low-incline Press (15–20°)', 'reps', 'kg_side', 4, 6, 8, 150, false, 1.25, 'บาร์แตะกลางอก ศอกกาง ~45° · ยังไม่ถึงอก → รองขาม้านั่งให้สูงขึ้น'],
    ['pull-up', 'Pull-up', 'reps', 'bw', 4, 6, 10, 120, false, 2.5, 'ทำได้ 10 ครบทุกเซ็ต → ถ่วงน้ำหนัก (หนีบดัมเบลที่เท้า)'],
    ['smith-seated-overhead-press', 'Smith Seated Overhead Press', 'reps', 'kg_side', 3, 8, 10, 120, false, 1.25, 'ปรับม้านั่ง 80–90° หลังแนบพนัก'],
    ['inverted-row', 'Inverted Row ยกเท้า (ใต้ Smith)', 'reps', 'bw', 3, 8, 12, 120, false, 0, 'ล็อกบาร์ที่ตะขอระดับสะโพก เท้าพาดม้านั่ง ตัวตรงเป็นแผ่น ดึงอกชนบาร์'],
    ['db-lateral-raise', 'DB Lateral Raise', 'reps', 'lbs', 3, 12, 20, 60, false, 5, 'ไม่ยักไหล่ ยกถึงระดับไหล่'],
    ['db-curl', 'DB Curl', 'reps', 'lbs', 3, 10, 15, 15, false, 5, 'Superset กับท่าถัดไป — ทำต่อกันเลยแล้วค่อยพัก'],
    ['db-overhead-triceps-ext', 'DB Overhead Triceps Ext', 'reps', 'lbs', 3, 10, 15, 60, false, 5, 'Superset กับ DB Curl'],
  ],
  LA: [
    ['smith-squat', 'Smith Squat', 'reps', 'kg_side', 4, 6, 8, 150, false, 2.5, 'เท้าอยู่หน้าบาร์เล็กน้อย ลงจนต้นขาขนานพื้น'],
    ['smith-good-morning', 'Smith Good Morning', 'reps', 'kg_side', 3, 8, 12, 120, false, 2.5, 'แบกบาร์บนหลัง เข่างอนิด ดันก้นไปหลังจนลำตัวเกือบขนานพื้น · หลังตรงเสมอ'],
    ['db-bulgarian-split-squat', 'DB Bulgarian Split Squat', 'reps', 'lbs', 3, 8, 12, 90, true, 5, 'เท้าหลังพาดม้านั่ง · เริ่มข้างที่อ่อนกว่า'],
    ['smith-calf-raise', 'Smith Calf Raise', 'reps', 'kg_side', 4, 10, 15, 60, false, 2.5, 'ยืนบนแผ่นน้ำหนัก ค้างบนสุด 1 วิ'],
    ['hanging-knee-raise', 'Hanging Knee Raise', 'reps', 'bw', 3, 10, 15, 60, false, 0, 'ห้อยบาร์โหน ไม่แกว่งตัว'],
  ],
  UB: [
    ['smith-incline-press', 'Smith Incline Press (40–45°)', 'reps', 'kg_side', 4, 8, 10, 120, false, 1.25, 'บาร์แตะใต้ไหปลาร้า เน้นอกบน + ไหล่หน้า'],
    ['chin-up', 'Chin-up', 'reps', 'bw', 3, 6, 12, 120, false, 2.5, 'มือหงาย ลงสุดแขนทุกครั้ง'],
    ['db-one-arm-row', 'DB One-arm Row', 'reps', 'lbs', 3, 12, 20, 60, true, 5, 'มือ-เข่าวางบนม้านั่ง ดึงศอกไปหาสะโพก ค้างบนสุด 1 วิ'],
    ['db-arnold-press', 'DB Arnold Press', 'reps', 'lbs', 3, 10, 15, 90, false, 5, 'นั่งม้านั่งตั้งตรง'],
    ['db-rear-delt-fly', 'DB Rear Delt Fly', 'reps', 'lbs', 3, 12, 20, 60, false, 5, 'นอนคว่ำบนม้านั่งเอียง ใช้น้ำหนักเบา บีบหลังไหล่'],
    ['close-grip-push-up', 'Close-grip Push-up', 'reps', 'bw', 3, 8, 20, 15, false, 0, 'Superset กับท่าถัดไป · ทำจนเหลือแรง 1–2 ครั้ง'],
    ['db-hammer-curl', 'DB Hammer Curl', 'reps', 'lbs', 3, 10, 15, 60, false, 5, 'Superset กับ Push-up'],
  ],
  LB: [
    ['smith-reverse-lunge', 'Smith Reverse Lunge', 'reps', 'kg_side', 4, 8, 10, 120, true, 1.25, 'ท่าหลักของวันนี้ · ก้าวถอยหลังยาว ลำตัวเอนหน้านิด เน้นก้น'],
    ['db-single-leg-hip-thrust', 'DB Single-leg Hip Thrust', 'reps', 'lbs', 3, 10, 15, 75, true, 5, 'หลังพิงม้านั่ง ดัมเบลวางบนสะโพกข้างที่ทำ ค้างบน 1–2 วิ'],
    ['db-single-leg-rdl', 'DB Single-leg RDL', 'reps', 'lbs', 3, 10, 12, 60, true, 5, 'มือเกาะเสา Smith เบาๆ ช่วยทรงตัว ถือดัมเบลมือฝั่งตรงข้ามขาที่ยืน'],
    ['db-goblet-squat', 'DB Goblet Squat (ลงช้า 3 วิ)', 'reps', 'lbs', 3, 12, 15, 60, false, 5, 'ถือดัมเบลลูกเดียวไว้หน้าอก'],
    ['db-single-leg-calf-raise', 'DB Single-leg Calf Raise', 'reps', 'lbs', 3, 10, 15, 60, true, 5, 'ยืนบนขอบแผ่นน้ำหนัก'],
    ['plank', 'Plank + Side Plank', 'time', 'bw', 3, 30, 45, 45, false, 0, 'ลำตัวตรง ไม่แอ่นหลัง'],
  ],
}

export const seedExercises = (): Exercise[] =>
  (Object.keys(PROGRAM) as DayId[]).flatMap((day) =>
    PROGRAM[day].map(([key, name, kind, unit, sets, min, max, restSec, perSide, step, note], i) => ({
      id: `${day}-${key}`,
      key, day, order: i, name, kind, unit, sets, min, max, restSec, perSide, step, note,
    })),
  )

export const seedCardio = (): Cardio[] => [
  { day: 'UA', name: 'จักรยาน', target: '10–15 นาที', note: 'Zone 2 — พูดได้ แต่ร้องเพลงไม่ได้' },
  { day: 'LA', name: 'จักรยาน', target: '10 นาที', note: 'ปั่นเบาๆ คลายขา' },
  { day: 'UB', name: 'ลู่วิ่งเดินชัน', target: '10–15 นาที', note: 'ชัน 8–12% · 5–6 กม./ชม.' },
  { day: 'LB', name: 'ลู่วิ่งเดินชัน', target: '10 นาที', note: 'ชัน 8–12% · 5–6 กม./ชม.' },
]

export const WARMUP_LOWER: string[] = [
  'ปั่นจักรยาน 5 นาที',
  'Leg swing หน้า–หลัง 10/ข้าง',
  'Leg swing ซ้าย–ขวา 10/ข้าง',
  "World's Greatest Stretch 5/ข้าง",
  'Lateral Lunge (Cossack) 6/ข้าง',
  'Ankle rock ดันเข่าแตะกำแพง 10/ข้าง',
  'Glute Bridge 12 (บีบค้าง 1 วิ)',
  'Bodyweight Squat ค้างล่าง 3 วิ × 5',
  'เซ็ตไต่: บาร์เปล่า ×10 → ~50% ×5 → ~75% ×3',
]

export const COOLDOWN_LOWER: string[] = [
  'Couch stretch (สะโพกหน้า) 30–45 วิ/ข้าง',
  'Figure-4 (ก้น) 30–45 วิ/ข้าง',
  'ยืดต้นขาหลัง ส้นเท้าบนม้านั่ง 30–45 วิ/ข้าง',
  'ยืดน่องดันกำแพง 30–45 วิ/ข้าง',
]

// ---- history imported from the Sheet (บันทึก) ----
type E = [key: string, name: string, unit: Unit, sets: [w: number | null, r: number][], note?: string]

const e = ([key, name, unit, sets, note]: E): EntryLog => ({
  key, name, kind: 'reps', unit,
  sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })),
  ...(note ? { note } : {}),
})

const same = (w: number | null, reps: number[]): [number | null, number][] => reps.map((r) => [w, r])

const session = (date: string, day: DayId, entries: E[], cardio: [string, number | null, string]): Session => {
  const t = new Date(`${date}T19:00:00`).getTime()
  return {
    id: `import-${date}`,
    date, day, startedAt: t, finishedAt: t + 3600000,
    entries: entries.map(e),
    cardio: { name: cardio[0], minutes: cardio[1], note: cardio[2] },
    imported: true,
  }
}

export const seedSessions = (): Session[] => [
  session('2026-12-01', 'UA', [
    ['smith-low-incline-press', 'Smith Bench Press', 'kg_side', same(15, [8, 8, 8, 8]), 'เซ็ตสุดท้ายหมดแรง'],
    ['pull-up', 'Pull-up', 'bw', same(0, [6, 6, 5, 3]), 'ไม่ไหว ทำไม่ครบ'],
    ['smith-seated-overhead-press', 'Smith Seated Overhead Press', 'kg_side', same(10, [10, 8, 10])],
    ['inverted-row', 'Inverted Row', 'bw', same(0, [6, 6, 5])],
    ['db-lateral-raise', 'DB Lateral Raise', 'lbs', same(10, [12, 12, 12])],
    ['db-curl', 'DB Curl', 'lbs', same(10, [10, 10, 10]), 'incline bicep curl'],
    ['db-overhead-triceps-ext', 'DB Overhead Triceps Ext', 'lbs', same(15, [10, 10, 10])],
  ], ['จักรยาน', 15, 'level5']),
  session('2026-12-03', 'LA', [
    ['smith-squat', 'Smith Squat', 'kg_side', same(15, [6, 7, 6, 7])],
    ['smith-good-morning', 'Smith Good Morning', 'kg_side', [[5, 8], [5, 8], [10, 8]]],
    ['db-bulgarian-split-squat', 'DB Bulgarian Split Squat', 'lbs', same(0, [8, 8, 8])],
    ['smith-calf-raise', 'Smith Calf Raise', 'kg_side', same(null, [10, 10, 10])],
    ['hanging-knee-raise', 'Hanging Knee Raise', 'bw', same(0, [5, 5, 5])],
  ], ['จักรยาน', 10, '']),
  session('2026-12-04', 'UB', [
    ['smith-incline-press', 'Smith Incline Press', 'kg_side', same(15, [10, 8, 7, 7])],
    ['db-one-arm-row', 'DB One-arm Row', 'lbs', same(25, [13, 15, 13])],
    ['db-arnold-press', 'DB Arnold Press', 'lbs', same(10, [12, 12, 12])],
    ['chin-up', 'Chin-up', 'bw', same(0, [3, 4, 3])],
    ['db-overhead-triceps-ext', 'DB Overhead Triceps Ext', 'lbs', same(15, [15, 15, 15])],
    ['db-hammer-curl', 'DB Hammer Curl', 'lbs', same(10, [15, 15, 15])],
    ['db-rear-delt-fly', 'DB Rear Delt Fly', 'lbs', same(10, [12, 13, 12])],
  ], ['ลู่วิ่งเดินชัน', 10, 'incline15 pace4.0']),
  session('2026-12-08', 'LB', [
    ['smith-reverse-lunge', 'Smith Reverse Lunge', 'kg_side', same(5, [8, 8, 8, 9])],
    ['db-hip-thrust', 'DB Hip Thrust (สองขา)', 'lbs', same(15, [10, 11, 11]), 'เล่น hip thrust ปกติ'],
    ['db-single-leg-rdl', 'DB Single-leg RDL', 'lbs', [[15, 10], [20, 10], [20, 10]]],
    ['db-goblet-squat', 'DB Goblet Squat', 'lbs', same(20, [12, 12, 12])],
    ['db-single-leg-calf-raise', 'DB Single-leg Calf Raise', 'lbs', same(20, [10, 10, 10])],
  ], ['ลู่วิ่งเดินชัน', 10, '']),
  session('2026-12-09', 'UA', [
    ['smith-low-incline-press', 'Smith Low-incline Press', 'kg_side', same(15, [10, 10, 8, 7]), 'warm up+cool down 1 set 10 rep each (10kg each)'],
    ['pull-up', 'Pull-up', 'bw', same(0, [4, 4, 4, 3])],
    ['db-seated-overhead-press', 'DB Seated Overhead Press', 'lbs', same(15, [9, 10, 10])],
    ['inverted-row', 'Inverted Row', 'bw', same(0, [8, 8])],
    ['db-lateral-raise', 'DB Lateral Raise', 'lbs', same(15, [12, 12, 12])],
    ['db-curl', 'DB Curl', 'lbs', same(15, [10, 10, 10])],
    ['db-overhead-triceps-ext', 'DB Overhead Triceps Ext', 'lbs', same(25, [10, 7, 6])],
  ], ['จักรยาน', 10, '']),
  session('2026-12-12', 'LA', [
    ['smith-squat', 'Smith Squat', 'kg_side', same(15, [6, 6, 6, 6]), 'rest 2 min each set'],
    ['smith-good-morning', 'Smith Good Morning', 'kg_side', same(10, [7, 8, 8])],
    ['db-bulgarian-split-squat', 'DB Bulgarian Split Squat', 'lbs', same(10, [8, 8, 8])],
    ['smith-calf-raise', 'Smith Calf Raise', 'kg_side', same(15, [12, 12, 12]), 'จดไว้ 15kg'],
  ], ['จักรยาน', 10, '']),
]
