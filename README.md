# Turntable · Now Playing

หน้าจอ "กำลังเล่น" ของ Spotify แบบเครื่องเล่นแผ่นเสียง ใช้เป็นรีโมตบนแท็บเล็ต
(ทำมาสำหรับ Panasonic Toughpad FZ-M1) เพลงเล่นที่ลำโพงผ่าน Spotify Connect
หน้านี้แค่แสดงผลและสั่ง เล่น / หยุด / ข้าม / เลื่อนเพลง / ปรับเสียง / เปลี่ยนลำโพง

ไม่ต้อง build ไม่มี server เป็น HTML + CSS + JavaScript ธรรมดา เปิดจาก GitHub Pages ได้เลย

- ลิงก์หน้าเว็บ: https://yinchii-yoohoo.github.io/Project-Playground/
- Redirect URI สำหรับ Spotify: `https://yinchii-yoohoo.github.io/Project-Playground/`
  (ตัวพิมพ์ใหญ่-เล็กต้องตรง และต้องมี `/` ตัวท้าย)

> repo นี้เคยเก็บโค้ดเก่าของ JAI (Next.js + Cloudflare) ตอนนี้ลบออกแล้ว
> ถ้าต้องการดูโค้ดเก่า ดูได้จากประวัติ git ก่อนคอมมิตที่ย้ายแอปนี้เข้ามา

## ตั้งค่าครั้งแรก

### 1. เปิด GitHub Pages
1. ถ้า repo เป็น Private ต้องเปลี่ยนเป็น Public ก่อน (GitHub Pages ฟรีใช้ได้เฉพาะ repo Public เว้นแต่มี GitHub Pro)
   ที่ **Settings > General > Danger Zone > Change visibility**
2. ใน repo นี้ ไปที่ **Settings > Pages**
3. Source เลือก **Deploy from a branch**, Branch เลือก **main** และ **/ (root)** แล้วกด Save
4. รอสักครู่ จะได้ลิงก์ `https://yinchii-yoohoo.github.io/Project-Playground/`

### 2. สร้างแอปใน Spotify Developer (ทำเองด้วยบัญชี Spotify ของคุณ)
1. เข้า https://developer.spotify.com/dashboard แล้วล็อกอิน
2. กด **Create app** ตั้งชื่ออะไรก็ได้ เช่น Turntable
3. ช่อง **Redirect URIs** ใส่ `https://yinchii-yoohoo.github.io/Project-Playground/` ให้ตรงทุกตัว รวม `/` ตัวท้าย
   (หน้าเว็บจะโชว์ลิงก์ที่ถูกต้องให้ก๊อปอยู่แล้ว)
4. ติ๊ก **Web API** แล้วกด Save
5. เปิด **Settings** ของแอป ก๊อป **Client ID** (ไม่ต้องใช้ Client secret)

### 3. เชื่อมต่อบนแท็บเล็ต
1. เปิด https://yinchii-yoohoo.github.io/Project-Playground/ ใน Chrome หรือ Edge
2. วาง Client ID แล้วกด **เชื่อมต่อ Spotify** จากนั้นกดยอมรับในหน้าของ Spotify
3. กดปุ่มเต็มจอที่มุมขวาบน หรือใน Edge เลือก เมนู > Apps > Install this site as an app

## ข้อจำกัดที่ควรรู้
- **ลำโพง Google Home / Nest:** Spotify ไม่ส่งลำโพง Google Cast ที่ไม่ได้เล่นอยู่มาให้แอปภายนอก
  ต้องเริ่มเล่นไปที่ลำโพงจากแอป Spotify ในมือถือก่อนหนึ่งครั้ง หลังจากนั้นหน้านี้ควบคุมต่อได้
- **Development Mode ของ Spotify:** แอปที่สร้างเองใช้ได้ไม่เกิน 5 บัญชี และเจ้าของต้องมี Premium
  ถ้าสั่งแล้วขึ้นว่าไม่อนุญาต ให้เพิ่มอีเมลบัญชีตัวเองในเมนู User Management ของแอป
- **แผ่นหมุน:** Spotify ไม่มี API ภาพแผ่นเสียงหมุนหรือวิดีโอ Canvas ให้แอปภายนอก
  การหมุนในหน้านี้ทำขึ้นเองด้วย CSS (33⅓ รอบต่อนาที) หยุดเมื่อกด pause

## โครงสร้าง
```
index.html               หน้าเดียว
css/base.css             ปุ่ม เมนูตั้งค่า เมนูลำโพง ที่ใช้ทุกธีม
css/themes/turntable.css ธีมเครื่องเล่นแผ่นเสียง
js/auth.js               ล็อกอิน Spotify แบบ PKCE (ไม่มี client secret)
js/spotify.js            เรียก Spotify Web API เฉพาะส่วน player
js/player-store.js       ชั้นข้อมูล: ดึงสถานะทุก 3 วินาที แล้วคำนวณเวลาเพลงเอง
js/demo.js               โหมดตัวอย่าง ไม่ต้องต่อ Spotify
js/themes/index.js       รายชื่อธีม
js/themes/turntable.js   ธีมเครื่องเล่นแผ่นเสียง
```

### เพิ่มธีมใหม่ (เช่น เทปคาสเซ็ตต์)
สร้าง `js/themes/cassette.js` ที่มีฟังก์ชัน `mount`, `update`, `tick`, `unmount` แบบเดียวกับ
`turntable.js` เพิ่มไฟล์ CSS แล้วใส่ไว้ใน `js/themes/index.js` ธีมไม่ต้องรู้เรื่อง Spotify เลย
