#!/bin/sh
PKG=com.tvhome.app
HOME_ID=com.webos.app.home
SVCDIR=/media/developer/apps/usr/palm/services/$PKG.service
APPDIR=/media/developer/apps/usr/palm/applications/$PKG
STAGE=/media/developer/tvhome-home
TARGET=/usr/palm/applications/$HOME_ID
ELEVATE=/media/developer/apps/usr/palm/services/org.webosbrew.hbchannel.service/elevate-service
L=luna://com.webos.applicationManager
FAIL_FILE=/media/developer/tvhome-bootfail
DISABLED_FILE=/media/developer/tvhome-disabled
HDMI_QML=/usr/palm/applications/com.webos.app.inputcommon/qml/UserInterfaceLayer/Containers/MainViewLayer/InputBanner/InputBanner.qml
HDMI_SNAPSHOT=/mnt/lg/cmn_data/checkpoint/com.webos.app.inputcommon
HDMI_STAGE=/media/developer/tvhome-hdmi
MAX_FAILED_BOOTS=2

mark() { echo "[$(cut -d" " -f1 /proc/uptime)] $1"; }
service_pids() {
	for d in /proc/[0-9]*; do
		c=$(cat "$d/cmdline" 2>/dev/null | tr '\0' ' ')
		case "$c" in "/usr/bin/node service.js"*|"$PKG.service "*) echo "${d#/proc/}" ;; esac
	done
}
ls2() { timeout 10 luna-send -n 1 "$@" </dev/null 2>/dev/null; }
home_type() { ls2 $L/getAppInfo "{\"id\":\"$HOME_ID\"}" | grep -o '"type":"[^"]*"' | cut -d'"' -f4; }
front_app() { ls2 $L/getForegroundAppInfo '{}' | sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p'; }
lg_home_pids() { pgrep -f "flutter-client -i $HOME_ID|^/usr/bin/$HOME_ID"; }
NATIVE_HOME=
detect_native() {
	grep -q " $TARGET " /proc/mounts && umount "$TARGET"
	grep -q '"type": *"native"' "$TARGET/appinfo.json" && NATIVE_HOME=1
}
LS2DEV=/var/luna-service2-dev
reread_home() {
	if [ -n "$NATIVE_HOME" ]; then
		ls2 luna://com.webos.service.config/setConfigs '{"configs":{"profile.blockedAppList":["com.tvhome.rescan"]}}' >/dev/null
		sleep 2
		ls2 luna://com.webos.service.config/setConfigs '{"configs":{"profile.blockedAppList":[]}}' >/dev/null
		return
	fi
	ls2 $L/blockSystemApp "{\"id\":\"$HOME_ID\"}" >/dev/null
	for i in 1 2 3; do ls2 $L/releaseBlockSystemApp "{\"id\":\"$HOME_ID\"}" | grep -q '"returnValue":true' && return; sleep 1; done
}

grant_home_page() {
	[ -n "$NATIVE_HOME" ] || return 0
	[ -f $LS2DEV/manifests.d/com.tvhome.homepage.json ] && return 0
	echo '{"appId":"com.webos.app.home","type":"regular","allowedNames":["com.webos.app.home-*"],"trustLevel":"","permissions":[{"service":"com.webos.app.home-*","outbound":["*"]}]}' > $LS2DEV/roles.d/com.tvhome.homepage.app.json
	echo '{"com.webos.app.home-*":["public","com.tvhome.app.service.group"]}' > $LS2DEV/client-permissions.d/com.tvhome.homepage.app.json
	echo '{"version":"1.0.0","id":"com.tvhome.homepage","roleFiles":["/var/luna-service2-dev/roles.d/com.tvhome.homepage.app.json"],"clientPermissionFiles":["/var/luna-service2-dev/client-permissions.d/com.tvhome.homepage.app.json"]}' > $LS2DEV/manifests.d/com.tvhome.homepage.json
	timeout 20 ls-control scan-services >/dev/null 2>&1
}

take_over() {
	grep -q " $TARGET " /proc/mounts && umount "$TARGET"
	rm -rf "$STAGE"
	cp -a "$APPDIR" "$STAGE" || return 1
	node -e 'var fs=require("fs"),m=JSON.parse(fs.readFileSync(process.argv[1])),our=JSON.parse(fs.readFileSync(process.argv[2]));["splashBackground","noSplashOnLaunch","nativeLifeCycleInterfaceVersion","envVars"].forEach(function(k){delete m[k];});m.type="web";m.main="index.html";m.transparent=false;m.bgColor=our.bgColor;m.appCategory=["home"];fs.writeFileSync(process.argv[2],JSON.stringify(m,null,4));' "$TARGET/appinfo.json" "$STAGE/appinfo.json" || return 1
	mount --bind "$STAGE" "$TARGET" || return 1
	reread_home
	i=0
	while [ $i -lt 20 ] && [ "$(home_type)" != web ]; do sleep 1; i=$((i + 1)); done
	[ "$(home_type)" = web ] && return 0
	echo "TV did not take the overlay, falling back"
	umount "$TARGET"
	reread_home
	return 1
}

unstyle_hdmi() {
	for m in "$HDMI_QML" "$HDMI_SNAPSHOT"; do grep -q " $m " /proc/mounts && umount "$m"; done
	rm -rf /tmp/checkpoint/com.webos.app.inputcommon
}

style_hdmi() {
	unstyle_hdmi
	mkdir -p "$HDMI_STAGE/snapshot"
	node "$SVCDIR/hdmi/patch.js" "$HDMI_QML" "$HDMI_STAGE/InputBanner.qml" "$SVCDIR/hdmi/card.js" || return 1
	made_from=$(cat /etc/starfish-release "$HDMI_STAGE/InputBanner.qml" "$SVCDIR"/hdmi/* | md5sum)
	if [ "$made_from" != "$(cat "$HDMI_STAGE/made-from" 2>/dev/null)" ]; then
		rm -rf "$HDMI_STAGE/snapshot"
		mkdir "$HDMI_STAGE/snapshot"
		echo "$made_from" > "$HDMI_STAGE/made-from"
	fi
	[ ! -d "$HDMI_SNAPSHOT" ] || mount --bind "$HDMI_STAGE/snapshot" "$HDMI_SNAPSHOT" || return 1
	mount --bind "$HDMI_STAGE/InputBanner.qml" "$HDMI_QML"
}

drop_old_hdmi() {
	for id in $(ls2 $L/running '{}' | grep -o 'com\.webos\.app\.hdmi[0-9]' | sort -u); do
		ls2 $L/closeByAppId "{\"id\":\"$id\"}" >/dev/null
	done
	sleep 1
	pkill -f "^/usr/bin/com.webos.app.inputcommon"
}

stop_lg_home() {
	[ -n "$(lg_home_pids)" ] || return 0
	ls2 $L/closeByAppId "{\"id\":\"$HOME_ID\"}" >/dev/null
	w=0
	while [ $w -lt 8 ] && [ -n "$(lg_home_pids)" ]; do
		sleep 1
		w=$((w + 1))
		[ $w -eq 2 ] && kill $(lg_home_pids) 2>/dev/null
	done
	sleep 2
}

disable_home() {
	echo "$1: disabling custom home"
	touch "$DISABLED_FILE"
	[ -f /tmp/tvhome-svc.pid ] && kill -9 "$(cat /tmp/tvhome-svc.pid)" 2>/dev/null
	sh "$SVCDIR/lean.sh" restore
	unstyle_hdmi
	grep -q " $TARGET " /proc/mounts && umount "$TARGET"
	reread_home
	ls2 $L/setDefaultApp "{\"category\":\"home\",\"appId\":\"$HOME_ID\"}" >/dev/null
	ls2 $L/launch "{\"id\":\"$HOME_ID\"}" >/dev/null
}

main() {
	mark start
	[ -f "$SVCDIR/service.js" ] || exit 0
	[ -f "$DISABLED_FILE" ] && { echo "disabled"; exit 0; }
	if ls /tmp/usb/*/*/TVHOME_REVERT /tmp/usb/*/TVHOME_REVERT >/dev/null 2>&1; then
		disable_home "rescue usb"
		exit 0
	fi
	fails=$(cat "$FAIL_FILE" 2>/dev/null || echo 0)
	if [ "$fails" -ge "$MAX_FAILED_BOOTS" ]; then
		disable_home "$fails boots without the home loading"
		rm -f "$FAIL_FILE"
		exit 0
	fi
	echo $((fails + 1)) > "$FAIL_FILE"
	[ -x "$ELEVATE" ] && "$ELEVATE" $PKG.service >/dev/null 2>&1
	mark elevated
	style_hdmi && mark "hdmi card on"
	detect_native
	grant_home_page
	if take_over; then
		mark "took over"
		MODE=--takeover
		ls2 $L/setDefaultApp "{\"category\":\"home\",\"appId\":\"$HOME_ID\"}" >/dev/null
		stop_lg_home
		mark "lg home stopped"
	else
		MODE=
		ls2 $L/setDefaultApp "{\"category\":\"home\",\"appId\":\"$PKG\"}" >/dev/null
	fi
	echo "mode: ${MODE:-dev-home}"
	export NODE_PATH=/usr/lib/node_modules:/usr/lib/nodejs
	cd "$SVCDIR"
	[ -n "$MODE" ] && APP=$HOME_ID || APP=$PKG
	wp=$(ls2 luna://com.webos.service.webappmanager/listRunningApps '{"includeSysApps":true}' | tr -d ' \n' | grep -o "\"id\":\"$APP\",\"processid\":\"[0-9]*\",\"webprocessid\":\"[0-9]*\"" | grep -o '[0-9]*"$' | tr -d '"')
	if [ -n "$wp" ]; then
		ls2 $L/closeByAppId "{\"id\":\"$APP\"}" >/dev/null
		[ "$wp" != 0 ] && kill -9 "$wp" 2>/dev/null
		sleep 3
	fi
	tries=0
	while [ $tries -lt 5 ]; do
		for p in $(service_pids); do kill -9 "$p" 2>/dev/null; done
		sleep 1
		nohup /usr/bin/node service.js >/dev/null 2>/tmp/tvhome-svc.stderr &
		svc=$!
		sleep 2
		kill -0 "$svc" 2>/dev/null && break
		tries=$((tries + 1))
	done
	mark "service pid $svc after $tries retries"
	front=$(front_app)
	case "$front" in
		""|$PKG|com.webos.app.*)
			i=0
			while [ $i -lt 30 ]; do
				ls2 $L/launch "{\"id\":\"$APP\"}" | grep -q '"returnValue":true' && break
				sleep 2
				i=$((i + 1))
			done
			mark "launched $APP"
			;;
		*)
			echo "$fails" > "$FAIL_FILE"
			mark "kept $front in front"
			;;
	esac
	grep -q " $HDMI_QML " /proc/mounts && drop_old_hdmi && mark "old hdmi closed"
	[ -n "$MODE" ] && ls2 $L/closeByAppId "{\"id\":\"$PKG\"}" >/dev/null
	sh "$SVCDIR/lean.sh" && mark "lean done"
}

main >/tmp/tvhome-autostart.log 2>&1 &
exit 0
