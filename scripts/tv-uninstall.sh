#!/bin/sh
APP_ID=com.tvhome.app
MENU_ID=com.tvhome.settings
KEYBINDS=/home/root/.config/lginputhook/keybinds.json
rm -f /var/lib/webosbrew/init.d/50-tvhome
[ -f /tmp/tvhome-svc.pid ] && kill -9 "$(cat /tmp/tvhome-svc.pid)" 2>/dev/null
rm -f /tmp/tvhome-svc.pid
sh /media/developer/apps/usr/palm/services/com.tvhome.app.service/lean.sh restore
grep -q " /usr/palm/applications/com.webos.app.home " /proc/mounts && umount /usr/palm/applications/com.webos.app.home
rm -f /var/luna-service2-dev/roles.d/com.tvhome.homepage.app.json /var/luna-service2-dev/client-permissions.d/com.tvhome.homepage.app.json /var/luna-service2-dev/manifests.d/com.tvhome.homepage.json
luna-send -n 1 luna://com.webos.service.config/setConfigs '{"configs":{"profile.blockedAppList":["com.tvhome.rescan"]}}' </dev/null; sleep 2
luna-send -n 1 luna://com.webos.service.config/setConfigs '{"configs":{"profile.blockedAppList":[]}}' </dev/null
luna-send -n 1 luna://com.webos.applicationManager/blockSystemApp '{"id":"com.webos.app.home"}' </dev/null
luna-send -n 1 luna://com.webos.applicationManager/releaseBlockSystemApp '{"id":"com.webos.app.home"}' </dev/null
luna-send -n 1 luna://com.webos.applicationManager/setDefaultApp '{"category":"home","appId":"com.webos.app.home"}' </dev/null
luna-send -n 1 luna://com.webos.service.eim/deleteDevice "{\"appId\":\"$APP_ID\"}" </dev/null
luna-send -n 1 luna://com.webos.service.eim/setLastInput '{"type":"HDMI_1","appId":"com.webos.app.hdmi1"}' </dev/null
[ -f $KEYBINDS ] && node -e 'var fs=require("fs"),f=process.argv[1],b=JSON.parse(fs.readFileSync(f));if((b[139]||{}).id===process.argv[2])delete b[139];[1037,1038,1039,1042,1043,1045].forEach(function(k){if((b[k]||{}).action==="ignore")delete b[k];});fs.writeFileSync(f,JSON.stringify(b));' $KEYBINDS $MENU_ID </dev/null
luna-send -n 1 luna://com.webos.appInstallService/dev/remove "{\"id\":\"$MENU_ID\",\"subscribe\":false}" </dev/null
luna-send -n 1 luna://com.webos.appInstallService/dev/remove "{\"id\":\"$APP_ID\",\"subscribe\":false}" </dev/null
echo "removed $APP_ID and $MENU_ID; LG home is back"
