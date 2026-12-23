var SVC = 'luna://com.tvhome.app.service/';
var DEFAULT_SHOWN = ['youtube.leanback.v4', 'com.disney.disneyplus-prod', 'com.crunchyroll.webapp', 'com.webos.app.hdmi1'];
var K = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, ESC: 27, ONE: 49, NINE: 57, RED: 403 };
var SETTINGS_APP = 'com.palm.app.settings';
var NETWORK_APP = 'com.webos.app.firstuse-overlay';

var STRINGS = {
	en: {
		open: 'Open', showOnHome: 'Show on home', hideFromHome: 'Hide from home', move: 'Move', remove: 'Uninstall',
		pictureMode: 'Picture mode', pictureAllApps: 'Applies to every app.',
		filmMaker: 'Filmmaker', cinema: 'Cinema', normal: 'Standard', eco: 'Eco', game: 'Game', sports: 'Sports', vivid: 'Vivid',
		removeTitle: 'Uninstall {app}?', removeText: 'It leaves the TV. You can install it again from the LG store.',
		removeFailed: 'Could not uninstall {app}.', launchFailed: 'Could not open {app}.',
		cancel: 'Cancel', confirmRemove: 'Uninstall', close: 'Close',
		ethernet: 'Ethernet', offline: 'No connection', settings: 'Settings',
		morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening',
		openApps: 'Open apps', closeApp: 'Close {app}', closeAll: 'Close all',
		sleepTimer: 'Sleep timer', off: 'Off', soundOutput: 'Sound output', pictureModeApps: 'Picture mode for apps',
		allSettings: 'All settings', lgMenu: 'LG menu',
		out_tv_speaker: 'TV speakers', out_external_arc: 'HDMI ARC', out_tv_external_speaker: 'TV and external', out_external_optical: 'Optical', out_bt_soundbar: 'Bluetooth'
	},
	pt: {
		open: 'Abrir', showOnHome: 'Mostrar na home', hideFromHome: 'Esconder da home', move: 'Mover', remove: 'Desinstalar',
		pictureMode: 'Modo de imagem', pictureAllApps: 'Vale para todos os apps.',
		filmMaker: 'Filmmaker', cinema: 'Cinema', normal: 'Padrão', eco: 'Eco', game: 'Jogo', sports: 'Esportes', vivid: 'Vívido',
		removeTitle: 'Desinstalar {app}?', removeText: 'Ele sai da TV. Dá para instalar de novo pela loja da LG.',
		removeFailed: 'Não deu para desinstalar {app}.', launchFailed: 'Não deu para abrir {app}.',
		cancel: 'Cancelar', confirmRemove: 'Desinstalar', close: 'Fechar',
		ethernet: 'Ethernet', offline: 'Sem conexão', settings: 'Configurações',
		morning: 'Bom dia', afternoon: 'Boa tarde', evening: 'Boa noite',
		openApps: 'Apps abertos', closeApp: 'Fechar {app}', closeAll: 'Fechar todos',
		sleepTimer: 'Timer de desligar', off: 'Desligado', soundOutput: 'Saída de som', pictureModeApps: 'Modo de imagem dos apps',
		allSettings: 'Todas as configurações', lgMenu: 'Menu da LG',
		out_tv_speaker: 'Alto-falantes da TV', out_external_arc: 'HDMI ARC', out_tv_external_speaker: 'TV e saída externa', out_external_optical: 'Óptica', out_bt_soundbar: 'Bluetooth'
	}
};
var LANG = (navigator.language || 'en').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en';
var LOCALE = LANG === 'pt' ? 'pt-BR' : 'en-US';

var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">';
var SVG = {
	gear: ICON + '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
	wifi: ICON + '<path d="M3 9.5a13 13 0 0 1 18 0"/><path d="M6.2 13a8.4 8.4 0 0 1 11.6 0"/><path d="M9.4 16.4a4 4 0 0 1 5.2 0"/><circle cx="12" cy="19.6" r=".9" fill="currentColor" stroke="none"/></svg>',
	offline: ICON + '<path d="M3 3l18 18"/><path d="M3 9.5a13 13 0 0 1 5-3"/><path d="M12 5.3a13 13 0 0 1 9 4.2"/><path d="M9.4 16.4a4 4 0 0 1 5.2 0"/><circle cx="12" cy="19.6" r=".9" fill="currentColor" stroke="none"/></svg>',
	ethernet: ICON + '<path d="M5 9h14v8H5zM8 17v3M12 17v3M16 17v3M9 9V5h6v4"/></svg>',
	bluetooth: ICON + '<path d="M7 7l10 10-5 4V3l5 4L7 17"/></svg>',
	chevron: ICON + '<path d="M9 6l6 6-6 6"/></svg>',
	back: ICON + '<path d="M15 6l-6 6 6 6"/></svg>',
	check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
	sun: ICON + '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
	moon: ICON + '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
	cloud: ICON + '<path d="M7 18h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.6A3.3 3.3 0 0 0 7 18z"/></svg>',
	rain: ICON + '<path d="M7 15h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.6A3.3 3.3 0 0 0 7 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/></svg>',
	storm: ICON + '<path d="M7 15h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.6A3.3 3.3 0 0 0 7 15z"/><path d="M12.5 16l-2 3.2h3l-2 3.3"/></svg>'
};

var apps = [];
var byId = {};
var prefs = { order: DEFAULT_SHOWN.slice(), shown: DEFAULT_SHOWN.slice(), uses: {} };
var prefsLoaded = false;
var view = 'home';
var zone = 'row';
var homeFocus = 0;
var hiddenFocus = 0;
var statusFocus = 0;
var expanded = false;
var focusRestored = false;
var overlay = null;
var iconColor = {};
var net = { online: true, wired: false, ssid: '' };
var btNames = [];
var CARD_WIDTH_VW = 11;
var CARD_GAP_VW = 1.8;
var CARD_MAX_WIDTH_VW = 28;
var CARD_RATIO = 9 / 16;
var FOCUS_GROWTH = 0.5;
var AMBIENT_AFTER_MS = 60000;
var INPUTS_POLL_MS = 10000;
var BLUETOOTH_POLL_MS = 60000;
var PICTURE_MODES = ['filmMaker', 'cinema', 'normal', 'eco', 'game', 'sports', 'vivid'];
var inputSignal = {};
var ambient = false;
var ambientTimer = 0;
var ROW_LEFT_VW = 6;
var ROW_RIGHT_VW = 6;
var SELF_ID = 'com.tvhome.app';
var LEAVE_FALLBACK_MS = 8000;
var DRIFT_VW = 1.5;
var WEATHER_RETRY_MS = 60000;
var SERVICE_RETRY_MS = 3000;
var WIDE_ICON_RATIO = 1.3;
var SLEEP_VALUES = ['off', '30', '60', '90', '120'];
var SOUND_OUTPUTS = ['tv_speaker', 'external_arc', 'tv_external_speaker'];
var pointerMoved = false;
var rowKeys = {};
var statusKey = '';
var leaveTimer = 0;
var lastMinute = -1;
var weatherRetry = 0;

function $(id) { return document.getElementById(id); }

function t(key, app) {
	return (STRINGS[LANG][key] || STRINGS.en[key]).replace('{app}', app || '');
}

function call(method, params) {
	return new Promise(function (resolve, reject) {
		if (typeof window.PalmServiceBridge !== 'function') { reject(new Error('no PalmServiceBridge')); return; }
		var bridge = new window.PalmServiceBridge();
		var done = false;
		bridge.onservicecallback = function (msg) {
			if (done) return;
			done = true;
			var data;
			try { data = JSON.parse(msg); } catch (e) { reject(e); return; }
			if (data.returnValue === false) reject(new Error(data.errorText || method)); else resolve(data);
		};
		bridge.call(SVC + method, JSON.stringify(params || {}));
		setTimeout(function () { if (!done) { done = true; reject(new Error(method + ' timeout')); } }, 20000);
	});
}

function savePrefs() {
	if (prefsLoaded) call('setPrefs', { prefs: prefs }).catch(function () {});
}

function isShown(id) { return prefs.shown.indexOf(id) !== -1; }

function visibleApps() {
	var ids = prefs.order.filter(function (id) { return byId[id] && isShown(id); });
	apps.forEach(function (a) { if (isShown(a.id) && ids.indexOf(a.id) === -1) ids.push(a.id); });
	return ids.map(function (id) { return byId[id]; });
}

function hiddenApps() {
	var hidden = apps.filter(function (a) { return !isShown(a.id); });
	hidden.sort(function (a, b) { return (prefs.uses[b.id] || 0) - (prefs.uses[a.id] || 0) || a.title.localeCompare(b.title); });
	return hidden;
}

function setShown(id, on) {
	prefs.shown = prefs.shown.filter(function (x) { return x !== id; });
	prefs.order = prefs.order.filter(function (x) { return x !== id; });
	if (on) {
		prefs.shown.push(id);
		prefs.order.push(id);
	}
	savePrefs();
}

function tileEl(app) {
	var el = document.createElement('div');
	el.className = 'tile';
	var color = iconColor[app.id] || app.bgColor;
	if (color) el.style.background = color;
	if (app.icon) {
		var img = document.createElement('img');
		img.src = app.icon;
		img.alt = '';
		img.onload = function () { if (img.naturalWidth > img.naturalHeight * WIDE_ICON_RATIO) el.classList.add('wide'); };
		el.appendChild(img);
	} else {
		el.className += ' text';
		el.textContent = app.title;
	}
	return el;
}

function focusedApp() {
	if (zone === 'row') return visibleApps()[homeFocus];
	if (zone === 'row2') return hiddenApps()[hiddenFocus];
	return null;
}

function renderRow(el, list, focus, active, name, fixedWidth) {
	var rowWidth = 100 - ROW_LEFT_VW - ROW_RIGHT_VW;
	var capacity = Math.max(1, Math.floor((rowWidth + CARD_GAP_VW) / ((fixedWidth || CARD_WIDTH_VW) + CARD_GAP_VW)));
	var cardWidth = fixedWidth || (list.length > capacity ? CARD_WIDTH_VW
		: Math.min(CARD_MAX_WIDTH_VW, (rowWidth - (list.length - 1) * CARD_GAP_VW) / Math.max(1, list.length)));
	var shift = Math.max(0, Math.min(list.length - capacity, focus - capacity + 1));
	var key = cardWidth + '|' + list.map(function (a) { return a.id + ':' + (iconColor[a.id] || ''); }).join(',');
	if (key !== rowKeys[name]) {
		rowKeys[name] = key;
		el.innerHTML = '';
		list.forEach(function (app, i) {
			var card = document.createElement('div');
			card.className = 'card';
			card.appendChild(tileEl(app));
			card.style.width = cardWidth + 'vw';
			card.style.height = (cardWidth * CARD_RATIO) + 'vw';
			card.onmouseenter = function () {
				if (view !== 'home' || !pointerMoved) return;
				zone = name;
				if (name === 'row') homeFocus = i; else hiddenFocus = i;
				renderHome();
			};
			card.onclick = function () { if (view === 'home') launch(app); };
			el.appendChild(card);
		});
	}
	el.style.setProperty('--push', (cardWidth * FOCUS_GROWTH / 2) + 'vw');
	el.style.transform = 'translateX(' + (-shift * (cardWidth + CARD_GAP_VW)) + 'vw)';
	var moving = view === 'move' && name === 'row';
	list.forEach(function (app, i) {
		var c = el.children[i];
		var on = active && i === focus;
		c.classList.toggle('gone', i < shift);
		c.classList.toggle('nosignal', !!app.input && !app.wakesDevice && inputSignal[app.id] === false);
		c.classList.toggle('focus', on);
		c.classList.toggle('moving', on && moving);
		c.classList.toggle('push-l', active && i < focus);
		c.classList.toggle('push-r', active && i > focus);
	});
	return cardWidth;
}

function statusItems() {
	var items = [{ id: 'settings', icon: SVG.gear, label: t('settings'), run: openQuick }];
	if (!net.online) items.push({ id: 'net', icon: SVG.offline, label: t('offline'), alert: true, run: function () { openSettings('network'); } });
	else if (net.wired) items.push({ id: 'net', icon: SVG.ethernet, label: t('ethernet'), run: function () { openSettings('network'); } });
	else items.push({ id: 'net', icon: SVG.wifi, label: net.ssid || 'Wi-Fi', run: function () { openSettings('network'); } });
	if (btNames.length) items.push({ id: 'bt', icon: SVG.bluetooth, label: btNames.join(', '), run: function () { openSettings('Bluetooth'); } });
	return items;
}

function renderStatus() {
	var items = statusItems();
	if (statusFocus >= items.length) statusFocus = items.length - 1;
	var box = $('status');
	var key = items.map(function (it) { return it.id + ':' + it.label + ':' + !!it.alert; }).join('|');
	if (key !== statusKey) {
		statusKey = key;
		box.innerHTML = '';
		items.forEach(function (it, i) {
			var d = document.createElement('div');
			d.className = 'st' + (it.alert ? ' alert' : '');
			d.innerHTML = it.icon + '<span class="lbl"></span>';
			d.lastChild.textContent = it.label;
			d.onmouseenter = function () { if (view !== 'home' || !pointerMoved) return; zone = 'status'; statusFocus = i; renderHome(); };
			d.onclick = function () { if (view === 'home') { zone = 'status'; statusFocus = i; it.run(); } };
			box.appendChild(d);
		});
	}
	var menuOpen = !!(view === 'overlay' && overlay && overlay.menu);
	for (var i = 0; i < box.children.length; i++) {
		box.children[i].classList.toggle('focus', (zone === 'status' && i === statusFocus && view === 'home') || (menuOpen && i === 0));
	}
}

function renderHome() {
	var shown = visibleApps();
	var hidden = hiddenApps();
	if (homeFocus >= shown.length) homeFocus = Math.max(0, shown.length - 1);
	if (hiddenFocus >= hidden.length) hiddenFocus = Math.max(0, hidden.length - 1);
	if (!hidden.length && zone === 'row2') zone = 'row';
	if (!hidden.length) expanded = false;
	var home = $('home');
	home.classList.toggle('expanded', expanded);
	home.classList.toggle('moving-mode', view === 'move');
	var rowsActive = view === 'home' || view === 'move';
	var cardWidth = renderRow($('row'), shown, homeFocus, rowsActive && zone === 'row', 'row');
	renderRow($('row2'), hidden, hiddenFocus, rowsActive && zone === 'row2', 'row2', cardWidth);
	home.style.setProperty('--card-h', (cardWidth * CARD_RATIO) + 'vw');
	renderStatus();
}

function leaveHome() {
	$('home').classList.add('leaving');
	clearTimeout(leaveTimer);
	leaveTimer = setTimeout(returnHome, LEAVE_FALLBACK_MS);
}

function returnHome() {
	clearTimeout(leaveTimer);
	$('home').classList.remove('leaving');
}

function el(tag, cls, text) {
	var e = document.createElement(tag);
	if (cls) e.className = cls;
	if (text != null) e.textContent = text;
	return e;
}

function renderMenu(box) {
	box.innerHTML = '';
	if (overlay.title) {
		var head = el('div', 'mtitle');
		head.innerHTML = SVG.back;
		head.appendChild(el('span', '', overlay.title));
		box.appendChild(head);
	}
	overlay.items.forEach(function (item, i) {
		if (item.sep) box.appendChild(el('div', 'msep'));
		var row = el('div', 'mrow' + (i === overlay.focus ? ' focus' : ''));
		if (item.check !== undefined) {
			if (item.check) row.insertAdjacentHTML('beforeend', SVG.check); else row.appendChild(el('span', 'nochk'));
		}
		var name = el('span', 'name', item.label);
		if (item.sub) name.appendChild(el('small', '', item.sub));
		row.appendChild(name);
		if (item.value) row.appendChild(el('span', 'val', item.value));
		if (item.chevron) row.insertAdjacentHTML('beforeend', SVG.chevron);
		row.onclick = function () { overlay.focus = i; item.run(); };
		box.appendChild(row);
	});
}

function renderDialog(box) {
	box.innerHTML = '';
	if (overlay.app && !overlay.noIcon) box.appendChild(tileEl(overlay.app));
	box.appendChild(el('h3', '', overlay.title));
	if (overlay.text) box.appendChild(el('p', overlay.app && !overlay.noIcon ? '' : 'sub', overlay.text));
	var wrap = el('div', 'btns' + (overlay.side ? ' side' : ''));
	overlay.items.forEach(function (item, i) {
		var d = el('div', 'btn' + (item.danger ? ' danger' : '') + (i === overlay.focus ? ' focus' : ''));
		if (item.icon) {
			var ic = tileEl(item.icon);
			ic.className += ' ic';
			d.appendChild(ic);
		}
		d.appendChild(el('span', '', item.label));
		if (item.check) d.insertAdjacentHTML('beforeend', SVG.check.replace('<svg ', '<svg class="chk" '));
		d.onclick = function () { overlay.focus = i; item.run(); };
		wrap.appendChild(d);
	});
	box.appendChild(wrap);
}

function renderOverlay() {
	var box = $('overlay');
	if (view !== 'overlay') { box.hidden = true; box.dataset.key = ''; return; }
	var dialog = $('dialog');
	var key = (overlay.menu ? 'm' : 'd') + overlay.id;
	var fresh = box.dataset.key !== key;
	box.className = 'overlay' + (overlay.menu ? ' menu' : '');
	if (overlay.menu) renderMenu(dialog); else renderDialog(dialog);
	if (fresh && box.dataset.key && overlay.menu) {
		dialog.classList.remove('slide-in', 'slide-back');
		void dialog.offsetWidth;
		dialog.classList.add(overlay.title ? 'slide-in' : 'slide-back');
	}
	box.dataset.key = key;
	box.hidden = false;
}

function render() {
	renderHome();
	renderOverlay();
}

var overlaySeq = 0;
function showOverlay(o) {
	o.id = o.id || ++overlaySeq;
	overlay = o;
	view = 'overlay';
	render();
}

function focusApp(id) {
	var i = visibleApps().map(function (a) { return a.id; }).indexOf(id);
	if (i !== -1) { homeFocus = i; zone = 'row'; }
}

function launch(app) {
	prefs.uses[app.id] = (prefs.uses[app.id] || 0) + 1;
	prefs.last = app.id;
	savePrefs();
	leaveHome();
	call('launch', { id: app.id }).catch(function () {
		returnHome();
		showOverlay({ app: app, title: t('launchFailed', app.title), focus: 0, items: [{ label: t('close'), run: closeOverlay }] });
	});
}

function openSettings(target) {
	var req = { id: SETTINGS_APP };
	if (target === 'network') req = { id: NETWORK_APP, params: { target: 'network' } };
	else if (target) req.params = { target: target };
	call('launch', req).catch(function () {});
}

function closeOverlay() {
	overlay = null;
	view = 'home';
	render();
}

function openRunning() {
	call('running').then(function (r) {
		var ids = r.ids || [];
		if (!ids.length) {
			if (overlay && overlay.kind === 'running') closeOverlay();
			return;
		}
		var items = ids.map(function (id) {
			return { icon: byId[id], label: t('closeApp', byId[id] ? byId[id].title : id), run: function () { call('close', { id: id }).then(openRunning, openRunning); } };
		});
		if (ids.length > 1) {
			items.push({ label: t('closeAll'), danger: true, run: function () {
				Promise.all(ids.map(function (id) { return call('close', { id: id }).catch(function () {}); })).then(openRunning);
			} });
		}
		var same = overlay && overlay.kind === 'running';
		showOverlay({ id: same ? overlay.id : 0, kind: 'running', title: t('openApps'), noIcon: true, items: items, focus: same ? Math.min(overlay.focus, items.length - 1) : 0 });
	}, function () {});
}

function sleepLabel(v) { return v === 'off' ? t('off') : v + ' min'; }

function soundLabel(v) { return STRINGS[LANG]['out_' + v] || STRINGS.en['out_' + v] || v; }

function openQuick(focus) {
	Promise.all([call('quick'), call('getPictureMode', { id: SELF_ID }).catch(function () { return {}; })]).then(function (res) {
		var q = res[0];
		var mode = PICTURE_MODES.indexOf(res[1].mode) !== -1 ? t(res[1].mode) : '';
		var outputs = SOUND_OUTPUTS.slice();
		if (q.soundOutput && outputs.indexOf(q.soundOutput) === -1) outputs.push(q.soundOutput);
		showOverlay({ id: 'quick', kind: 'quick', menu: true, focus: focus || 0, items: [
			{ label: t('sleepTimer'), value: sleepLabel(q.sleepTimer), chevron: true, run: function () {
				openChoice(t('sleepTimer'), SLEEP_VALUES, q.sleepTimer, sleepLabel, function (v) { return call('setSleepTimer', { value: v }); }, 0);
			} },
			{ label: t('soundOutput'), value: soundLabel(q.soundOutput), chevron: true, run: function () {
				openChoice(t('soundOutput'), outputs, q.soundOutput, soundLabel, function (v) { return call('setSoundOutput', { output: v }); }, 1);
			} },
			{ label: t('pictureModeApps'), value: mode, chevron: true, run: function () {
				openChoice(t('pictureModeApps'), PICTURE_MODES, res[1].mode, t, function (v) { return call('setPictureMode', { id: SELF_ID, mode: v }); }, 2);
			} },
			{ sep: true, label: t('allSettings'), sub: t('lgMenu'), chevron: true, run: function () { closeOverlay(); openSettings(''); } }
		] });
	}, function () {});
}

function openChoice(title, values, current, label, apply, backTo) {
	var back = function () { openQuick(backTo); };
	showOverlay({ id: 'choice-' + backTo, kind: 'choice', menu: true, back: back, title: title,
		focus: Math.max(0, values.indexOf(current)),
		items: values.map(function (v) { return { label: label(v), check: v === current, run: function () { apply(v).then(back, back); } }; })
	});
}

function openActions(app) {
	var shown = isShown(app.id);
	var items = [{ label: t('open'), run: function () { closeOverlay(); launch(app); } }];
	if (shown) {
		items.push({ label: t('hideFromHome'), run: function () { setShown(app.id, false); closeOverlay(); } });
		items.push({ label: t('move'), run: function () { overlay = null; view = 'move'; zone = 'row'; render(); } });
	} else {
		items.push({ label: t('showOnHome'), run: function () {
			setShown(app.id, true);
			zone = 'row';
			homeFocus = visibleApps().length - 1;
			closeOverlay();
		} });
	}
	items.push({ label: t('pictureMode'), run: function () { openPictureModes(app); } });
	if (app.removable) items.push({ label: t('remove'), danger: true, run: function () { openRemove(app); } });
	showOverlay({ app: app, title: app.title, items: items, focus: 0 });
}

function openPictureModes(app) {
	call('getPictureMode', { id: app.id }).then(function (r) {
		showOverlay({
			app: app, noIcon: true, title: t('pictureMode'), text: app.input ? '' : t('pictureAllApps'),
			focus: Math.max(0, PICTURE_MODES.indexOf(r.mode)),
			items: PICTURE_MODES.map(function (mode) {
				return { label: t(mode), check: mode === r.mode, run: function () { call('setPictureMode', { id: app.id, mode: mode }).then(closeOverlay, closeOverlay); } };
			})
		});
	}, closeOverlay);
}

function openRemove(app) {
	showOverlay({
		app: app, title: t('removeTitle', app.title), text: t('removeText'), focus: 0, side: true,
		items: [
			{ label: t('cancel'), run: closeOverlay },
			{ label: t('confirmRemove'), danger: true, run: function () { removeApp(app); } }
		]
	});
}

function removeApp(app) {
	call('remove', { id: app.id }).then(function () {
		setShown(app.id, false);
		closeOverlay();
		refreshApps();
	}, function () {
		showOverlay({ app: app, title: t('removeFailed', app.title), focus: 0, items: [{ label: t('close'), run: closeOverlay }] });
	});
}

function moveFocused(dir) {
	var ids = visibleApps().map(function (a) { return a.id; });
	var i = homeFocus;
	var j = Math.max(0, Math.min(ids.length - 1, i + dir));
	if (j === i) return;
	var id = ids.splice(i, 1)[0];
	ids.splice(j, 0, id);
	prefs.order = ids.concat(prefs.order.filter(function (x) { return ids.indexOf(x) === -1; }));
	savePrefs();
	homeFocus = j;
	render();
}

function onOkShort() {
	if (view === 'move') { view = 'home'; render(); return; }
	if (view === 'overlay') { overlay.items[overlay.focus].run(); return; }
	if (zone === 'status') { var it = statusItems()[statusFocus]; if (it) it.run(); return; }
	var app = focusedApp();
	if (app) launch(app);
}

function openFocusedActions() {
	var app = focusedApp();
	if (app) openActions(app);
}

function onNav(code) {
	var isBack = code === K.BACK || code === K.ESC;
	if (view === 'overlay') {
		var n = overlay.items.length;
		var prev = overlay.side ? K.LEFT : K.UP;
		var next = overlay.side ? K.RIGHT : K.DOWN;
		if (code === prev) overlay.focus = Math.max(0, overlay.focus - 1);
		else if (code === next) overlay.focus = Math.min(n - 1, overlay.focus + 1);
		else if (isBack) { if (overlay.back) overlay.back(); else closeOverlay(); return true; }
		else return code === K.LEFT || code === K.RIGHT || code === K.UP || code === K.DOWN;
		render();
		return true;
	}
	if (view === 'move') {
		if (code === K.LEFT) moveFocused(-1);
		else if (code === K.RIGHT) moveFocused(1);
		else if (isBack) { view = 'home'; render(); }
		return true;
	}
	if (zone === 'status') {
		var count = statusItems().length;
		if (code === K.LEFT) statusFocus = Math.max(0, statusFocus - 1);
		else if (code === K.RIGHT) statusFocus = Math.min(count - 1, statusFocus + 1);
		else if (code === K.DOWN || isBack) zone = 'row';
		else return false;
	} else if (zone === 'row') {
		var shown = visibleApps().length;
		if (code === K.LEFT) homeFocus = Math.max(0, homeFocus - 1);
		else if (code === K.RIGHT) homeFocus = Math.min(shown - 1, homeFocus + 1);
		else if (code === K.UP) { if (expanded) expanded = false; else { zone = 'status'; statusFocus = 0; } }
		else if (code === K.DOWN) { if (hiddenApps().length) { expanded = true; zone = 'row2'; } }
		else if (isBack) { if (expanded) expanded = false; else { openRunning(); return true; } }
		else return false;
	} else if (zone === 'row2') {
		var hidden = hiddenApps().length;
		if (code === K.LEFT) hiddenFocus = Math.max(0, hiddenFocus - 1);
		else if (code === K.RIGHT) hiddenFocus = Math.min(hidden - 1, hiddenFocus + 1);
		else if (code === K.UP || isBack) { zone = 'row'; expanded = false; }
		else return false;
	}
	render();
	return true;
}

function setAmbient(on) {
	ambient = on;
	if (on) { expanded = false; zone = 'row'; render(); }
	var top = document.querySelector('#home .top');
	top.style.setProperty('--stw', on ? ($('status').offsetLeft - $('weather').offsetLeft) + 'px' : '0px');
	$('home').classList.toggle('ambient', on);
	driftClock();
}

function driftClock() {
	var center = document.querySelector('#home .center');
	var shift = function () { return ambient ? ((Math.random() * 2 - 1) * DRIFT_VW).toFixed(2) + 'vw' : '0vw'; };
	center.style.setProperty('--dx', shift());
	center.style.setProperty('--dy', shift());
}

function resetAmbientTimer() {
	clearTimeout(ambientTimer);
	ambientTimer = setTimeout(function () { if (view === 'home') setAmbient(true); }, AMBIENT_AFTER_MS);
}

function launchByNumber(n) {
	var app = visibleApps()[n - 1];
	if (!app) return;
	homeFocus = n - 1;
	zone = 'row';
	render();
	launch(app);
}

function focusedCard() {
	if (zone === 'row') return $('row').children[homeFocus];
	if (zone === 'row2') return $('row2').children[hiddenFocus];
	return null;
}

document.addEventListener('keyup', function (e) {
	document.body.classList.remove('fast');
	var pressed = document.querySelectorAll('.card.pressed');
	for (var i = 0; i < pressed.length; i++) pressed[i].classList.remove('pressed');
});

document.addEventListener('mousemove', function (e) { if (e.movementX || e.movementY) pointerMoved = true; });

document.addEventListener('visibilitychange', function () { if (!document.hidden) returnHome(); });

document.addEventListener('keydown', function (e) {
	resetAmbientTimer();
	pointerMoved = false;
	if (e.repeat && e.keyCode >= K.LEFT && e.keyCode <= K.DOWN) document.body.classList.add('fast');
	var isNumber = view === 'home' && e.keyCode >= K.ONE && e.keyCode <= K.NINE;
	if (ambient) {
		setAmbient(false);
		if (!isNumber) { e.preventDefault(); return; }
	}
	if (isNumber) {
		e.preventDefault();
		if (!e.repeat) launchByNumber(e.keyCode - K.ONE + 1);
		return;
	}
	if (e.keyCode === K.OK) {
		e.preventDefault();
		if (e.repeat) return;
		var card = view === 'home' ? focusedCard() : null;
		if (card) card.classList.add('pressed');
		onOkShort();
		return;
	}
	if (e.keyCode === K.RED) {
		e.preventDefault();
		if (!e.repeat && view === 'home') openFocusedActions();
		return;
	}
	if (onNav(e.keyCode)) e.preventDefault();
});

function tick() {
	var now = new Date();
	var h = now.getHours();
	$('home').classList.toggle('night', h >= 22 || h < 6);
	if (now.getMinutes() !== lastMinute) {
		lastMinute = now.getMinutes();
		if (ambient) driftClock();
	}
	$('hello').textContent = t(h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening');
	$('clock').textContent = now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
	var d = now.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
	$('date').textContent = d.charAt(0).toUpperCase() + d.slice(1);
}

function weatherIcon(code, isDay) {
	if (code <= 1) return isDay ? SVG.sun : SVG.moon;
	if (code >= 95) return SVG.storm;
	if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return SVG.rain;
	return SVG.cloud;
}

function loadWeather() {
	clearTimeout(weatherRetry);
	call('weatherPlace').then(function (r) {
		if (r.place) showWeather(r.place);
	}, function () { weatherRetry = setTimeout(loadWeather, SERVICE_RETRY_MS); });
}

function showWeather(place) {
	var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + place.lat + '&longitude=' + place.lon +
		'&current=temperature_2m,weather_code,is_day&timezone=auto';
	fetch(url).then(function (r) { return r.json(); }).then(function (d) {
		var c = d.current;
		$('weather').innerHTML = weatherIcon(c.weather_code, c.is_day) + '<span></span>';
		$('weather').lastChild.textContent = place.city + ' ' + Math.round(c.temperature_2m) + '°';
	}).catch(function () { weatherRetry = setTimeout(loadWeather, WEATHER_RETRY_MS); });
}

function loadNetwork() {
	call('network').then(function (n) {
		net = n;
		renderStatus();
	}).catch(function () {});
}

function loadBluetooth() {
	call('bluetooth').then(function (r) {
		var names = r.names || [];
		if (names.join('|') === btNames.join('|')) return;
		btNames = names;
		renderStatus();
	}).catch(function () {});
}

function loadPrefs() {
	if (prefsLoaded) return Promise.resolve();
	return call('getPrefs').then(function (r) {
		var saved = r.prefs && r.prefs.order && r.prefs.shown;
		if (saved) prefs = r.prefs;
		prefs.uses = prefs.uses || {};
		prefsLoaded = true;
		if (!saved) savePrefs();
	});
}

function sampleIconColor(app) {
	return new Promise(function (resolve) {
		if (!app.icon || iconColor[app.id]) { resolve(); return; }
		var img = new Image();
		img.onload = function () {
			try {
				var c = document.createElement('canvas');
				c.width = 1;
				c.height = 1;
				var ctx = c.getContext('2d');
				ctx.drawImage(img, 3, 3, 1, 1, 0, 0, 1, 1);
				var d = ctx.getImageData(0, 0, 1, 1).data;
				iconColor[app.id] = d[3] > 200 ? 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')' : (app.bgColor || '');
			} catch (e) {}
			resolve();
		};
		img.onerror = function () { resolve(); };
		img.src = app.icon;
	});
}

var refreshRetryTimer = 0;
function refreshApps() {
	clearTimeout(refreshRetryTimer);
	loadPrefs().then(function () { return call('apps'); }).then(function (r) {
		apps = r.apps || [];
		byId = {};
		apps.forEach(function (a) { byId[a.id] = a; });
		if (!focusRestored) { focusApp(prefs.last); focusRestored = true; }
		render();
		Promise.all(apps.map(sampleIconColor)).then(render);
	}, function () { refreshRetryTimer = setTimeout(refreshApps, 3000); });
}

document.addEventListener('webOSRelaunch', function () {
	returnHome();
	view = 'home';
	zone = 'row';
	expanded = false;
	overlay = null;
	call('lastApp').then(function (r) { if (r.id) { focusApp(r.id); render(); } }).catch(function () {});
	setAmbient(false);
	resetAmbientTimer();
	render();
	refreshApps();
	loadNetwork();
	loadBluetooth();
	loadInputs();
});

function loadInputs() {
	call('inputs').then(function (r) {
		var changed = JSON.stringify(r.signal || {}) !== JSON.stringify(inputSignal);
		inputSignal = r.signal || {};
		if (changed && view === 'home') renderHome();
	}).catch(function () {});
}

tick();
setInterval(tick, 10000);
loadWeather();
setInterval(loadWeather, 30 * 60 * 1000);
loadNetwork();
setInterval(loadNetwork, 30000);
loadBluetooth();
setInterval(loadBluetooth, BLUETOOTH_POLL_MS);
refreshApps();
loadInputs();
setInterval(loadInputs, INPUTS_POLL_MS);
resetAmbientTimer();
render();
