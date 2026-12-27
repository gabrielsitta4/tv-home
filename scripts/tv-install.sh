#!/bin/sh
APP_ID=com.tvhome.app
MENU_ID=com.tvhome.settings
SVCDIR=/media/developer/apps/usr/palm/services/$APP_ID.service
LOG=/tmp/tvhome-install.log

for id in $MENU_ID $APP_ID; do
	[ -f "/tmp/$id.ipk" ] || { echo "ipk not found: /tmp/$id.ipk" >&2; exit 1; }
done

FRONT=$(luna-send -n 1 luna://com.webos.applicationManager/getForegroundAppInfo '{}' </dev/null | sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p')

install_app() {
	timeout 120 luna-send -i luna://com.webos.appInstallService/dev/install \
		"{\"id\":\"$1\",\"ipkUrl\":\"/tmp/$1.ipk\",\"subscribe\":true}" </dev/null >"$LOG" 2>&1 &
	PID=$!
	ok=0
	i=0
	while [ $i -lt 60 ]; do
		if grep -q '"state": *"installed"' "$LOG"; then ok=1; break; fi
		if grep -q -E '"returnValue": *false|"state": *"install failed"' "$LOG"; then break; fi
		sleep 2
		i=$((i + 1))
	done
	kill "$PID" 2>/dev/null
	if [ "$ok" -ne 1 ]; then
		echo "install of $1 failed:" >&2
		cat "$LOG" >&2
		exit 1
	fi
	rm -f "/tmp/$1.ipk"
	echo "installed $1"
}
luna-send -n 1 luna://com.webos.applicationManager/closeByAppId "{\"id\":\"$MENU_ID\"}" </dev/null >/dev/null
install_app $MENU_ID
install_app $APP_ID

rm -f /var/lib/webosbrew/init.d/apply-debloat
ln -sf "$SVCDIR/autostart.sh" /var/lib/webosbrew/init.d/50-tvhome
for dev_app in com.pirate.refresh io.freemytv; do
	[ -d /media/developer/apps/usr/palm/applications/$dev_app ] && luna-send -n 1 luna://com.webos.appInstallService/dev/remove "{\"id\":\"$dev_app\",\"subscribe\":false}" </dev/null >/dev/null
done
touch /var/luna/preferences/webosbrew_telnet_disabled
for p in $(pgrep -x telnetd); do kill "$p"; done
rm -f /media/developer/tvhome-disabled /media/developer/tvhome-bootfail
sh "$SVCDIR/autostart.sh"
i=0
while [ $i -lt 40 ] && ! grep -q "^mode:" /tmp/tvhome-autostart.log 2>/dev/null; do sleep 1; i=$((i + 1)); done
cat /tmp/tvhome-autostart.log
case "$FRONT" in
	""|com.webos.app.home|$APP_ID) ;;
	*)
		i=0
		while [ $i -lt 3 ]; do
			sleep 3
			luna-send -n 1 luna://com.webos.applicationManager/launch "{\"id\":\"$FRONT\"}" </dev/null >/dev/null
			sleep 8
			NOW=$(luna-send -n 1 luna://com.webos.applicationManager/getForegroundAppInfo '{}' </dev/null | sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p')
			[ "$NOW" = "$FRONT" ] && break
			i=$((i + 1))
		done
		echo "back to $FRONT ($NOW)"
		;;
esac
