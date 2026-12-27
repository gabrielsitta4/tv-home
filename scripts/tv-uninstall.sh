#!/bin/sh
APP_ID=com.tvhome.app
MENU_ID=com.tvhome.settings
KEYBINDS=/home/root/.config/lginputhook/keybinds.json
rm -f /var/lib/webosbrew/init.d/50-tvhome
[ -f /tmp/tvhome-svc.pid ] && kill -9 "$(cat /tmp/tvhome-svc.pid)" 2>/dev/null
rm -f /tmp/tvhome-svc.pid
sh /media/developer/apps/usr/palm/services/com.tvhome.app.service/lean.sh restore
grep -q " /usr/palm/applications/com.webos.app.home " /proc/mounts && umount /usr/palm/applications/com.webos.app.home
for m in /usr/palm/applications/com.webos.app.inputcommon/qml/UserInterfaceLayer/Containers/MainViewLayer/InputBanner/InputBanner.qml /mnt/lg/cmn_data/checkpoint/com.webos.app.inputcommon; do grep -q " $m " /proc/mounts && umount "$m"; done
rm -rf /tmp/checkpoint/com.webos.app.inputcommon /media/developer/tvhome-hdmi
QUICK=$(luna-send -n 1 luna://com.webos.settingsservice/getSystemSettings '{"category":"option","keys":["magicNum1","magicNum2","magicNum3","magicNum4","magicNum5","magicNum6","magicNum7","magicNum8","magicNum9"]}' </dev/null | node -e 'var s=JSON.parse(require("fs").readFileSync(0,"utf8")).settings||{},o={};Object.keys(s).forEach(function(k){if(s[k].id&&!s[k].override)o[k]={id:"",params:{},override:false}});if(Object.keys(o).length)console.log(JSON.stringify({category:"option",settings:o}))')
[ -n "$QUICK" ] && luna-send -n 1 luna://com.webos.settingsservice/setSystemSettings "$QUICK" </dev/null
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
