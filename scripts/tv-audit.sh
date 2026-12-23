#!/bin/sh
L=luna://com.webos.applicationManager
ls2() { timeout 10 luna-send -n 1 "$@" </dev/null 2>/dev/null; }
echo "## sistema"
cat /etc/starfish-release; uptime
ls2 luna://com.webos.service.tv.systemproperty/getSystemInfo '{"keys":["modelName","firmwareVersion"]}' | grep -o '"modelName":"[^"]*"\|"firmwareVersion":"[^"]*"' | tr "\n" " "; echo
echo "hbchannel: $(grep -o '"version": *"[^"]*"' /media/developer/apps/usr/palm/applications/org.webosbrew.hbchannel/appinfo.json)"
echo "prefs webosbrew: $(ls /var/luna/preferences | grep webosbrew | tr "\n" " ")"
echo "init.d: $(ls -l /var/lib/webosbrew/init.d | awk 'NR>1{print $9"->"$11}' | tr "\n" " ")"
echo "failsafe flag: $(ls /var/luna/preferences/webosbrew_failsafe 2>/dev/null || echo nao)"
echo "## home"
echo "mount: $(grep -c ' /usr/palm/applications/com.webos.app.home ' /proc/mounts)  type: $(ls2 $L/getAppInfo '{"id":"com.webos.app.home"}' | grep -o '"type":"[^"]*"')"
echo "default home: $(ls2 luna://com.webos.settingsservice/getSystemSettings '{"category":"general","keys":["defaultApps"]}' | grep -o '"home":"[^"]*"')"
echo "fg: $(ls2 $L/getForegroundAppInfo '{}' | grep -o '"appId":"[^"]*"')"
echo "lg flutter: $(pgrep -f 'flutter-client -i com.webos.app.home' | tr "\n" " ")"
echo "bootfail: $(cat /media/developer/tvhome-bootfail 2>/dev/null || echo limpo)  disabled: $(ls /media/developer/tvhome-disabled 2>/dev/null || echo nao)"
echo "service procs: $(grep -l '[c]om.tvhome.app.service' /proc/[0-9]*/cmdline 2>/dev/null | wc -l)"
echo "svc log errors:"; grep -v -E "preload (off|on) |closed |start pid|watching|launch home|wake after|preload policy empty" /tmp/tvhome-svc.log | tail -8
echo "svc log lines: $(wc -l < /tmp/tvhome-svc.log)  loops: $(grep -c 'relaunch loop' /tmp/tvhome-svc.log)"
echo "## preload"
ls2 luna://com.webos.service.preloadmanager/getPreloadPolicy '{}' > /tmp/pp.json
python3 -c "import json;print('ligado:',[a['id'] for a in json.load(open('/tmp/pp.json'))['applications'] if a.get('isEnabled')])"
echo "## servicos LG"
for u in com.webos.service.mycar ai-inference-manager dmost ninfod rdxd service-logger voiceconductor voiceinput nudge user-context-manager uploadd remotelogger contentminer com.webos.service.familycare com.webos.service.ruleengine objectdetection remotediag; do printf "%s=%s " $u $(systemctl is-active $u.service); done; echo
for b in /usr/sbin/com.webos.service.mycar /usr/bin/com.webos.app.voice /usr/sbin/lg.thinqai.adapter /usr/sbin/sportsalarm /usr/sbin/iconnectivity /usr/sbin/uploadd /usr/sbin/performer /usr/sbin/nlpmanager /usr/sbin/amazon-alexa-adapter /usr/sbin/airessrvallocator /usr/sbin/voiceinput_hidraw /usr/sbin/voiceinput_network /usr/sbin/com.webos.service.camera2; do [ -e "$b" ] || continue; grep -q " $b " /proc/mounts || printf "SEM-STUB %s " $b; pgrep -f "^$b" >/dev/null && printf "RODANDO %s " $b; done; echo
echo "admanager: $(grep -c ' /usr/sbin/admanager ' /proc/mounts) stub (esperado 0)"
echo "## settings"
for c in option general; do ls2 luna://com.webos.settingsservice/getSystemSettings "{\"category\":\"$c\",\"keys\":[\"livePromotion\",\"webOSPromotionVideo\",\"promotionStreamer\",\"channelplus\",\"livePlus\",\"lifeOnScreenNotification\",\"homeAutoLaunch\",\"homePromotion\",\"noSignalScreenSaver\",\"screenSaverEnabled\",\"adCookie\",\"lmt\",\"sportsAlarm\",\"aiNudge\",\"screenSaverAd\",\"autoUpdate\",\"smartServiceAutoUpdate\",\"dbgLogUpload\",\"faultLogUpload\"]}" | grep -o '"settings":{[^}]*}' | sed "s/^/$c: /"; done
echo "## privacidade e lista da LG"
ls2 luna://com.webos.settingsservice/getSystemSettings '{"keys":["eulaInfoNetwork"]}' | python3 -c "import json,sys;print('acordos aceitos:',[x['id'] for x in json.load(sys.stdin)['settings']['eulaInfoNetwork']['eulaList'] if x.get('accepted')])"
echo "na lista da LG (esperado vazio): $(ls2 luna://com.webos.service.homelaunchpoints/listLaunchPoints '{}' | grep -o '"id": *"com.webos.app.\(sportsteamsettings\|lifeonscreen\)"' | tr "\n" " ")"
echo "fstrim: $(date -r /media/developer/tvhome-fstrim +%F 2>/dev/null || echo nunca)"
echo "## memoria e cpu"
grep zram0 /proc/swaps; grep -E "MemTotal|MemAvailable|SwapTotal|SwapFree" /proc/meminfo | tr -s " " | tr "\n" " "; echo
echo "running: $(ls2 $L/running '{}' | grep -o '"id":"[^"]*"' | cut -d'"' -f4 | tr "\n" " ")"
echo "top cpu:"; top -b -n 1 2>/dev/null | sed -n '1,4p;8,16p' | cut -c1-110
echo "D-state (kernel threads, load counts them): $(awk '$3=="D"' /proc/[0-9]*/stat 2>/dev/null | wc -l)"
echo "## disco"; df -h /media/developer /var /tmp 2>/dev/null | tail -3
echo "## rede"
ls2 luna://com.webos.service.connectionmanager/getStatus '{}' | python3 -c "import json,sys;d=json.load(sys.stdin);w=d.get('wifi',{});c=d.get('wired',{});print('cabo:',c.get('state'),c.get('ipAddress',''),' wifi:',w.get('state'),w.get('ssid',''),w.get('ipAddress',''),'internet:',w.get('onInternet') or c.get('onInternet'))"
echo "redes salvas: $(ls2 luna://com.webos.service.wifi/getprofilelist '{}' | python3 -c "import json,sys;print([p['wifiProfile'].get('ssid') for p in json.load(sys.stdin).get('profileList',[])])")"
echo "ads dns: doubleclick=$(nslookup doubleclick.net 2>/dev/null | tail -2 | grep -o 'Address[^:]*: *[0-9.]*' | head -1)  lgtvsdp=$(nslookup lgtvsdp.com 2>/dev/null | tail -2 | grep -o 'Address[^:]*: *[0-9.]*' | head -1)"
echo "portas abertas:"; netstat -ltn 2>/dev/null | awk 'NR>2{print $4}' | sed 's/.*://' | sort -n -u | tr "\n" " "; echo
echo "## erros recentes no sistema"
grep -i -E "segfault|crash|oom|killed process" /var/log/messages 2>/dev/null | tail -5 | cut -c1-180
ls /tmp/crashdump* /var/log/reports 2>/dev/null | head -3
