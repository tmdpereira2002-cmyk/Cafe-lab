#!/bin/bash
mkdir -p out; CHANNEL=1 node tests/device/server.mjs 8099 . biz > out/server.txt 2>&1 & appium --log-level error > out/appium.txt 2>&1 &
UDID=$(xcrun simctl list devices available -j | python3 -c "
import json,re,sys
best=None
for rt,ds in json.load(sys.stdin)['devices'].items():
    m=re.search(r'iOS-(\d+)-(\d+)',rt)
    for d in ds if m else []:
        if d['name'].startswith('$1'):
            k=((int(m[1]),int(m[2])),d['name'].endswith(' Pro') or '11-inch' in d['name'],d['name'])
            if best is None or k>best[0]: best=(k,d['udid'])
print(best[1])")
xcrun simctl list devices available | grep "$UDID"; defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b > /dev/null; sleep 5
WDA=$(ls -d wda/*.app 2> /dev/null | head -1)
LIMIT=3 node tests/device/ios.mjs "$1" "$UDID" out $WDA 2>&1 | tee "out/$1.txt"; code=${PIPESTATUS[0]}
tail -5 out/appium.txt; kill %1 %2; xcrun simctl shutdown "$UDID"; bash tests/device/pictures.sh; exit $code
