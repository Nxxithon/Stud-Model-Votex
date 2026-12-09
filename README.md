# Stud-Model-Votex

สตูดิโอ Three.js สำหรับ **Divine Flame Dragon** โมเดลมังกรสี่ขาแบบ low-poly ที่สร้างด้วยโค้ด มีปีก Seraphic และปีกพังผืดให้เปรียบเทียบ พร้อมท่าบิน Fire Breath และฉาก Volcanic Temple ที่เปิดปิด Bloom ได้

## เปิดโปรเจกต์

ดาวน์โหลด [ไฟล์ HTML เดียว](https://raw.githubusercontent.com/Nxxithon/Stud-Model-Votex/main/docs/index.html) แล้วเปิดด้วยเบราว์เซอร์ที่รองรับ WebGL ได้โดยตรง หรือเปิด [หน้า GitHub Pages](https://nxxithon.github.io/Stud-Model-Votex/) ไฟล์นี้รวม JavaScript และ CSS ไว้แล้ว

### โหมดพัฒนา

ใช้ Node.js 20.19+ หรือ 22.12+ ขึ้นไป

```sh
npm ci
npm run dev
```

เปิด URL ที่ Vite แสดงในเทอร์มินัล ใช้ `npm test` เพื่อตรวจโมเดลและแอนิเมชัน หรือ `npm run build` เพื่อสร้างเว็บสำหรับเผยแพร่

รัน `npm run build:standalone` เพื่อสร้าง `docs/index.html` ใหม่หลังแก้ซอร์ส

## Prompt และภาพอ้างอิง

- [Prompt สร้างมังกรครั้งแรก](docs/prompts/01-dragon-generation.md) มีข้อความต้นฉบับและภาพแบบมังกร
- [Prompt สร้างและแก้ปีก Seraphic](docs/prompts/02-seraphic-wing-revisions.md) มีข้อความต้นฉบับ คำขอแก้ไขตามลำดับ และภาพที่ใช้เทียบ
- [ไฟล์ภาพอ้างอิงทั้งหมด](docs/references/)

## โมเดลที่ส่งออก

- [มังกรปีก Seraphic พร้อมแอนิเมชันและ VFX](exports/divine-flame-dragon-full.glb)
- [มังกรปีกพังผืดพร้อมแอนิเมชันและ VFX](exports/divine-flame-dragon-membrane-full.glb)
- [โมดูลปีก Seraphic สี่ชิ้น](exports/seraphic-wings.glb) และ [โมดูลคู่ซ้าย](exports/seraphic-wings-left-pair.glb)
- [ไฟล์ GLB และ OBJ ทั้งหมด](exports/)

ในสตูดิโอ เลือก **Fly / Patrol** เพื่อเทียบระดับขา แล้วกด **Dragon + VFX** เพื่อส่งออกแอนิเมชันของระดับที่เลือก ฉากและ Bloom ใช้ในตัวแสดงผลของสตูดิโอ
