#!/bin/sh
UNITS="com.webos.service.mycar ai-inference-manager dmost ninfod rdxd service-logger voiceconductor voiceinput nudge user-context-manager uploadd remotelogger contentminer aiservice cis com.webos.service.pushclient iot-client com.webos.service.buddyconnector chromecast-provisioning com.webos.service.familycare com.webos.service.ruleengine objectdetection remotediag"
BINARIES="/usr/sbin/com.webos.service.mycar /usr/bin/com.webos.app.voice /usr/sbin/lg.thinqai.adapter /usr/sbin/sportsalarm /usr/sbin/iconnectivity /usr/sbin/uploadd /usr/sbin/performer /usr/sbin/nlpmanager /usr/sbin/acr2 /usr/sbin/adoverlay-service /usr/palm/services/com.webos.service.iotclient/iot-client /usr/sbin/iot-proxy /usr/palm/services/com.webos.service.buddyconnector/com.webos.service.buddyconnector /usr/sbin/tts /media/system/apps/usr/palm/services/com.webos.chromecast.cell/com.webos.chromecast.cell /usr/sbin/amazon-alexa-adapter /usr/sbin/airessrvallocator /usr/sbin/voiceinput_hidraw /usr/sbin/voiceinput_network /usr/sbin/com.webos.service.camera2 /mnt/lg/cmn_data/admanager/cookie/ad_cookie /usr/palm/services/com.webos.service.familycare/index.js /usr/bin/vtCaptureTestSuite"
UNSTUBBED="/usr/sbin/admanager"
SETTINGS_OFF='{"category":"general","settings":{"adCookie":"off","lmt":"on","sportsAlarm":"off","aiNudge":"off","screenSaverAd":"off","homeAutoLaunch":"on","homePromotion":"off","noSignalScreenSaver":"off","screenSaverEnabled":"off","welcomeFeature":"off"}}'
SETTINGS_ON='{"category":"general","settings":{"adCookie":"on","lmt":"off","sportsAlarm":"on","aiNudge":"on","screenSaverAd":"on","homeAutoLaunch":"on","homePromotion":"on","noSignalScreenSaver":"on","screenSaverEnabled":"on","welcomeFeature":"on"}}'
OPTION_OFF='{"category":"option","settings":{"channelplus":"off","livePlus":"off","livePromotion":"off","webOSPromotionVideo":"off","promotionStreamer":"off","miracastOverlayAdRecovery":"off","bannerPosition":"none","lifeOnScreenNotification":false,"dbgLogUpload":false,"faultLogUpload":false,"usageCare":false,"watchedListCollection":"off","thirdPartyCookie":"off","hbbTV":"off","hbbTvDnt":"on","hbbTvDeviceId":"off"}}'
OPTION_ON='{"category":"option","settings":{"channelplus":"on","livePlus":"on","livePromotion":"on","webOSPromotionVideo":"on","promotionStreamer":"on","miracastOverlayAdRecovery":"on","lifeOnScreenNotification":true,"dbgLogUpload":true,"faultLogUpload":true,"usageCare":true,"watchedListCollection":"on","thirdPartyCookie":"on","hbbTvDnt":"off","hbbTvDeviceId":"on"}}'
SUPPORT_OFF='{"category":"support","settings":{"softwareUpdateEnable":"false"}}'
SUPPORT_ON='{"category":"support","settings":{"softwareUpdateEnable":"true"}}'
UPDATE_CACHE="/mnt/lg/cmn_data/swupdate/Image_Update_Info.xml /mnt/lg/cmn_data/swupdate/Package_Update_Info.xml"
SOCKETS="cups-lpd"
BLOCKED_APPS="com.webos.app.lgchannels com.webos.app.sportsteamsettings com.webos.app.homeconnect com.webos.app.lifeonscreen amazon.alexa.view com.webos.app.camera com.webos.app.mediadiscovery com.webos.app.adapp com.webos.app.adhdmi1 com.webos.app.adhdmi2 com.webos.app.adhdmi3 com.webos.app.adhdmi4 com.webos.app.adoverlay com.webos.app.adoverlayex com.webos.app.videoads com.webos.app.overlaycontainer com.webos.app.overlaycontainerex com.webos.app.overlaycontainerhdmi1 com.webos.app.overlaycontainerhdmi2 com.webos.app.overlaycontainerhdmi3 com.webos.app.overlaycontainerhdmi4 com.webos.app.fooddelivery com.webos.app.fooddeliveryex com.webos.app.fooddeliveryhdmi1 com.webos.app.fooddeliveryhdmi2 com.webos.app.fooddeliveryhdmi3 com.webos.app.fooddeliveryhdmi4 com.webos.app.universalqcard com.webos.app.similarlist com.webos.app.assistant com.webos.app.aiplatform com.webos.app.aiplatformsupport com.webos.app.dangbei-overlay amazon.alexapr yandex.alice com.webos.chromecast com.webos.chromecast-settings com.webos.app.roomconnect com.webos.app.roomconnect-full com.webos.app.acrcomponent com.webos.app.acrhdmi1 com.webos.app.acrhdmi2 com.webos.app.acrhdmi3 com.webos.app.acrhdmi4 com.webos.app.acroverlay com.webos.app.livepick com.webos.app.dangbei-card"
OTHER_OFF='{"category":"other","settings":{"contentRecommendation":"off"}}'
OTHER_ON='{"category":"other","settings":{"contentRecommendation":"on"}}'
HIDDEN_LAUNCH_POINTS="com.webos.app.sportsteamsettings_default com.webos.app.lifeonscreen_default"
WITHDRAWN_AGREEMENTS="S_ADG S_VNG S_TAG S_MKT"
ZRAM_SIZE=512M
TRIM_STAMP=/media/developer/tvhome-fstrim
TRIM_MOUNTS="/var /media /mnt/lg/db8"

grep -q " /usr/palm/applications/com.webos.app.home " /proc/mounts || SETTINGS_OFF=$(echo "$SETTINGS_OFF" | sed 's/"homeAutoLaunch":"on"/"homeAutoLaunch":"off"/')
KEEP=$(cat /media/developer/tvhome-lean-keep 2>/dev/null)
without_kept() {
	for w in $1; do
		kept=
		for k in $KEEP; do case "$w" in *"$k"*) kept=1 ;; esac; done
		[ -n "$kept" ] || printf '%s ' "$w"
	done
}
UNITS=$(without_kept "$UNITS")
BINARIES=$(without_kept "$BINARIES")
BLOCKED_APPS=$(without_kept "$BLOCKED_APPS")

MASK_DIR=/run/systemd/transient
RELOADING_FLAG=/tmp/tvhome-reloading-units

ls2() { timeout 10 luna-send -n 1 "$@" </dev/null >/dev/null 2>&1; }

reload_keeping_apps() {
	mkdir -p "$MASK_DIR/lsm-ready.service.d"
	printf '[Unit]\nConditionPathExists=!%s\n' "$RELOADING_FLAG" > "$MASK_DIR/lsm-ready.service.d/tvhome.conf"
	touch "$RELOADING_FLAG"
	(systemctl daemon-reload; sleep 15; rm -f "$RELOADING_FLAG") >/dev/null 2>&1 &
}

mask_units() {
	mkdir -p "$MASK_DIR"
	changed=
	for u in $UNITS; do
		[ -L "$MASK_DIR/$u.service" ] && continue
		ln -sf /dev/null "$MASK_DIR/$u.service"
		changed=1
	done
	[ -n "$changed" ] && reload_keeping_apps
}

unmask_units() {
	for u in $UNITS; do
		rm -f "$MASK_DIR/$u.service"
	done
	systemctl daemon-reload
}

block_list() {
	dir=/var/preferences/com.webos.applicationManager/blockedSystemAppList
	file=$(ls "$dir"/*.json 2>/dev/null | head -1)
	[ -n "$file" ] || file=$dir/BRA.json
	mkdir -p "$dir"
	python3 - "$file" "$1" $BLOCKED_APPS <<'PY2'
import json, sys
path, mode, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
try:
    cur = json.load(open(path)).get("blocked_system_applist", [])
except Exception:
    cur = []
new = [i for i in cur if i not in ids] + (ids if mode == "add" else [])
if new != cur:
    json.dump({"blocked_system_applist": new}, open(path, "w"))
    print("changed")
PY2
	ls2 luna://com.webos.applicationManager/blockSystemApp '{"id":"com.webos.app.discovery"}'
	ls2 luna://com.webos.applicationManager/releaseBlockSystemApp '{"id":"com.webos.app.discovery"}'
	ids=
	[ "$1" = add ] && ids=$(printf '"%s",' $BLOCKED_APPS)
	ls2 luna://com.webos.service.config/setConfigs "{\"configs\":{\"profile.blockedAppList\":[${ids%,}]}}"
}

withdraw_agreements() {
	python3 - $WITHDRAWN_AGREEMENTS <<'PY3'
import json, subprocess, sys
withdraw = set(sys.argv[1:])
def luna(method, params):
    out = subprocess.run(["luna-send", "-n", "1", "luna://com.webos.settingsservice/" + method, json.dumps(params)], stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=10).stdout
    return json.loads(out or "{}")
docs = luna("getSystemSettings", {"keys": ["eulaInfoNetwork"]}).get("settings", {}).get("eulaInfoNetwork")
flags = luna("getSystemSettings", {"keys": ["eulaStatus"]}).get("settings", {}).get("eulaStatus")
if not docs or not flags or not any(d.get("id") in withdraw and d.get("accepted") for d in docs.get("eulaList", [])):
    sys.exit(0)
groups = json.load(open("/var/palm/license/eulaInfoNetwork.json"))["eulaMappingList"]["eulaInfo"]
for d in docs["eulaList"]:
    if d.get("id") in withdraw:
        d["accepted"] = False
for g in groups:
    if withdraw & set(g.get("mandatory", [])) and g.get("settingKey") in flags:
        flags[g["settingKey"]] = False
luna("setSystemSettings", {"settings": {"eulaInfoNetwork": docs, "eulaStatus": flags}})
print("agreements withdrawn")
PY3
}

zram_on() {
	[ -b /dev/zram0 ] || return 0
	grep -q '^/dev/zram0 ' /proc/swaps && return 0
	[ "$(cat /sys/block/zram0/disksize)" = 0 ] || return 0
	echo lz4 > /sys/block/zram0/comp_algorithm
	echo $ZRAM_SIZE > /sys/block/zram0/disksize
	mkswap /dev/zram0 >/dev/null && swapon -p 10 /dev/zram0
	echo 0 > /proc/sys/vm/page-cluster
}

zram_off() {
	grep -q '^/dev/zram0 ' /proc/swaps || return 0
	swapoff /dev/zram0 && echo 1 > /sys/block/zram0/reset
}

trim_weekly() {
	[ -n "$(find "$TRIM_STAMP" -mtime -7 2>/dev/null)" ] && return 0
	touch "$TRIM_STAMP"
	(for m in $TRIM_MOUNTS; do fstrim "$m"; done >/dev/null 2>&1 &)
}

apply() {
	zram_on
	mask_units
	stopping=
	for u in $UNITS; do
		systemctl is-active --quiet "$u.service" || continue
		systemctl stop --no-block "$u.service"
		stopping="$stopping $u.service"
	done
	for b in $BINARIES; do
		[ -f "$b" ] || continue
		grep -q " $b " /proc/mounts || mount --bind /dev/null "$b"
		for p in $(pgrep -f "(^| )$b( |$)"); do kill -9 "$p" 2>/dev/null; done
	done
	for b in $UNSTUBBED; do
		grep -q " $b " /proc/mounts && umount "$b"
	done
	for s in $SOCKETS; do
		systemctl is-active --quiet "$s.socket" && timeout 10 systemctl stop "$s.socket"
	done
	for lp in $HIDDEN_LAUNCH_POINTS; do
		ls2 luna://com.webos.service.homelaunchpoints/hideLaunchPoint "{\"launchPointId\":\"$lp\"}"
	done
	ls2 luna://com.webos.settingsservice/setSystemSettings "$SETTINGS_OFF"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$OPTION_OFF"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$OTHER_OFF"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$SUPPORT_OFF"
	rm -f $UPDATE_CACHE
	ls2 luna://com.webos.service.wifi/p2p/setstate '{"listenState":"disabled"}'
	running=$(timeout 10 luna-send -n 1 luna://com.webos.applicationManager/running '{}' </dev/null 2>/dev/null | tr -d ' ')
	case "$running" in *'"running":'*) ;; *) running=all ;; esac
	for a in $BLOCKED_APPS; do
		case "$running" in all|*"\"id\":\"$a\""*) ls2 luna://com.webos.applicationManager/closeByAppId "{\"id\":\"$a\"}" ;; esac
	done
	block_list add
	withdraw_agreements
	trim_weekly
	[ -n "$stopping" ] && systemctl kill -s KILL $stopping 2>/dev/null
	echo "lean applied"
}

restore() {
	zram_off
	for b in $BINARIES; do
		grep -q " $b " /proc/mounts && umount "$b"
	done
	unmask_units
	for u in $UNITS; do
		systemctl start "$u.service" 2>/dev/null
	done
	for s in $SOCKETS; do
		systemctl start "$s.socket" 2>/dev/null
	done
	for lp in $HIDDEN_LAUNCH_POINTS; do
		ls2 luna://com.webos.service.homelaunchpoints/unhideLaunchPoint "{\"launchPointId\":\"$lp\"}"
	done
	ls2 luna://com.webos.settingsservice/setSystemSettings "$SETTINGS_ON"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$OPTION_ON"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$OTHER_ON"
	ls2 luna://com.webos.settingsservice/setSystemSettings "$SUPPORT_ON"
	ls2 luna://com.webos.service.wifi/p2p/setstate '{"listenState":"enabled"}'
	block_list remove
	echo "lean restored"
}

case "$1" in
	restore) restore ;;
	wanted-settings) printf '%s\n%s\n%s\n%s\n' "$SETTINGS_OFF" "$OPTION_OFF" "$OTHER_OFF" "$SUPPORT_OFF" ;;
	*) apply ;;
esac
