#!/bin/sh
# كوميت مأمون: بيرفض لو التحقق فشل، ويرفض لو مفيش تغيير فعلي في الملفات
# (السبب: كوميت f06d831 رسالته قالت إن تعديل اتعمل والكود مااتغيّرش — MISTAKES #53)
set -e
node scripts/verify.mjs
git add -A
if git diff --cached --quiet; then echo "مفيش تغيير فعلي — مفيش كوميت"; exit 1; fi
git commit -m "$1"
