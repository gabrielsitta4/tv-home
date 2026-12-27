const KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, ESC: 27 };
const HOME_APPS = ['com.webos.app.home', 'com.tvhome.app'];
const LG_SETTINGS_APP = 'com.palm.app.settings';
const SOUND_OUTPUTS = ['tv_speaker', 'external_arc', 'tv_external_speaker'];
const SLEEP_MINUTES = ['off', '30', '60', '90', '120'];
const DNS = { auto: '', Cloudflare: ['1.1.1.1', '1.0.0.1'], Google: ['8.8.8.8', '8.8.4.4'], Quad9: ['9.9.9.9', '149.112.112.112'], AdGuard: ['94.140.14.14', '94.140.15.15'] };
const HDMI_PORTS = [1, 2, 3, 4];
const NETWORK_ROWS = 8;
const NETWORK_SCANS = 5;
const SCAN_EVERY_MS = 1500;
const REFRESH_EVERY_MS = 3000;
const REREAD_AFTER_WRITE_MS = 300;
const FIRST_READ_WAIT_MS = 900;
const IDLE_CLOSE_MS = 108000;
const CLOSE_ANIMATION_MS = 180;
const FAST_AFTER_REPEATS = 6;
const FAST_STEP = 5;

const ICONS = {
	next: '<path d="M9 5l7 7-7 7"/>',
	back: '<path d="M15 5l-7 7 7 7"/>',
	check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
	hdmi: '<path d="M4 8h16v5l-2.5 3h-11L4 13z"/>',
	wifi: '<path d="M3.5 9.5a12.5 12.5 0 0117 0M6.5 13a8 8 0 0111 0M9.5 16.3a3.7 3.7 0 015 0M12 19.3h.01"/>',
	offline: '<path d="M3 3l18 18M3.5 9.5a12.5 12.5 0 014.6-2.8M12 5.8a12.5 12.5 0 018.5 3.7M9.5 16.3a3.7 3.7 0 015 0M12 19.3h.01"/>',
	cable: '<path d="M5 9h14v8H5zM8 17v3M12 17v3M16 17v3M9 9V5h6v4"/>',
	picture: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 16.5l4.7-4.4 3.6 3.3 3.4-3 5.3 4.6"/>',
	sound: '<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5zM15.5 9.2a4 4 0 010 5.6M18 6.7a7.5 7.5 0 010 10.6"/>',
	network: '<path d="M3.5 9.5a12.5 12.5 0 0117 0M6.5 13a8 8 0 0111 0M9.5 16.3a3.7 3.7 0 015 0M12 19.3h.01"/>',
	games: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4M15.5 11.5h.01M18 13.5h.01"/>',
	tv: '<rect x="3" y="4.5" width="18" height="12.5" rx="2.5"/><path d="M9 20.5h6"/>'
};

const tv = {
	app: '', inputs: [], values: {}, limits: {}, pictureMode: '', video: null, soundOutput: '', sleep: 0,
	network: null, networks: [], joining: '', failed: '', audioDevices: [], version: {}
};

const panel = document.getElementById('panel');
let opened = false;
let prepared = false;
let views = [];
let focused = null;
const topView = () => views[views.length - 1];
const openPage = () => { const view = views.find((entry) => entry.page); return view && view.page(); };

function make(className, html) {
	const element = document.createElement('div');
	element.className = className;
	if (html) element.innerHTML = html;
	return element;
}
const icon = (name) => '<svg viewBox="0 0 24 24">' + ICONS[name] + '</svg>';
const setText = (element, value) => { if (element.textContent !== value) element.textContent = value; };

let revision = 0;
let rereadTimer = 0;
const writing = {};

function write(id, value, send) {
	const slot = writing[id] || (writing[id] = { busy: false, queued: false, value: undefined });
	revision++;
	slot.value = value;
	slot.queued = true;
	if (slot.busy) return;
	slot.busy = true;
	const next = () => {
		if (!slot.queued) {
			slot.busy = false;
			clearTimeout(rereadTimer);
			rereadTimer = setTimeout(refresh, REREAD_AFTER_WRITE_MS);
			return;
		}
		slot.queued = false;
		send(slot.value).then(next, (error) => { console.warn(id + ': ' + error.message); next(); });
	};
	next();
}
const isWriting = () => Object.keys(writing).some((id) => writing[id].busy);

const isSwitch = (options) => options.length === 2 && ['on', 'true'].some((on) => options.indexOf(on) !== -1) && ['off', 'false'].some((off) => options.indexOf(off) !== -1);
const isOn = (value) => value === 'on' || value === 'true' || value === true;

const settingRows = [];
function setting(category, key, extra) {
	const limits = () => (tv.limits[category] || {})[key];
	const row = Object.assign({
		category: category,
		key: key,
		name: () => text(row.label || key),
		usable: () => {
			const limit = limits();
			return !!limit && limit.usable && row.value() !== undefined && (limit.max !== undefined || limit.options.length > 1);
		},
		kind: () => (limits().max !== undefined ? 'slider' : isSwitch(limits().options) ? 'switch' : 'choice'),
		value: () => (tv.values[category] || {})[key],
		range: () => limits(),
		options: () => limits().options,
		word: (value) => valueText(key, value),
		write: (value) => {
			const app = row.perApp ? tv.app : '';
			tv.values[category][key] = value;
			write(category + '.' + key, value, (latest) => TV.saveSettings(category, { [key]: latest }, app));
		}
	}, extra);
	settingRows.push(row);
	return row;
}

const inGameMode = () => /game/i.test(tv.pictureMode);
const inputPort = () => (tv.inputs.find((input) => input.id === tv.app) || {}).port;
const whenUsable = (row, condition) => {
	const usable = row.usable;
	row.usable = () => condition() && usable();
	return row;
};
const orInGames = (key, gameKey) => {
	const game = whenUsable(setting('other', gameKey, { label: key }), inGameMode);
	return [whenUsable(setting('picture', key), () => !game.usable()), game];
};
const perPort = (key, label) => HDMI_PORTS.map((port) => whenUsable(setting('other', key + 'HDMI' + port, { label: label }), () => inputPort() === port));

const deepColorPorts = perPort('uhdDeepColor', 'uhdDeepColor');
const deepColorHere = whenUsable(setting('other', 'uhdDeepColor'), () => !deepColorPorts.some((row) => row.usable()));

const soundOutputRow = () => ({
	name: () => text('soundOutput'),
	usable: () => !!tv.soundOutput,
	kind: () => 'choice',
	value: () => tv.soundOutput,
	options: () => (SOUND_OUTPUTS.indexOf(tv.soundOutput) === -1 ? SOUND_OUTPUTS.concat(tv.soundOutput) : SOUND_OUTPUTS),
	word: (value) => valueText('soundOutput', value),
	write: (value) => { tv.soundOutput = value; write('soundOutput', value, TV.setSoundOutput); }
});

const sleepRow = () => ({
	name: () => text('sleepTimer'),
	usable: () => true,
	kind: () => 'choice',
	value: () => (tv.sleep ? String(tv.sleep) : 'off'),
	options: () => SLEEP_MINUTES,
	word: (value) => valueText('sleepTimer', value),
	write: (value) => { tv.sleep = Number(value) || 0; write('sleepTimer', tv.sleep, TV.setSleepMinutes); }
});

const action = (label, press, extra) => Object.assign({ name: () => text(label), usable: () => true, kind: () => 'action', press: press }, extra);
const separator = { separator: true };

function networkNote() {
	const status = tv.network;
	if (!status || !status.link) return text('offline');
	return [text(status.online ? 'connected' : 'noInternet'), status.wired ? text('cable') : status.band].filter(Boolean).join(' · ');
}
const linkSsid = () => (tv.network && tv.network.link && tv.network.link.ssid) || '';

function networkRow(index) {
	const network = () => tv.networks[index];
	return {
		name: () => network().name,
		usable: () => !!network() && !!tv.network && !tv.network.radioOff,
		kind: () => 'page',
		word: () => {
			const ssid = network().ssid;
			if (tv.joining === ssid) return text('connecting');
			if (tv.failed === ssid) return text('failed');
			if (linkSsid() === ssid) return networkNote();
			return network().profile !== undefined ? text('saved') : '';
		},
		press: () => pressNetwork(network())
	};
}

function pressNetwork(network) {
	if (linkSsid() === network.ssid || (network.profile !== undefined && tv.failed === network.ssid)) {
		openConfirm(network.name, text('forgetNote'), text('forget'), () => {
			closeView();
			TV.forgetNetwork(network.profile).then(startScans, startScans);
		});
	} else if (network.profile !== undefined || !network.security) join(network);
	else openPassword(network);
}

function join(network, password) {
	tv.joining = network.ssid;
	tv.failed = '';
	update();
	TV.joinNetwork(network, password).then(() => true, () => false).then((accepted) => {
		tv.joining = '';
		if (!accepted) tv.failed = network.ssid;
		startScans();
		refresh();
	});
}

function openPassword(network) {
	const nameField = network.hidden ? { field: true, name: () => text('networkName') } : null;
	const passwordField = { field: true, name: () => text('password'), submit: () => submit() };
	const submit = () => {
		const ssid = nameField ? nameField.text().trim() : network.ssid;
		const password = passwordField.text();
		if (!ssid) return setFocus(nameField);
		if (password.length < 8 && !(network.hidden && !password)) return setFocus(passwordField);
		closeView();
		join(Object.assign({}, network, { ssid: ssid }), password);
	};
	if (nameField) nameField.submit = () => setFocus(passwordField);
	openList(network.hidden ? text('otherNetwork') : network.name, text('passwordNote'), [nameField, passwordField, action('connect', submit)].filter(Boolean));
}

const addressRow = {
	name: () => text('address'),
	usable: () => !!tv.network && !!tv.network.link,
	kind: () => 'choice',
	value: () => (tv.network.link.method === 'manual' ? 'fixed' : 'auto'),
	options: () => ['auto', 'fixed'],
	word: (value) => valueText('address', value),
	summary: () => tv.network.link.ipAddress || '',
	write: (value) => {
		const link = tv.network.link;
		const ssid = link.ssid ? { ssid: link.ssid } : {};
		const servers = [link.dns1, link.dns2].filter(Boolean);
		link.method = value === 'fixed' ? 'manual' : 'dhcp';
		write('address', value, () => (value === 'fixed'
			? TV.setAddress(Object.assign({ method: 'manual', address: link.ipAddress, netmask: link.netmask, gateway: link.gateway }, ssid)).then(() => TV.setDns(servers, link.ssid))
			: TV.setAddress(Object.assign({ method: 'dhcp' }, ssid))));
	}
};

const dnsRow = {
	name: () => text('dns'),
	usable: () => !!tv.network && !!tv.network.link,
	kind: () => 'choice',
	value: () => {
		const link = tv.network.link;
		if (!link.dns1 || link.dns1 === link.gateway) return 'auto';
		return Object.keys(DNS).find((name) => DNS[name][0] === link.dns1) || link.dns1;
	},
	options: () => { const names = Object.keys(DNS); const value = dnsRow.value(); return names.indexOf(value) === -1 ? names.concat(value) : names; },
	word: (value) => (value === 'auto' ? valueText('dns', value) : value),
	write: (value) => {
		const link = tv.network.link;
		const servers = value === 'auto' ? [link.gateway] : DNS[value] || [value];
		link.dns1 = servers[0];
		write('dns', servers, (latest) => TV.setDns(latest, link.ssid));
	}
};

const wifiRow = {
	name: () => text('wifi'),
	usable: () => !!tv.network,
	kind: () => 'switch',
	value: () => (tv.network.radioOff ? 'off' : 'on'),
	options: () => ['on', 'off'],
	write: (value) => {
		tv.network.radioOff = value === 'off';
		write('wifi', value === 'on', TV.setWifi);
		if (value === 'on') startScans();
	}
};

const bluetoothRow = {
	name: () => text('bluetooth'),
	usable: () => true,
	kind: () => 'page',
	word: () => { const device = tv.audioDevices.find((entry) => entry.state === 'connected'); return device ? device.name : text('none'); },
	press: () => openBluetooth()
};

function openBluetooth() {
	const rows = [];
	const add = (device) => {
		if (rows.some((row) => row.address === device.address)) return;
		let status = '';
		const connected = () => tv.audioDevices.some((entry) => entry.address === device.address && entry.state === 'connected');
		const row = {
			address: device.address,
			name: () => device.name,
			usable: () => true,
			kind: () => 'page',
			word: () => status || (connected() ? text('connected') : ''),
			press: () => {
				status = text('connecting');
				update();
				(connected() ? TV.disconnectAudio : TV.connectAudio)(device.address)
					.then(() => { status = ''; }, () => { status = text('failed'); })
					.then(refresh);
			}
		};
		rows.push(row);
		view.append(row);
		waiting.usable = () => false;
		update();
	};
	const waiting = { name: () => text('searching'), usable: () => true, kind: () => 'action', press: () => {} };
	const view = openList(text('bluetooth'), text('bluetoothNote'), [waiting]);
	tv.audioDevices.forEach(add);
	view.stop = TV.searchAudio(add);
}

function openConfirm(title, note, label, confirm) {
	openList(title, note, [action('cancel', closeView), { name: () => label, usable: () => true, kind: () => 'action', press: confirm }]);
}

const avSyncDelay = whenUsable(setting('sound', 'avSyncSpeaker'), () => isOn((tv.values.sound || {}).avSync));

const pictureModeRow = () => setting('picture', 'pictureMode', {
	keepsList: true,
	write: (value) => {
		tv.values.picture.pictureMode = tv.pictureMode = value;
		write('picture.pictureMode', value, (latest) => TV.saveSettings('picture', { pictureMode: latest }));
	}
});
const soundModeRow = () => setting('sound', 'soundMode', { keepsList: true });

const QUICK_ROWS = [
	setting('picture', 'backlight'), pictureModeRow(), soundModeRow(), soundOutputRow(), sleepRow(),
	action('screenOff', () => afterRelease(() => close(TV.screenOff))), separator, action('allSettings', () => openPages('picture'), { opens: true })
];

const inputTitle = () => (tv.inputs.find((input) => input.id === tv.app) || {}).title || '';
function rangeName(type) {
	if (!type || /^(none|sdr)$/i.test(type)) return 'SDR';
	if (/dolby/i.test(type)) return 'Dolby Vision';
	if (/hlg/i.test(type)) return 'HLG';
	if (/10.?(\+|p)/i.test(type)) return 'HDR10+';
	return /10/.test(type) ? 'HDR10' : 'HDR';
}
const videoRange = () => (tv.video ? rangeName((tv.video.videoInfo || {}).hdrType) : '');
function signalText() {
	const video = tv.video;
	if (!video || !video.height) return '';
	const size = video.height === 2160 ? '4K' : video.height === 4320 ? '8K' : video.height + (/interlace/i.test(video.scanType) ? 'i' : 'p');
	const rate = Math.round(video.frameRate || 0);
	return (rate ? size + ' ' + rate + ' Hz' : size) + ' · ' + videoRange();
}

const PAGES = [
	{ id: 'picture', reads: ['picture', 'other', 'aspectRatio', 'video'], note: () => [inputTitle(), videoRange()].filter(Boolean).join(' · '), rows: [
		pictureModeRow(), setting('picture', 'backlight'),
		...orInGames('contrast', 'gameAdjustContrast'), ...orInGames('brightness', 'gameBlackLevel'), ...orInGames('color', 'gameColorDepth'), ...orInGames('sharpness', 'gameSharpness'),
		setting('picture', 'colorTemperature'), setting('picture', 'hdrDynamicToneMapping'), setting('aspectRatio', 'arcPerApp', { perApp: true }),
		setting('picture', 'energySaving'), setting('picture', 'eyeComfortMode')
	] },
	{ id: 'sound', reads: ['sound', 'soundOutput', 'audioDevices'], note: () => (tv.soundOutput ? valueText('soundOutput', tv.soundOutput) : ''), rows: [
		soundModeRow(), soundOutputRow(), bluetoothRow, setting('sound', 'audioBalance'), setting('sound', 'autoVolume'), setting('sound', 'supportATMOS'),
		setting('sound', 'avSync'), avSyncDelay, setting('sound', 'eArcSupport'), setting('sound', 'soundOutputDigital')
	] },
	{ id: 'network', reads: ['network', 'wake'], note: () => networkNote(), rows: [
		wifiRow, ...Array.from({ length: NETWORK_ROWS }, (unused, index) => networkRow(index)),
		action('otherNetwork', () => openPassword({ hidden: true, ssid: '', security: 'psk' }), { opens: true, usable: () => !!tv.network && !tv.network.radioOff }),
		separator, addressRow, dnsRow, setting('network', 'wolwowlOnOff')
	] },
	{ id: 'games', reads: ['picture', 'other'], note: inputTitle, empty: 'gamesNote', rows: [
		...perPort('gameOptimization', 'gameOptimizationPort'), setting('other', 'gameOptimization'), setting('other', 'inputOptimization'), setting('other', 'gameGenre'),
		setting('other', 'blackStabilizer'), setting('other', 'whiteStabilizer'), setting('other', 'freesync'), ...deepColorPorts, deepColorHere
	] },
	{ id: 'tv', reads: ['sleep', 'other', 'time', 'option', 'version'], note: () => [tv.version.sdkVersion, tv.version.firmwareVersion].filter(Boolean).join(' · '), rows: [
		sleepRow(), setting('other', 'simplinkEnable'), setting('other', 'simplinkAutoPowerOn'), setting('option', 'quickStartMode'), setting('time', 'autoOff15Min'),
		setting('option', 'standByLight'), setting('option', 'pointerSpeed'), separator,
		action('restart', () => openConfirm(text('restart'), '', text('restartNow'), () => close(TV.restart)), { opens: true }),
		action('lgSettings', () => close(() => TV.launch(LG_SETTINGS_APP)), { opens: true, note: 'lgSettingsNote' })
	] }
];
const QUICK_READS = ['picture', 'sound', 'soundOutput', 'sleep', 'video', 'network'];

const keysOf = (category) => settingRows.filter((row) => row.category === category).map((row) => row.key).filter((key, index, all) => all.indexOf(key) === index);
const keepSettings = (category) => (read) => () => {
	tv.values[category] = read.values;
	tv.limits[category] = read.limits;
	if (category === 'picture') tv.pictureMode = read.values.pictureMode || '';
};
const readSettings = (category, app) => TV.settings(category, keysOf(category), app).then(keepSettings(category));
const READERS = {
	picture: () => readSettings('picture'),
	other: () => readSettings('other'),
	sound: () => readSettings('sound'),
	time: () => readSettings('time'),
	option: () => readSettings('option'),
	wake: () => readSettings('network'),
	aspectRatio: () => TV.foreground().then((app) => readSettings('aspectRatio', app)),
	video: () => TV.video().then((video) => () => { tv.video = video; }),
	soundOutput: () => TV.soundOutput().then((output) => () => { tv.soundOutput = output; }),
	sleep: () => TV.sleepMinutes().then((minutes) => () => { tv.sleep = minutes; }),
	network: () => TV.networkStatus().then((status) => () => { tv.network = status; }),
	audioDevices: () => TV.pairedAudio().then((devices) => () => { tv.audioDevices = devices; }),
	version: () => TV.version().then((version) => () => { tv.version = version; }),
	place: () => Promise.all([TV.foreground(), TV.inputs()]).then(([app, inputs]) => () => { tv.app = app; tv.inputs = inputs; })
};

function read(names) {
	if (isWriting()) return Promise.resolve();
	const started = revision;
	const unique = ['place'].concat(names).filter((name, index, all) => all.indexOf(name) === index);
	return Promise.all(unique.map((name) => READERS[name]().catch((error) => { console.warn(name + ': ' + error.message); return () => {}; }))).then((results) => {
		if (started !== revision) return;
		results.forEach((keep) => keep());
		update();
	});
}
const currentReads = () => (openPage() || { reads: QUICK_READS }).reads;
function refresh() { return read(currentReads()); }
const readEverything = () => read(PAGES.reduce((names, page) => names.concat(page.reads), QUICK_READS));

let scansLeft = 0;
let scanTimer = 0;
function startScans() {
	scansLeft = NETWORK_SCANS;
	scan();
}
function scan() {
	clearTimeout(scanTimer);
	if (!opened || !scansLeft || (openPage() || {}).id !== 'network') return;
	scansLeft--;
	TV.networks().then((found) => {
		const place = (network) => {
			const index = tv.networks.findIndex((known) => known.ssid === network.ssid);
			return index === -1 ? NETWORK_ROWS : index;
		};
		const rank = (network) => (network.ssid === linkSsid() ? 100 : 0) + (network.profile !== undefined ? 10 : 0) + network.bars;
		const holdOrder = focused && focused.row && focused.row.press && !focused.row.opens && tv.networks.length;
		tv.networks = found.sort((a, b) => (holdOrder && place(a) - place(b)) || rank(b) - rank(a)).slice(0, NETWORK_ROWS);
		update();
	}, () => {}).then(() => { scanTimer = setTimeout(scan, SCAN_EVERY_MS); });
}

function buildRow(row) {
	const element = make('row', '<span class="name"><span></span></span>');
	element.row = row;
	row.element = element;
	const label = element.querySelector('.name span');
	if (row.field) {
		element.innerHTML = '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false">';
		const input = element.firstChild;
		input.placeholder = row.name();
		row.text = () => input.value;
		row.press = row.submit;
		row.update = () => true;
		return element;
	}
	if (row.note) {
		const note = document.createElement('small');
		note.textContent = text(row.note);
		label.parentNode.appendChild(note);
	}
	let kind = '';
	const dress = () => {
		while (element.children.length > 1) element.removeChild(element.lastChild);
		const html = {
			slider: '<span class="track"><i></i></span><span class="num"></span>',
			switch: '<span class="switch"><i></i></span>',
			choice: '<span class="val"></span>' + icon('next'),
			page: '<span class="val"></span>' + icon('next'),
			option: icon('check'),
			action: row.opens ? icon('next') : ''
		}[kind];
		element.insertAdjacentHTML('beforeend', html);
	};
	row.update = () => {
		const usable = row.usable();
		element.hidden = !usable;
		if (!usable) return false;
		if (row.kind() !== kind) { kind = row.kind(); dress(); }
		setText(label, row.name());
		if (kind === 'slider') {
			const range = row.range();
			element.querySelector('.track i').style.width = (row.value() - range.min) / (range.max - range.min) * 100 + '%';
			setText(element.querySelector('.num'), row.word(row.value()));
		} else if (kind === 'switch') element.querySelector('.switch').classList.toggle('on', isOn(row.value()));
		else if (kind === 'choice') setText(element.querySelector('.val'), row.summary ? row.summary() : row.word(row.value()));
		else if (kind === 'page') setText(element.querySelector('.val'), row.word());
		else if (kind === 'option') element.querySelector('svg').style.visibility = row.selected() ? '' : 'hidden';
		return true;
	};
	return element;
}

function pressRow(row) {
	const kind = row.field || row.press ? 'action' : row.kind();
	if (kind === 'action') row.press();
	else if (kind === 'switch') toggle(row);
	else if (kind === 'choice') openChoice(row);
}
const isSlider = (row) => !row.field && !row.press && row.kind() === 'slider';
function toggle(row) {
	const options = row.options();
	row.write(options[options.indexOf(row.value()) === 0 ? 1 : 0]);
	update();
}
function step(row, direction, repeats) {
	const kind = row.field || row.press ? 'action' : row.kind();
	if (kind === 'slider') {
		const range = row.range();
		const amount = repeats > FAST_AFTER_REPEATS && range.max - range.min > 30 ? FAST_STEP : 1;
		const value = Math.min(range.max, Math.max(range.min, Number(row.value()) + direction * amount));
		if (value !== row.value()) row.write(value);
	} else if (kind === 'switch') {
		if (isOn(row.value()) !== direction > 0) toggle(row);
	} else if (kind === 'choice') {
		const options = row.options();
		const next = options[options.indexOf(row.value()) + direction];
		if (next !== undefined) row.write(next);
	} else return false;
	update();
	return true;
}

function fillList(list, rows) {
	rows.forEach((row) => list.appendChild(row.separator ? make('sep') : buildRow(row)));
}
const usableElements = (list) => [].filter.call(list.children, (element) => element.row && !element.hidden);

function quickView() {
	const element = make('view', '<div class="bar"><span></span><div class="net"><i></i><span></span></div></div><div class="inputs"></div><div class="list"></div><div class="signal"></div>');
	const [bar, inputs, list, signal] = element.children;
	fillList(list, QUICK_ROWS);
	let drawnInputs = '';
	let drawnNetwork = '';
	const drawInputs = () => {
		const wanted = JSON.stringify(tv.inputs);
		if (wanted !== drawnInputs) {
			drawnInputs = wanted;
			inputs.innerHTML = '';
			tv.inputs.forEach((input) => {
				const card = make('input', icon('hdmi') + '<span></span>');
				card.lastChild.textContent = input.title;
				card.input = input;
				inputs.appendChild(card);
			});
		}
		[].forEach.call(inputs.children, (card) => card.classList.toggle('on', card.input.id === tv.app));
	};
	return {
		element: element,
		update: () => {
			setText(bar.firstChild, new Date().toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }));
			const status = tv.network;
			const networkIcon = !status ? '' : !status.link ? 'offline' : status.wired ? 'cable' : 'wifi';
			if (networkIcon !== drawnNetwork) { drawnNetwork = networkIcon; bar.lastChild.firstChild.outerHTML = '<i style="display:flex">' + icon(networkIcon) + '</i>'; }
			setText(bar.lastChild.lastChild, !status ? '' : !status.link ? text('offline') : status.wired ? text('cable') : status.name);
			drawInputs();
			QUICK_ROWS.forEach((row) => row.update && row.update());
			setText(signal, signalText());
			signal.hidden = !signal.textContent;
		},
		first: () => QUICK_ROWS[0].element.hidden ? usableElements(list)[0] : QUICK_ROWS[0].element,
		move: (x, y) => {
			const cards = [].slice.call(inputs.children);
			const rows = usableElements(list);
			if (focused.input) {
				if (x) return cards[cards.indexOf(focused) + x];
				return y > 0 ? rows[0] : rows[rows.length - 1];
			}
			if (x) return step(focused.row, x, held) && null;
			const target = rows[rows.indexOf(focused) + y];
			return target || (y < 0 ? cards.find((card) => card.input.id === tv.app) || cards[0] : cards[0]);
		},
		back: () => close()
	};
}

function pagesView(startId) {
	const element = make('view full', '<div class="tabs"></div><div class="page"><div class="head"><span></span><small></small></div><div class="note"></div><div class="list"></div></div>');
	const tabs = element.firstChild;
	const [head, note, list] = element.lastChild.children;
	let page = null;
	PAGES.forEach((entry) => {
		const tab = make('tab', icon(entry.id) + '<span></span>');
		tab.lastChild.textContent = text(entry.id);
		tab.page = entry;
		tabs.appendChild(tab);
	});
	const select = (entry) => {
		if (page === entry) return;
		page = entry;
		list.innerHTML = '';
		list.scrollTop = 0;
		fillList(list, page.rows);
		[].forEach.call(tabs.children, (tab) => tab.classList.toggle('on', tab.page === page));
		setText(head.firstChild, text(page.id));
		view.update();
		refresh();
		if (page.id === 'network') startScans();
	};
	const view = {
		element: element,
		page: () => page || PAGES[0],
		select: select,
		update: () => {
			page.rows.forEach((row) => row.update && row.update());
			setText(head.lastChild, page.note());
			const empty = page.empty && !usableElements(list).length;
			note.hidden = !empty;
			if (empty) setText(note, text(page.empty));
			markOverflow(list);
		},
		first: () => usableElements(list)[0] || view.tab(),
		tab: () => [].find.call(tabs.children, (tab) => tab.page === page),
		move: (x, y) => {
			if (focused.page) {
				if (x) return x > 0 ? usableElements(list)[0] : null;
				const tab = tabs.children[[].indexOf.call(tabs.children, focused) + y];
				if (tab) select(tab.page);
				return tab;
			}
			if (x) {
				if (isSlider(focused.row)) return step(focused.row, x, held) && null;
				if (x < 0) return view.tab();
				return pressRow(focused.row);
			}
			const rows = usableElements(list);
			return rows[rows.indexOf(focused) + y];
		},
		back: () => { if (!focused.page) setFocus(view.tab()); else if (views.length > 1) closeView(); else close(); }
	};
	view.start = () => select(PAGES.find((entry) => entry.id === startId) || PAGES[0]);
	return view;
}

function listView(title, note, rows) {
	const element = make('view choice', '<div class="title">' + icon('back') + '<span></span></div><div class="note"></div><div class="list"></div>');
	const [head, noteElement, list] = element.children;
	setText(head.lastChild, title);
	setText(noteElement, note);
	noteElement.hidden = !note;
	const all = rows.slice();
	fillList(list, all);
	return {
		element: element,
		append: (row) => { all.push(row); list.appendChild(buildRow(row)); },
		update: () => { all.forEach((row) => row.update()); markOverflow(list); },
		first: () => (all.find((row) => row.selected && row.selected()) || {}).element || usableElements(list)[0],
		move: (x, y) => {
			if (x) return null;
			const elements = usableElements(list);
			return elements[elements.indexOf(focused) + y];
		},
		back: closeView
	};
}

function openList(title, note, rows) {
	const view = listView(title, note, rows);
	pushView(view);
	return view;
}

function openChoice(row) {
	openList(row.name(), '', row.options().map((value) => ({
		name: () => row.word(value),
		usable: () => true,
		kind: () => 'option',
		selected: () => row.value() === value,
		press: () => {
			const already = row.value() === value;
			if (!already) row.write(value);
			if (already || !row.keepsList) closeView(); else update();
		}
	})));
}

function markOverflow(list) {
	list.classList.toggle('above', list.scrollTop > 2);
	list.classList.toggle('below', list.scrollTop + list.clientHeight < list.scrollHeight - 2);
}

function pushView(view) {
	const under = topView();
	if (under) { under.element.hidden = true; under.focus = focused; }
	views.push(view);
	panel.appendChild(view.element);
	if (view.start) view.start(); else view.update();
	drawPlace();
	setFocus(view.first());
}

function closeView() {
	const view = views.pop();
	if (view.stop) view.stop();
	panel.removeChild(view.element);
	const under = topView();
	under.element.hidden = false;
	drawPlace();
	under.update();
	setFocus(under.focus && !under.focus.hidden && panel.contains(under.focus) ? under.focus : under.first());
	refresh();
}

function resetViews(pageId) {
	while (views.length) {
		const view = views.pop();
		if (view.stop) view.stop();
	}
	panel.innerHTML = '';
	focused = null;
	pushView(pageId ? pagesView(pageId) : quickView());
	prepared = !pageId;
}
function openPages(pageId) {
	const view = pagesView(pageId);
	pushView(view);
	setFocus(view.tab());
	readEverything();
}

function drawPlace() {
	document.body.classList.toggle('on-home', HOME_APPS.indexOf(tv.app) !== -1);
	document.body.classList.toggle('wide', !!topView().page);
}

function setFocus(target) {
	const element = target && target.element ? target.element : target;
	if (!element) return;
	if (focused) focused.classList.remove('focus');
	const typing = document.activeElement;
	if (typing && typing.tagName === 'INPUT' && !element.contains(typing)) typing.blur();
	focused = element;
	element.classList.add('focus');
	const list = element.parentNode;
	if (list.classList.contains('list')) {
		const above = element.offsetTop - list.offsetTop;
		const margin = element.offsetHeight;
		if (above - margin < list.scrollTop) list.scrollTop = above - margin;
		else if (above + element.offsetHeight + margin > list.scrollTop + list.clientHeight) list.scrollTop = above + element.offsetHeight + margin - list.clientHeight;
		markOverflow(list);
	}
	const input = element.querySelector('input');
	if (input) input.focus();
}

function update() {
	if (!views.length) return;
	const view = topView();
	view.update();
	drawPlace();
	if (!focused || focused.hidden || !panel.contains(focused)) setFocus(view.first());
}

let lastPress = 0;
let ticking = 0;
let closing = 0;
function open(pageId) {
	clearTimeout(closing);
	opened = true;
	lastPress = Date.now();
	const known = !!tv.app;
	TV.show();
	if (pageId || !prepared) resetViews(pageId); else setFocus(topView().first());
	prepared = false;
	const ready = pageId ? readEverything() : refresh();
	const appear = () => requestAnimationFrame(() => { if (opened) document.body.classList.add('open'); });
	if (known) appear();
	else Promise.race([ready, new Promise((resolve) => setTimeout(resolve, FIRST_READ_WAIT_MS))]).then(() => { setFocus(views[0].first()); appear(); });
	clearInterval(ticking);
	ticking = setInterval(() => {
		if (Date.now() - lastPress > IDLE_CLOSE_MS) close(); else refresh();
	}, REFRESH_EVERY_MS);
}

function close(then) {
	if (!opened) return;
	opened = false;
	okDown = false;
	clearInterval(ticking);
	clearTimeout(scanTimer);
	document.body.classList.remove('open');
	closing = setTimeout(() => {
		TV.hide();
		if (then) then().catch((error) => console.warn(error.message));
		resetViews();
	}, CLOSE_ANIMATION_MS);
}

function pressFocused() {
	if (focused.input) {
		const id = focused.input.id;
		close(id === tv.app ? undefined : () => TV.launch(id));
	} else if (focused.page) setFocus(topView().first());
	else pressRow(focused.row);
}

let okDown = false;
let onRelease = null;

function afterRelease(run) {
	if (okDown) onRelease = run;
	else run();
}

document.addEventListener('keyup', (event) => {
	if (event.keyCode !== KEY.OK) return;
	okDown = false;
	if (onRelease) onRelease();
	onRelease = null;
});

let held = 0;
document.addEventListener('keydown', (event) => {
	if (!opened) return;
	lastPress = Date.now();
	held = event.repeat ? held + 1 : 0;
	const view = topView();
	const arrows = { [KEY.LEFT]: [-1, 0], [KEY.RIGHT]: [1, 0], [KEY.UP]: [0, -1], [KEY.DOWN]: [0, 1] };
	const typing = focused.querySelector('input');
	if (typing && (event.keyCode === KEY.LEFT || event.keyCode === KEY.RIGHT)) return;
	if (arrows[event.keyCode]) setFocus(view.move(...arrows[event.keyCode]));
	else if (event.keyCode === KEY.OK) {
		if (!event.repeat) {
			okDown = true;
			pressFocused();
		}
	}
	else if (event.keyCode === KEY.BACK || event.keyCode === KEY.ESC) view.back();
	else return;
	event.preventDefault();
});

const pointed = (event) => event.target.closest('.row, .input, .tab');
document.addEventListener('mousemove', (event) => {
	lastPress = Date.now();
	const element = opened && pointed(event);
	if (element && element !== focused) setFocus(element);
});
document.addEventListener('click', (event) => {
	if (!opened) return;
	if (!panel.contains(event.target)) return close();
	if (event.target.closest('.title')) return closeView();
	const element = pointed(event);
	if (!element) return;
	if (element.page) return topView().select(element.page);
	const track = event.target.closest('.track');
	if (track) {
		const box = track.getBoundingClientRect();
		const range = element.row.range();
		element.row.write(Math.round(range.min + (event.clientX - box.left) / box.width * (range.max - range.min)));
		return update();
	}
	pressFocused();
});
document.addEventListener('wheel', (event) => { if (opened) setFocus(topView().move(0, event.deltaY > 0 ? 1 : -1)); });

document.addEventListener('visibilitychange', () => {
	if (!document.hidden || !opened) return;
	opened = false;
	clearInterval(ticking);
	document.body.classList.remove('open');
	resetViews();
});

document.addEventListener('webOSRelaunch', (event) => {
	const params = event.detail || {};
	if (params.preload) return;
	if (opened && !params.page) close(); else open(params.page);
});

const launched = TV.launchParams();
if (launched.preload) {
	resetViews();
	refresh();
} else open(launched.page);
