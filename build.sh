#!/bin/bash
# Build APK không cần Gradle. Chạy bằng Git Bash: bash build.sh
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"; TOOLS=/c/Users/Tinhnd/android-build
export JAVA_HOME="$TOOLS/jdk/$(ls $TOOLS/jdk | head -1)"; export PATH="$JAVA_HOME/bin:$PATH"
BT="$TOOLS/sdk/build-tools/34.0.0"; JAR="$TOOLS/sdk/platforms/android-34/android.jar"
B="$ROOT/build"; rm -rf "$B"; mkdir -p "$B/res" "$B/gen" "$B/cls" "$B/dex" "$B/assets"
cp "$ROOT"/docs/*.html "$ROOT"/docs/*.js "$ROOT"/docs/*.json "$ROOT"/docs/*.png "$B/assets/"
rm -f "$B/assets/sw.js"
"$BT/aapt2.exe" compile --dir "$ROOT/android/res" -o "$B/res/res.zip"
"$BT/aapt2.exe" link -I "$JAR" --manifest "$ROOT/android/AndroidManifest.xml" -A "$B/assets" \
  --java "$B/gen" -o "$B/unsigned.apk" "$B/res/res.zip"
# Đường dẫn dự án có dấu cách: chạy javac/d8 bằng đường dẫn tương đối
cd "$ROOT"
javac -encoding UTF-8 --release 8 -Xlint:-options -classpath "$JAR" -d build/cls android/src/vn/giamcan/app/*.java build/gen/vn/giamcan/app/R.java
cd "$B/cls"
"$BT/d8.bat" --release --min-api 24 --lib "$JAR" --output ../dex $(find . -name '*.class')
cd "$ROOT"
(cd "$B/dex" && jar uf "$B/unsigned.apk" classes.dex)
"$BT/zipalign.exe" -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
KS="$ROOT/android/release.keystore"
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass giamcan123 -keypass giamcan123 -alias app \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=ThucDonGiamCan" >/dev/null 2>&1
"$BT/apksigner.bat" sign --ks "$KS" --ks-pass pass:giamcan123 --ks-key-alias app --out "$ROOT/VuaDu.apk" "$B/aligned.apk"
"$BT/apksigner.bat" verify "$ROOT/VuaDu.apk" && echo "OK: $ROOT/VuaDu.apk"
