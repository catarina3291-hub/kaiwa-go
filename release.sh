#!/bin/sh
# Gắn số phiên bản mới vào index.html và version.txt để trình duyệt không dùng lại tệp cũ. Chạy trước mỗi lần đưa lên.
V=${1:-$(date -u +%y%m%d%H%M)}
sed -i -E "s/(src=\"[^\"?]+\.js|href=\"[^\"?]+\.css)(\?v=[0-9]+)?\"/\1?v=$V\"/g; s/KAIWA_VERSION = '[0-9]*'/KAIWA_VERSION = '$V'/" index.html
printf %s "$V" > version.txt; echo "$V"
