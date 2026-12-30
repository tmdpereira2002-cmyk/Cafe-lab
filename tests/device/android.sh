#!/bin/bash
mkdir -p out; node tests/device/server.mjs 8099 . biz > out/server.txt 2>&1 & sleep 2
adb shell dumpsys package com.android.chrome | grep versionName | head -1
node tests/device/android.mjs "$1" out 2>&1 | tee "out/$1.txt"; code=${PIPESTATUS[0]}
kill %1; bash tests/device/pictures.sh; exit $code
