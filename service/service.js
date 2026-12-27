const Service = require('webos-service');
const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');
const http = require('http');

const APP_ID = 'com.tvhome.app';
const LG_HOME_ID = 'com.webos.app.home';
const MENU_APP_ID = 'com.tvhome.settings';
function takeoverActive() {
	try { return fs.readFileSync('/proc/mounts', 'utf8').indexOf(' /usr/palm/applications/' + LG_HOME_ID + ' ') !== -1; } catch (e) { return false; }
}
const homeId = () => (takeoverActive() ? LG_HOME_ID : APP_ID);
const KEEP_IN_BACKGROUND = [APP_ID, LG_HOME_ID, 'youtube.leanback.v4', 'com.disney.disneyplus-prod', 'com.crunchyroll.webapp'];
const INPUT_APP_PREFIXES = ['com.webos.app.hdmi', 'com.webos.app.livetv'];
const PREFS_FILE = '/media/developer/tvhome-prefs.json';
const INPUTS_FILE = '/media/developer/tvhome-inputs.json';
const HA_FILE = '/media/developer/tvhome-ha.json';
const WEATHER_FILE = '/media/developer/tvhome-weather.json';
const HA_PUSH_DELAY_MS = 2000;
const QUICK_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => 'magicNum' + n);
const QUICK_KEYS_DELAY_MS = 10000;
const HA_PUSH_RETRY_MS = 30000;
const HA_PUSH_FAST_RETRIES = 10;
const HOME_KEY_LOG = '/var/log/messages';
const HOME_KEY_DEBOUNCE_MS = 1500;
const OPEN_BOX_RETRIES = 2;
const OPEN_BOX_RETRY_MS = 1500;
const OPEN_BOX_TIMEOUT_MS = 3000;
const BLOCKED_DIR = '/var/preferences/com.webos.applicationManager/blockedSystemAppList';
const SWEEP_DELAY_MS = 3000;
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const RECENT_LAUNCH_MS = 10000;
const AUTO_INPUT_GUARD_MS = 120000;
const WAKE_DEBOUNCE_MS = 5000;
const PC_INPUT_APP = 'com.webos.app.hdmi3';
const PC_SIGNAL_WAIT_MS = 4000;
const BOOT_UPTIME_S = 300;
const PRELOAD_RETRY_MS = 10000;
const PRELOAD_MAX_RETRIES = 30;
const PRELOAD_SETTLE_MS = 60000;
const PRELOADED_SWEEP_MS = 5000;
const LOOP_WINDOW_MS = 30000;
const LOOP_MAX_LAUNCHES = 3;
const LOOP_PAUSE_MS = 60000;
const SETTINGS_REAPPLY_DELAY_MS = 1000;
const WIFI_CHECK_MS = 10000;
const WIFI_DOWN_MS = 20000;
const SETTINGS_REAPPLY_MAX_PER_MIN = 12;
const BOOT_FAIL_FILE = '/media/developer/tvhome-bootfail';
const DISABLED_FILE = '/media/developer/tvhome-disabled';
const LOG = '/tmp/tvhome-svc.log';
const AUTOSTART_LOG = '/tmp/tvhome-autostart.log';
const CHILD_MARK = 'TVHOME_SERVICE_CHILD';
const MENU_DIR = '/media/developer/apps/usr/palm/applications/' + MENU_APP_ID;
const MENU_PRELOAD_MS = 15000;
const MENU_CALL_TIMEOUT_MS = 5000;
const MENU_CONNECT_TIMEOUT_MS = 60000;
const MENU_CALLS = {
	'com.webos.settingsservice': ['getSystemSettings', 'getSystemSettingDesc', 'setSystemSettings'],
	'com.webos.applicationManager': ['getForegroundAppInfo'],
	'com.webos.service.apiadapter': ['audio/getSoundOutput', 'audio/changeSoundOutput'],
	'com.webos.service.btaudiosrc': ['getPairedDevices', 'connect', 'disconnect'],
	'com.webos.service.connectionmanager': ['getStatus', 'setipv4', 'setdns'],
	'com.webos.service.tv.systemproperty': ['getSystemInfo'],
	'com.webos.service.tvpower': ['power/turnOffScreen', 'power/reboot', 'power2/reboot'],
	'com.webos.service.tvReservationAgent': ['timer/sleep/getRemainTime', 'timer/sleep/add'],
	'com.webos.service.videooutput': ['getStatus'],
	'com.webos.service.wifi': ['getstatus', 'findnetworks', 'setstate', 'connect', 'deleteprofile']
};
const KEYBINDS_FILE = '/home/root/.config/lginputhook/keybinds.json';
const SETTINGS_KEY = '139';
const APP_KEYS = {
	1037: 'netflix',
	1038: 'amazon',
	1039: 'ivi',
	1042: 'com.disney.disneyplus-prod',
	1043: 'com.webos.app.lgchannels',
	1045: 'globoplaywebos'
};
const REMOVE_WAIT_MS = 15000;
const REMOVE_CHECK_MS = 500;
const REFUSES_DIRECT_CALLS = ['com.webos.service.apiadapter', 'com.webos.service.tvpower'];

function log(msg) {
	try { fs.appendFileSync(LOG, '[' + new Date().toISOString() + '] ' + msg + '\n'); } catch (e) {}
}

function startedByHub() {
	try { return fs.readFileSync('/proc/' + process.ppid + '/cmdline', 'utf8').indexOf('ls-hubd') !== -1; } catch (e) { return false; }
}

if (fs.existsSync(DISABLED_FILE)) {
	log('custom home disabled, service exits');
	process.exit(0);
}

if (startedByHub() && takeoverActive()) {
	log('hub copy exits: it would refuse the home page, the autostart copy serves it');
	process.exit(0);
}

if (process.argv.indexOf('--disable-timeouts') === -1) process.argv.push('--disable-timeouts');

function killOrphanedChildren() {
	const killed = [];
	fs.readdirSync('/proc').filter((pid) => /^\d+$/.test(pid)).forEach((pid) => {
		try {
			const stat = fs.readFileSync('/proc/' + pid + '/stat', 'utf8');
			if (stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1] !== '1') return;
			if (fs.readFileSync('/proc/' + pid + '/environ', 'utf8').split('\0').indexOf(CHILD_MARK + '=1') === -1) return;
			process.kill(Number(pid), 'SIGKILL');
			killed.push(pid);
		} catch (e) {}
	});
	if (killed.length) log('killed orphaned children of a previous copy: ' + killed.join(' '));
}

killOrphanedChildren();
process.env[CHILD_MARK] = '1';
const service = new Service(APP_ID + '.service');
try { fs.writeFileSync('/tmp/tvhome-svc.pid', String(process.pid)); } catch (e) {}
log('start pid=' + process.pid + ' home=' + homeId());

function luna(uri, params) {
	return new Promise((resolve, reject) => {
		execFile('luna-send', ['-n', '1', uri, JSON.stringify(params || {})], { timeout: 15000, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
			if (err) return reject(err);
			let data;
			try { data = JSON.parse(stdout); } catch (e) { return reject(new Error('bad response from ' + uri)); }
			if (data.returnValue === false) return reject(new Error(data.errorText || uri + ' failed'));
			resolve(data);
		});
	});
}

function direct(uri, params, timeout) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(uri + ': no answer')), timeout);
		service.call(uri, params, (res) => {
			clearTimeout(timer);
			resolve(res.payload);
		});
	});
}

function reply(msg, promise) {
	promise.then(
		(data) => msg.respond(Object.assign({ returnValue: true }, data)),
		(err) => { log(msg.method + ': ' + err.message); msg.respond({ returnValue: false, errorText: err.message }); }
	);
}

const iconCache = {};
function iconData(path) {
	if (!path) return '';
	if (iconCache[path] !== undefined) return iconCache[path];
	let uri = '';
	try {
		const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : 'image/png';
		uri = 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64');
	} catch (e) {}
	iconCache[path] = uri;
	return uri;
}

const isInput = (id) => id.indexOf('com.webos.app.hdmi') === 0;

function inputOverrides() {
	try { return JSON.parse(fs.readFileSync(INPUTS_FILE, 'utf8')); } catch (e) { return {}; }
}

function openBox(id) {
	const override = inputOverrides()[id];
	if (!override || !override.openUrl) return;
	const attempt = (left) => {
		const req = http.get(override.openUrl, { timeout: OPEN_BOX_TIMEOUT_MS }, (res) => {
			res.resume();
			log('openBox ' + id + ' -> ' + res.statusCode);
		});
		req.on('timeout', () => req.destroy(new Error('timeout')));
		req.on('error', (e) => {
			log('openBox ' + id + ': ' + e.message);
			if (left > 0) setTimeout(() => attempt(left - 1), OPEN_BOX_RETRY_MS);
		});
	};
	attempt(OPEN_BOX_RETRIES);
}

function blockedApps() {
	let ids = [];
	try {
		fs.readdirSync(BLOCKED_DIR).filter((f) => /\.json$/.test(f)).forEach((f) => {
			ids = ids.concat(JSON.parse(fs.readFileSync(BLOCKED_DIR + '/' + f, 'utf8')).blocked_system_applist || []);
		});
	} catch (e) {}
	return ids;
}
const isInputApp = (id) => INPUT_APP_PREFIXES.some((p) => id.indexOf(p) === 0);

service.register('apps', (msg) => {
	try { fs.unlinkSync(BOOT_FAIL_FILE); } catch (e) {}
	reply(msg,
	luna('luna://com.webos.applicationManager/listLaunchPoints', {}).then((res) => {
		const blocked = blockedApps();
		const overrides = inputOverrides();
		return { apps: (res.launchPoints || []).filter((lp) => lp.id !== APP_ID && lp.id !== LG_HOME_ID && lp.id !== MENU_APP_ID && blocked.indexOf(lp.id) === -1).map((lp) => {
			const override = overrides[lp.id] || {};
			return {
				id: lp.id,
				title: override.title || lp.title,
				removable: !!lp.removable,
				input: isInput(lp.id),
				wakesDevice: !!override.openUrl,
				bgColor: lp.bgColor || '',
				icon: override.icon ? iconData(override.icon) : (isInput(lp.id) ? '' : iconData(lp.extraLargeIcon || lp.largeIcon || lp.icon))
			};
		}) };
	})
); });

service.register('inputs', (msg) => reply(msg,
	luna('luna://com.webos.service.eim/getAllInputStatus', {}).then((res) => {
		const signal = {};
		const overrides = inputOverrides();
		const devices = (res.devices || []).filter((d) => d.appId);
		devices.forEach((d) => { signal[d.appId] = !!d.hdmiSignalExist; });
		return { signal: signal, inputs: devices.filter((d) => isInput(d.appId)).map((d) => ({ id: d.appId, port: d.port, title: (overrides[d.appId] || {}).title || d.label })) };
	})
));

service.register('getPrefs', (msg) => {
	let prefs = null;
	try { prefs = JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8')); } catch (e) {}
	msg.respond({ returnValue: true, prefs: prefs });
});

service.register('weatherPlace', (msg) => {
	let place = null;
	try { place = JSON.parse(fs.readFileSync(WEATHER_FILE, 'utf8')); } catch (e) {}
	msg.respond({ returnValue: true, place: place });
});

service.register('setPrefs', (msg) => {
	try {
		fs.writeFileSync(PREFS_FILE + '.tmp', JSON.stringify(msg.payload.prefs));
		fs.renameSync(PREFS_FILE + '.tmp', PREFS_FILE);
		msg.respond({ returnValue: true });
		schedulePushHome('prefs');
		scheduleQuickKeys();
	} catch (e) {
		log('setPrefs: ' + e.message);
		msg.respond({ returnValue: false, errorText: e.message });
	}
});

let lastLaunch = { id: '', at: 0 };
let lastForeground = '';

service.register('launch', (msg) => {
	lastLaunch = { id: msg.payload.id, at: Date.now() };
	openBox(msg.payload.id);
	const req = { id: msg.payload.id };
	if (msg.payload.params) req.params = msg.payload.params;
	reply(msg, luna('luna://com.webos.applicationManager/launch', req));
});

function pictureDimension(id) {
	if (!isInput(id)) return Promise.resolve({ input: 'default', dynamicRange: 'sdr' });
	const input = id.replace('com.webos.app.', '');
	return luna('luna://com.webos.settingsservice/getSystemSettings', { category: 'other', keys: ['hdmiPcMode'] }).then((res) => {
		const pcMode = JSON.parse(res.settings.hdmiPcMode || '{}');
		return { input: pcMode[input] ? input + '_pc' : input, dynamicRange: 'sdr' };
	});
}

service.register('getPictureMode', (msg) => reply(msg,
	pictureDimension(msg.payload.id).then((dimension) =>
		luna('luna://com.webos.settingsservice/getSystemSettings', { category: 'picture', dimension: dimension, keys: ['pictureMode'] })
	).then((res) => ({ mode: res.settings.pictureMode }))
));

service.register('setPictureMode', (msg) => reply(msg,
	pictureDimension(msg.payload.id).then((dimension) =>
		luna('luna://com.webos.settingsservice/setSystemSettings', { category: 'picture', dimension: dimension, settings: { pictureMode: msg.payload.mode } })
	)
));

service.register('running', (msg) => reply(msg,
	Promise.all([luna('luna://com.webos.applicationManager/running', {}), luna('luna://com.webos.applicationManager/listLaunchPoints', {})]).then(([run, lps]) => {
		const listed = (lps.launchPoints || []).map((lp) => lp.id);
		return { ids: (run.running || []).map((a) => a.id).filter((id) => id !== APP_ID && id !== LG_HOME_ID && id !== MENU_APP_ID && !isInputApp(id) && listed.indexOf(id) !== -1) };
	})
));

service.register('close', (msg) => reply(msg,
	luna('luna://com.webos.applicationManager/closeByAppId', { id: msg.payload.id })
));

const fromMenu = (msg) => msg.sender === MENU_APP_ID;

service.register('menuCall', (msg) => {
	const uri = String(msg.payload.uri);
	const params = msg.payload.params || {};
	const target = uri.split('/')[0];
	const method = uri.slice(target.length + 1);
	if (!fromMenu(msg) || (MENU_CALLS[target] || []).indexOf(method) === -1) {
		log('menuCall refused: ' + msg.sender + ' ' + uri);
		return msg.respond({ returnValue: false, errorText: 'not allowed' });
	}
	const full = 'luna://' + uri;
	reply(msg, REFUSES_DIRECT_CALLS.indexOf(target) !== -1 ? luna(full, params) : direct(full, params, method === 'connect' ? MENU_CONNECT_TIMEOUT_MS : MENU_CALL_TIMEOUT_MS));
});

let bluetoothSearch = null;
function stopBluetoothSearch() {
	if (bluetoothSearch) bluetoothSearch.cancel();
	bluetoothSearch = null;
}

service.register('menuBluetoothSearch', (msg) => {
	if (!fromMenu(msg)) return msg.respond({ returnValue: false, errorText: 'not allowed' });
	stopBluetoothSearch();
	bluetoothSearch = service.subscribe('luna://com.webos.service.btaudiosrc/startDiscovery', { subscribe: true });
	bluetoothSearch.on('response', (res) => msg.respond(res.payload));
}, stopBluetoothSearch);

function readKeybinds() {
	try { return JSON.parse(fs.readFileSync(KEYBINDS_FILE, 'utf8')); } catch (e) {
		if (e.code === 'ENOENT') return {};
		throw e;
	}
}

function syncRemoteKeys() {
	if (!fs.existsSync(path.dirname(KEYBINDS_FILE))) return;
	luna('luna://com.webos.applicationManager/listLaunchPoints', {}).then((res) => {
		const installed = (res.launchPoints || []).map((lp) => lp.id);
		if (!installed.length) return;
		const binds = readKeybinds();
		const before = JSON.stringify(binds);
		if (!binds[SETTINGS_KEY] && fs.existsSync(MENU_DIR)) binds[SETTINGS_KEY] = { action: 'launch', id: MENU_APP_ID };
		Object.keys(APP_KEYS).forEach((key) => {
			const works = installed.indexOf(APP_KEYS[key]) !== -1;
			if (!works && !binds[key]) binds[key] = { action: 'ignore' };
			else if (works && binds[key] && binds[key].action === 'ignore') delete binds[key];
		});
		const after = JSON.stringify(binds);
		if (after === before) return;
		fs.writeFileSync(KEYBINDS_FILE, after);
		log('remote keys: ' + after);
	}).catch((e) => log('remote keys: ' + e.message));
}

function syncQuickKeys() {
	Promise.all([
		homeRow(),
		luna('luna://com.webos.settingsservice/getSystemSettings', { category: 'option', keys: QUICK_KEYS })
	]).then(([row, res]) => {
		const changed = {};
		QUICK_KEYS.forEach((key, i) => {
			const saved = res.settings[key];
			const id = row[i] ? row[i].id : '';
			if (saved && !saved.override && saved.id !== id) changed[key] = { id: id, params: {}, override: false };
		});
		if (!Object.keys(changed).length) return;
		return luna('luna://com.webos.settingsservice/setSystemSettings', { category: 'option', settings: changed })
			.then(() => log('quick keys: ' + JSON.stringify(changed)));
	}).catch((e) => log('quick keys: ' + e.message));
}

let quickKeysTimer = 0;
function scheduleQuickKeys() {
	clearTimeout(quickKeysTimer);
	quickKeysTimer = setTimeout(syncQuickKeys, QUICK_KEYS_DELAY_MS);
}

function preloadMenu() {
	if (!fs.existsSync(MENU_DIR)) return;
	luna('luna://com.webos.applicationManager/launch', { id: MENU_APP_ID, preload: 'full', params: { preload: true } })
		.then(() => log('menu preloaded'), (e) => log('menu preload: ' + e.message));
}

service.register('lastApp', (msg) => msg.respond({ returnValue: true, id: lastForeground }));

function untilRemoved(id, deadline) {
	return luna('luna://com.webos.applicationManager/listLaunchPoints', {}).then((res) => {
		if (!(res.launchPoints || []).some((lp) => lp.id === id)) return;
		if (Date.now() > deadline) throw new Error(id + ' is still installed');
		return new Promise((resolve) => setTimeout(resolve, REMOVE_CHECK_MS)).then(() => untilRemoved(id, deadline));
	});
}

service.register('remove', (msg) => {
	const id = msg.payload.id;
	reply(msg,
		luna('luna://com.webos.appInstallService/remove', { id: id, subscribe: false })
			.catch(() => luna('luna://com.webos.appInstallService/dev/remove', { id: id, subscribe: false }))
			.then(() => untilRemoved(id, Date.now() + REMOVE_WAIT_MS))
			.then(syncRemoteKeys)
	);
});

service.register('bluetooth', (msg) => reply(msg,
	luna('luna://com.webos.service.bluetooth2/device/getStatus', {}).then((res) => ({
		names: (res.devices || []).filter((d) => (d.connectedProfiles || []).length && !/^LGE MR/.test(d.name || '')).map((d) => d.name)
	}))
));

service.register('network', (msg) => reply(msg,
	luna('luna://com.webos.service.connectionmanager/getStatus', {}).then((s) => ({
		wired: !!(s.wired && s.wired.state === 'connected'),
		ssid: s.wifi && s.wifi.state === 'connected' ? (s.wifi.ssid || s.wifi.displayName || '') : '',
		online: !!s.isInternetConnectionAvailable
	}))
));

function applyLean(reason) {
	execFile('sh', [__dirname + '/lean.sh'], { timeout: 60000 }, (err) => { if (err) log('lean (' + reason + '): ' + err.message); });
}

let preloadRetryTimer = 0;
function retryPreloads(reason, attempt, why) {
	if (attempt >= PRELOAD_MAX_RETRIES) return log('preload ' + why + ' (' + reason + '), giving up after ' + attempt + ' retries');
	log('preload ' + why + ' (' + reason + '), retry ' + (attempt + 1));
	preloadRetryTimer = setTimeout(() => { preloadRetryTimer = 0; applyPreloads(reason, attempt + 1); }, PRELOAD_RETRY_MS);
}

function applyPreloads(reason, attempt = 0) {
	if (preloadRetryTimer && reason.indexOf('timer') === 0) return;
	clearTimeout(preloadRetryTimer);
	preloadRetryTimer = 0;
	luna('luna://com.webos.service.preloadmanager/getPreloadPolicy', {}).then((res) => {
		if (!res.applications || !res.applications.length) return retryPreloads(reason, attempt, 'policy empty');
		res.applications.forEach((app) => {
			const wanted = app.id === LG_HOME_ID && takeoverActive();
			if (!!app.isEnabled === wanted) return;
			luna('luna://com.webos.service.preloadmanager/setPreloadPolicy', { application: { id: app.id, isEnabled: wanted } })
				.then(() => log('preload ' + (wanted ? 'on ' : 'off ') + app.id + ' (' + reason + ')'), (e) => log('preload ' + app.id + ': ' + e.message));
		});
		if (reason.indexOf('timer') !== 0) setTimeout(() => sweepBackground(reason, true), PRELOADED_SWEEP_MS);
	}, (e) => retryPreloads(reason, attempt, 'policy: ' + e.message));
}

function sweepBackground(reason, everything) {
	Promise.all([
		luna('luna://com.webos.applicationManager/getForegroundAppInfo', {}),
		luna('luna://com.webos.applicationManager/running', {})
	]).then(([fg, run]) => {
		if (fg.appId !== homeId()) return;
		const overlay = takeoverActive();
		(run.running || []).forEach((app) => {
			if (app.id === MENU_APP_ID) return;
			const duplicateHome = app.id === APP_ID && overlay;
			if (!duplicateHome && (app.id === APP_ID || app.id === LG_HOME_ID || isInputApp(app.id))) return;
			if (!duplicateHome && !everything && KEEP_IN_BACKGROUND.indexOf(app.id) !== -1) return;
			if (app.id === lastLaunch.id && Date.now() - lastLaunch.at < RECENT_LAUNCH_MS) return;
			luna('luna://com.webos.applicationManager/closeByAppId', { id: app.id })
				.then(() => log('closed ' + app.id + ' (' + reason + ')'), (e) => log('close ' + app.id + ': ' + e.message));
		});
	}, (e) => log('sweep: ' + e.message));
}

let launching = false;
let recentLaunches = [];
let pausedUntil = 0;
function launchHome(reason) {
	if (launching) return false;
	const now = Date.now();
	if (now < pausedUntil) return false;
	recentLaunches = recentLaunches.filter((at) => now - at < LOOP_WINDOW_MS);
	if (recentLaunches.length >= LOOP_MAX_LAUNCHES) {
		pausedUntil = now + LOOP_PAUSE_MS;
		log('relaunch loop, pausing ' + LOOP_PAUSE_MS / 1000 + 's');
		return false;
	}
	recentLaunches.push(now);
	launching = true;
	setTimeout(() => { launching = false; }, 800);
	luna('luna://com.webos.applicationManager/launch', { id: homeId() })
		.then(() => log('launch home (' + reason + ')'), (e) => log('launch home (' + reason + ') failed: ' + e.message));
	return true;
}

function leaveDevCopy() {
	if (launchHome('dev copy in front')) return;
	setTimeout(() => luna('luna://com.webos.applicationManager/getForegroundAppInfo', {}).then((info) => {
		if (homeId() === LG_HOME_ID && info.appId === APP_ID) leaveDevCopy();
	}, () => {}), Math.max(1000, pausedUntil - Date.now()));
}

function recheckForeground() {
	luna('luna://com.webos.applicationManager/getForegroundAppInfo', {}).then((info) => {
		if (info.appId === LG_HOME_ID && homeId() !== LG_HOME_ID) launchHome('recheck');
	}, () => {});
}

function takeOver() {
	launchHome('lg-home');
	setTimeout(recheckForeground, 1500);
	setTimeout(recheckForeground, 4000);
}

let autoInputGuardUntil = 0;
function leaveAutoInput(appId) {
	const toHome = () => {
		log('input ' + appId + ' opened by itself, back to home');
		launchHome('auto-input');
	};
	if (appId !== PC_INPUT_APP) return toHome();
	setTimeout(() => {
		luna('luna://com.webos.service.eim/getAllInputStatus', {}).then((res) => {
			const pc = (res.devices || []).find((d) => d.appId === appId);
			if (pc && pc.hdmiSignalExist) log('input ' + appId + ' has signal, staying');
			else toHome();
		}, toHome);
	}, PC_SIGNAL_WAIT_MS);
}
function guardAutoInput(reason) {
	autoInputGuardUntil = Date.now() + AUTO_INPUT_GUARD_MS;
	log('auto-input guard on (' + reason + ')');
}

function watchForeground() {
	const proc = spawn('luna-send', ['-i', 'luna://com.webos.applicationManager/getForegroundAppInfo', '{"subscribe":true}']);
	let pending = '';
	proc.stdout.on('data', (chunk) => {
		pending += chunk;
		let nl;
		while ((nl = pending.indexOf('\n')) !== -1) {
			const line = pending.slice(0, nl);
			pending = pending.slice(nl + 1);
			let info;
			try { info = JSON.parse(line); } catch (e) { continue; }
			const home = homeId();
			if (info.appId && info.appId !== APP_ID && info.appId !== LG_HOME_ID) lastForeground = info.appId;
			if (isInputApp(info.appId || '') && Date.now() < autoInputGuardUntil && !(lastLaunch.id === info.appId && Date.now() - lastLaunch.at < RECENT_LAUNCH_MS)) {
				leaveAutoInput(info.appId);
			} else if (home !== LG_HOME_ID && info.appId === LG_HOME_ID) takeOver();
			else if (home === LG_HOME_ID && info.appId === APP_ID) leaveDevCopy();
			else if (info.appId === home) setTimeout(() => sweepBackground('home'), SWEEP_DELAY_MS);
		}
	});
	proc.on('exit', () => {
		log('foreground watcher exited, restarting');
		setTimeout(watchForeground, 2000);
	});
	log('watching foreground app');
}

let settingsReapplies = [];
function reapplySettings(wanted, keys) {
	const now = Date.now();
	settingsReapplies = settingsReapplies.filter((at) => now - at < 60000);
	if (settingsReapplies.length >= SETTINGS_REAPPLY_MAX_PER_MIN) return;
	settingsReapplies.push(now);
	setTimeout(() => {
		luna('luna://com.webos.settingsservice/setSystemSettings', wanted)
			.then(() => log('settings back: ' + keys.join(',')), (e) => log('settings ' + wanted.category + ': ' + e.message));
	}, SETTINGS_REAPPLY_DELAY_MS);
}

function watchSettingsCategory(wanted) {
	const proc = spawn('luna-send', ['-i', 'luna://com.webos.settingsservice/getSystemSettings', JSON.stringify({ category: wanted.category, subscribe: true })]);
	let pending = '';
	proc.stdout.on('data', (chunk) => {
		pending += chunk;
		let nl;
		while ((nl = pending.indexOf('\n')) !== -1) {
			const line = pending.slice(0, nl);
			pending = pending.slice(nl + 1);
			let data;
			try { data = JSON.parse(line); } catch (e) { continue; }
			const current = data.settings || {};
			const drifted = Object.keys(current).filter((k) => k in wanted.settings && JSON.stringify(current[k]) !== JSON.stringify(wanted.settings[k]));
			if (drifted.length) reapplySettings(wanted, drifted);
		}
	});
	proc.on('exit', () => {
		log('settings watcher ' + wanted.category + ' exited, restarting');
		setTimeout(() => watchSettingsCategory(wanted), 2000);
	});
}

function watchSettings() {
	execFile('sh', [__dirname + '/lean.sh', 'wanted-settings'], (err, stdout) => {
		if (err) return log('wanted settings: ' + err.message);
		stdout.trim().split('\n').forEach((line) => watchSettingsCategory(JSON.parse(line)));
		log('watching settings');
	});
}

function powerOnReason() {
	return luna('luna://com.webos.service.tvpower/power/getPowerOnReason', {}).then((r) => r.reason || '', () => '');
}

let lastWakeAt = 0;
function onWake(reason) {
	const now = Date.now();
	if (now - lastWakeAt < WAKE_DEBOUNCE_MS) return;
	lastWakeAt = now;
	applyPreloads('wake');
	applyLean('wake');
	schedulePushHome('wake');
	powerOnReason().then((by) => {
		log('wake (' + reason + ', by ' + (by || '?') + ')');
		if (by === 'hdmiCec') return;
		goHomeAfterWake();
	});
}

function goHomeAfterWake() {
	guardAutoInput('wake');
	let tries = 0;
	const iv = setInterval(() => {
		tries++;
		if (tries >= 4) clearInterval(iv);
		luna('luna://com.webos.applicationManager/getForegroundAppInfo', {}).then((info) => {
			if (info.appId === homeId()) return clearInterval(iv);
			launchHome('wake');
		}, () => launchHome('wake'));
	}, 1500);
}

function connectSaved(ids, downFor, done) {
	if (!ids.length) {
		log('wifi down ' + downFor + 's, no saved network in range');
		return done();
	}
	execFile('connmanctl', ['connect', ids[0]], { timeout: 25000 }, (err, stdout) => {
		log('wifi down ' + downFor + 's, connect ' + ids[0] + ': ' + (err ? err.message : stdout.trim()));
		if (!err && stdout.indexOf('Connected') !== -1) return done();
		connectSaved(ids.slice(1), downFor, done);
	});
}

function watchWifi() {
	let downSince = 0;
	let reconnecting = false;
	setInterval(() => {
		if (reconnecting) return;
		execFile('connmanctl', ['services'], { timeout: 10000 }, (err, stdout) => {
			if (err) return;
			const lines = stdout.split('\n');
			if (lines.some((line) => /^\*A[OR]/.test(line))) {
				downSince = 0;
				return;
			}
			const now = Date.now();
			if (!downSince) downSince = now;
			if (now - downSince < WIFI_DOWN_MS) return;
			const saved = lines
				.filter((line) => line.charAt(0) === '*')
				.sort((a, b) => (b.charAt(1) === 'A') - (a.charAt(1) === 'A'))
				.map((line) => line.trim().split(/\s+/).pop())
				.filter((id) => id.indexOf('wifi_') === 0 && id.indexOf('_hidden_') === -1 && fs.existsSync('/var/lib/connman/' + id));
			reconnecting = true;
			connectSaved(saved, Math.round((now - downSince) / 1000), () => {
				reconnecting = false;
				downSince = 0;
			});
		});
	}, WIFI_CHECK_MS);
}

let lastBeat = Date.now();
let lastTick = process.hrtime();
setInterval(() => {
	const now = Date.now();
	const [s, ns] = process.hrtime(lastTick);
	const slept = now - lastBeat - (s * 1000 + ns / 1e6);
	lastBeat = now;
	lastTick = process.hrtime();
	if (slept > 10000) onWake('slept ' + Math.round(slept / 1000) + 's');
}, 1000);

function markLastInput(reason) {
	luna('luna://com.webos.service.eim/setLastInput', { type: 'MVPD_IP', appId: APP_ID })
		.then(() => log('last input = home (' + reason + ')'), (e) => log('last input (' + reason + '): ' + e.message));
}

function registerHomeInput() {
	luna('luna://com.webos.service.eim/addDevice', { appId: APP_ID, pigImage: '', mvpdIcon: '' }).catch(() => {})
		.then(() => markLastInput('start'));
}

function watchPower() {
	const proc = spawn('luna-send', ['-i', 'luna://com.webos.service.tvpower/power/getPowerState', '{"subscribe":true}']);
	let pending = '';
	let prev = '';
	proc.stdout.on('data', (chunk) => {
		pending += chunk;
		let nl;
		while ((nl = pending.indexOf('\n')) !== -1) {
			const line = pending.slice(0, nl);
			pending = pending.slice(nl + 1);
			let info;
			try { info = JSON.parse(line); } catch (e) { continue; }
			if (info.processing || !info.state) continue;
			const state = info.state === 'Screen Off' ? 'Active' : info.state;
			if (state === 'Active' && prev && prev !== 'Active') onWake('power ' + prev);
			if (state !== 'Active' && prev === 'Active') markLastInput('power ' + state);
			prev = state;
		}
	});
	proc.on('exit', () => {
		log('power watcher exited, restarting');
		setTimeout(watchPower, 2000);
	});
	log('watching power');
}

function homeRow() {
	const overrides = inputOverrides();
	return luna('luna://com.webos.applicationManager/listLaunchPoints', {}).then((res) => {
		const prefs = JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8'));
		const points = res.launchPoints || [];
		const byId = {};
		points.forEach((lp) => { byId[lp.id] = lp; });
		const ids = prefs.order.filter((id) => byId[id] && prefs.shown.indexOf(id) !== -1);
		points.forEach((lp) => { if (prefs.shown.indexOf(lp.id) !== -1 && ids.indexOf(lp.id) === -1) ids.push(lp.id); });
		return ids.map((id) => ({ id: id, source: byId[id].title, title: (overrides[id] && overrides[id].title) || byId[id].title }));
	});
}

function emmcWearPct() {
	try { return Math.max.apply(null, fs.readFileSync('/sys/block/mmcblk0/device/life_time', 'utf8').trim().split(/\s+/).map(Number)) * 10; } catch (e) { return null; }
}

function memoryReclaims() {
	try { return (fs.readFileSync(HOME_KEY_LOG, 'utf8').match(/memoryReclaim/g) || []).length; } catch (e) { return null; }
}

function remoteBattery() {
	return luna('luna://com.webos.service.mrcu/getDeviceInfo', { subscribe: false, deviceName: 'MagicRemote_1' })
		.then((r) => (/^\d+$/.test(String(r.batteryLevel)) ? Number(r.batteryLevel) : null), () => null);
}

function memAvailableMb() {
	try { return Math.round(Number(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1024); } catch (e) { return null; }
}

let pushTimer = 0;
function schedulePushHome(reason) {
	clearTimeout(pushTimer);
	pushTimer = setTimeout(() => pushHome(reason), HA_PUSH_DELAY_MS);
}

function pushHome(reason, attempt = 0) {
	let webhook;
	try { webhook = JSON.parse(fs.readFileSync(HA_FILE, 'utf8')).webhook; } catch (e) { return; }
	Promise.all([homeRow(), remoteBattery()]).then(([apps, battery]) => new Promise((resolve, reject) => {
		const body = JSON.stringify({ apps: apps, home: takeoverActive() ? 'overlay' : 'app', mem_mb: memAvailableMb(), emmc_wear_pct: emmcWearPct(), memory_reclaims: memoryReclaims(), remote_battery: battery });
		const req = http.request(webhook, { method: 'POST', timeout: OPEN_BOX_TIMEOUT_MS, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
			res.resume();
			if (res.statusCode < 300) resolve(apps.length); else reject(new Error('http ' + res.statusCode));
		});
		req.on('timeout', () => req.destroy(new Error('timeout')));
		req.on('error', reject);
		req.end(body);
	})).then((n) => log('home pushed to HA (' + reason + ', ' + n + ' apps)'), (e) => {
		log('push home (' + reason + ', try ' + (attempt + 1) + '): ' + e.message);
		clearTimeout(pushTimer);
		pushTimer = setTimeout(() => pushHome(reason, attempt + 1), attempt < HA_PUSH_FAST_RETRIES ? HA_PUSH_RETRY_MS : SWEEP_INTERVAL_MS);
	});
}

let lastHomeKeyAt = 0;
function onHomeKey() {
	const now = Date.now();
	if (now - lastHomeKeyAt < HOME_KEY_DEBOUNCE_MS) return;
	lastHomeKeyAt = now;
	luna('luna://com.webos.applicationManager/getForegroundAppInfo', {}).then((info) => {
		if (info.appId !== homeId()) return;
		luna('luna://com.webos.applicationManager/launch', { id: homeId() })
			.then(() => log('home key on home, relaunched'), (e) => log('home key relaunch: ' + e.message));
	}, () => {});
}

function watchHomeKey() {
	const proc = spawn('tail', ['-F', '-n', '0', HOME_KEY_LOG]);
	let pending = '';
	proc.stdout.on('data', (chunk) => {
		pending += chunk;
		let nl;
		while ((nl = pending.indexOf('\n')) !== -1) {
			const line = pending.slice(0, nl);
			pending = pending.slice(nl + 1);
			if (line.indexOf('NL_RCU_CONTROL_USE') !== -1 && line.indexOf('"key_code":773') !== -1) onHomeKey();
		}
	});
	proc.on('exit', () => {
		log('home key watcher exited, restarting');
		setTimeout(watchHomeKey, 2000);
	});
	log('watching home key');
}

if (!fs.existsSync(AUTOSTART_LOG)) {
	log('early start before the autostart: page calls only');
} else {
	try {
		if (parseFloat(fs.readFileSync('/proc/uptime', 'utf8')) < BOOT_UPTIME_S) {
			powerOnReason().then((by) => { if (by !== 'hdmiCec') guardAutoInput('boot'); else log('boot by hdmiCec, no input guard'); });
		}
	} catch (e) {}
	applyPreloads('start');
	setTimeout(() => applyPreloads('start+60s'), PRELOAD_SETTLE_MS);
	watchForeground();
	watchPower();
	watchSettings();
	watchHomeKey();
	watchWifi();
	schedulePushHome('start');
	setTimeout(() => { preloadMenu(); syncRemoteKeys(); syncQuickKeys(); }, MENU_PRELOAD_MS);
	setInterval(() => {
		applyPreloads('timer');
		syncRemoteKeys();
		syncQuickKeys();
		applyLean('timer');
		sweepBackground('timer');
	}, SWEEP_INTERVAL_MS);
	registerHomeInput();
}
