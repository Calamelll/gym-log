# Gym Log

PWA สำหรับจดการเล่นเวท Upper/Lower 4 วัน ออกแบบสำหรับ iPhone ใช้ได้แม้ไม่มีเน็ต ข้อมูลเก็บในเครื่อง (IndexedDB)

## ฟีเจอร์
- เสนอวันถัดไปตามรอบ (Upper A → Lower A → Upper B → Lower B) สลับวันเองได้
- จดทีละเซ็ต น้ำหนัก/ครั้งเติมจากครั้งก่อน กด ✓ แล้วจับเวลาพักอัตโนมัติ
- หน่วยตามท่า: Smith = kg/ข้าง, ดัมเบล = lbs/ลูก, บอดี้เวท = +kg ถ่วง
- ป้าย ↑ เมื่อครั้งก่อนทำครบเพดานทุกเซ็ต พร้อมเติมน้ำหนักใหม่ให้ (ดัมเบลเต็มแล้วจะบอกให้ลงช้าแทน)
- แก้โปรแกรมในแอป · คาร์ดิโอ · วอร์มอัพ/คูลดาวน์วันขา
- ประวัติรายวัน/รายท่า + กราฟ
- Export/Import JSON และ Export CSV

## Dev
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output: dist/
```

Stack: Vite + React + TypeScript, Dexie (IndexedDB), vite-plugin-pwa

## Deploy (Vercel)
1. vercel.com → Add New → Project → Import repo นี้
2. Framework: Vite (ตรวจให้อัตโนมัติ) → Deploy
3. ทุกครั้งที่ push ขึ้น `main` จะ deploy ใหม่เอง แอปในมือถืออัปเดตตอนเปิดครั้งถัดไป

## ติดตั้งบน iPhone
เปิด URL ใน **Safari** → ปุ่มแชร์ → **Add to Home Screen** แล้วเปิดจากไอคอนเท่านั้น
(ถ้าใช้ในแท็บ Safari ธรรมดา iOS อาจลบข้อมูลถ้าไม่ได้เปิดนาน) และกดสำรองข้อมูลในแท็บตั้งค่าเป็นระยะ
