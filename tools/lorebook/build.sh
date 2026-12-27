#!/bin/sh
# สร้าง lorebook.js (หนังสือ 3 มิติ) ใหม่หลังแก้ book.js: npm i three esbuild แล้วรันไฟล์นี้
cd "$(dirname "$0")" && npx esbuild book.js --bundle --minify --format=esm --loader:.webp=dataurl --outfile=../../lorebook.js
