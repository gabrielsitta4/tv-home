#!/bin/sh
CATEGORIES="picture sound general option network time other lock caption"
OUT=/tmp/tvhome-backup
rm -rf $OUT
mkdir -p $OUT
for c in $CATEGORIES; do
	luna-send -n 1 luna://com.webos.settingsservice/getSystemSettings "{\"category\":\"$c\"}" </dev/null >$OUT/settings-$c.json 2>/dev/null
done
luna-send -n 1 luna://com.webos.service.eim/getAllInputStatus '{}' </dev/null >$OUT/inputs.json 2>/dev/null
luna-send -n 1 luna://com.webos.service.tv.systemproperty/getSystemInfo '{"keys":["modelName","firmwareVersion","sdkVersion"]}' </dev/null >$OUT/system.json 2>/dev/null
cp /media/developer/tvhome-prefs.json $OUT/ 2>/dev/null
cd /tmp && tar czf - tvhome-backup
