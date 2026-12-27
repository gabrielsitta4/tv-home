#!/bin/sh
set -u
cd "$(dirname "$0")/.."
TVS=${TVS:-$(cat "$HOME/.config/tv-home/tvs" 2>/dev/null)}
[ -n "$TVS" ] || { echo "set TVS or list the TV addresses in ~/.config/tv-home/tvs" >&2; exit 1; }
FORCE=${1:-}
HOME_IPK=$(ls dist/com.tvhome.app_*.ipk) && MENU_IPK=$(ls dist/com.tvhome.settings_*.ipk) || exit 1
OPTIONS="-o ConnectTimeout=5 -o BatchMode=yes -o LogLevel=ERROR -i $HOME/.ssh/id_ed25519"
SSH="ssh $OPTIONS"
seen=""
for ip in $TVS; do
	id=$($SSH root@"$ip" cat /proc/sys/kernel/random/boot_id </dev/null 2>/dev/null) || { echo "$ip: offline"; continue; }
	case "$seen" in *"$id"*) echo "$ip: same TV, skipped"; continue ;; esac
	seen="$seen $id"
	front=$($SSH root@"$ip" "luna-send -n 1 luna://com.webos.applicationManager/getForegroundAppInfo '{}' </dev/null" | sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p')
	case "$front" in
		""|com.webos.app.home|com.tvhome.app) ;;
		*)
			if [ "$FORCE" != "--force" ]; then
				echo "$ip: in use ($front), skipped"
				continue
			fi
			;;
	esac
	scp -O -q $OPTIONS "$HOME_IPK" root@"$ip":/tmp/com.tvhome.app.ipk && scp -O -q $OPTIONS "$MENU_IPK" root@"$ip":/tmp/com.tvhome.settings.ipk || { echo "$ip: copy failed"; continue; }
	if $SSH root@"$ip" sh -s < scripts/tv-install.sh >/dev/null; then echo "$ip: installed"; else echo "$ip: install failed"; fi
done
