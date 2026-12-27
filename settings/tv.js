const TV = (() => {
	const SERVICE = 'luna://com.tvhome.app.service/';
	const SETTINGS = 'com.webos.settingsservice/';
	const SLEEP = 'com.webos.service.tvReservationAgent/timer/sleep/';
	const POWER = 'com.webos.service.tvpower/';
	const NETWORK = 'com.webos.service.connectionmanager/';
	const WIFI = 'com.webos.service.wifi/';
	const BLUETOOTH = 'com.webos.service.btaudiosrc/';
	const ANSWER_MS = 8000;
	const CONNECT_MS = 65000;
	const system = window.webOSSystem || window.PalmSystem;
	const openBridges = new Set();

	function listen(method, params, onReply) {
		const bridge = new window.PalmServiceBridge();
		openBridges.add(bridge);
		bridge.onservicecallback = (reply) => onReply(JSON.parse(reply));
		bridge.call(SERVICE + method, JSON.stringify(params));
		return () => {
			openBridges.delete(bridge);
			bridge.cancel();
		};
	}

	function request(method, params, usefulField, patience) {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => { stop(); reject(new Error(method + ': no answer')); }, patience || ANSWER_MS);
			const stop = listen(method, params || {}, (reply) => {
				clearTimeout(timer);
				setTimeout(() => stop(), 0);
				if (reply.returnValue === false && !reply[usefulField]) reject(new Error(reply.errorText || method)); else resolve(reply);
			});
		});
	}

	const call = (uri, params, usefulField, patience) => request('menuCall', { uri: uri, params: params || {} }, usefulField, patience);

	function settings(category, keys, app) {
		const params = Object.assign({ category: category, keys: keys }, app ? { app_id: app } : {});
		return Promise.all([
			call(SETTINGS + 'getSystemSettings', params, 'settings'),
			call(SETTINGS + 'getSystemSettingDesc', params, 'results')
		]).then(([current, described]) => {
			const limits = {};
			(described.results || []).forEach((entry) => {
				const values = entry.values || {};
				const ui = entry.ui || {};
				const offered = (item) => item === null || typeof item !== 'object' || (item.visible !== false && item.active !== false);
				limits[entry.key] = {
					usable: ui.visible !== false && ui.active !== false,
					min: values.range && values.range.min,
					max: values.range && values.range.max,
					options: (values.arrayExt || values.array || []).filter(offered).map((item) => (item !== null && typeof item === 'object' ? item.value : item))
				};
			});
			return { values: current.settings || {}, limits: limits, dimension: current.dimension || {} };
		});
	}

	function saveSettings(category, values, app) {
		return call(SETTINGS + 'setSystemSettings', Object.assign({ category: category, settings: values }, app ? { app_id: app } : {}));
	}

	const bandName = (frequency) => (!frequency ? '' : frequency >= 5925 ? '6 GHz' : frequency > 4000 ? '5 GHz' : '2.4 GHz');

	function networkStatus() {
		return Promise.all([call(NETWORK + 'getStatus'), call(WIFI + 'getstatus').catch(() => ({}))]).then(([status, radio]) => {
			const wifi = status.wifi || {};
			const wired = status.wired || {};
			const link = wired.state === 'connected' ? wired : wifi.state === 'connected' ? wifi : null;
			return {
				link: link,
				wired: !!link && link === wired,
				name: link ? link.displayName || link.ssid || '' : '',
				band: link ? bandName(Number(link.connectedFrequency)) : '',
				online: !!link && link.onInternet === 'yes',
				radioOff: /disabled/i.test(radio.status || '') || /disabled/i.test(wifi.state || '')
			};
		});
	}

	function networks() {
		return call(WIFI + 'findnetworks').then((reply) => {
			const strongest = {};
			(reply.foundNetworks || []).forEach((entry) => {
				const info = entry.networkInfo || {};
				if (!info.ssid) return;
				const security = (info.availableSecurityTypes || []).filter((type) => type !== 'wps' && type !== 'none')[0] || '';
				const known = strongest[info.ssid];
				const found = { ssid: info.ssid, name: info.displayName || info.ssid, bars: info.signalBars || 0, profile: info.profileId, security: security };
				if (known && found.profile === undefined) found.profile = known.profile;
				if (!known || found.bars > known.bars) strongest[info.ssid] = found;
				else if (known.profile === undefined) known.profile = found.profile;
			});
			return Object.keys(strongest).map((ssid) => strongest[ssid]);
		});
	}

	function joinNetwork(network, password) {
		if (network.profile !== undefined && !password) return call(WIFI + 'connect', { profileId: network.profile }, '', CONNECT_MS);
		const params = { ssid: network.ssid };
		if (network.hidden) params.wasCreatedWithJoinOther = true;
		if (password) params.security = { securityType: network.security || 'psk', simpleSecurity: { passKey: password } };
		return call(WIFI + 'connect', params, '', CONNECT_MS);
	}

	return {
		settings: settings,
		saveSettings: saveSettings,
		foreground: () => call('com.webos.applicationManager/getForegroundAppInfo').then((reply) => reply.appId || ''),
		inputs: () => request('inputs').then((reply) => reply.inputs),
		launch: (id) => request('launch', { id: id }),
		video: () => call('com.webos.service.videooutput/getStatus').then((reply) => (reply.video || []).find((video) => video.sink === 'MAIN' && video.connected) || null),
		soundOutput: () => call('com.webos.service.apiadapter/audio/getSoundOutput').then((reply) => reply.soundOutput),
		setSoundOutput: (output) => call('com.webos.service.apiadapter/audio/changeSoundOutput', { output: output }),
		sleepMinutes: () => call(SLEEP + 'getRemainTime').then((reply) => Math.ceil((reply.sleepTimeMinute || 0) + (reply.sleepTimeSecond || 0) / 60)),
		setSleepMinutes: (minutes) => call(SLEEP + 'add', { sleepTimeMinute: minutes }),
		screenOff: () => call(POWER + 'power/turnOffScreen'),
		restart: () => call(POWER + 'power2/reboot', { reason: 'micomReset' }).catch(() => call(POWER + 'power/reboot', { reason: 'micomReset' })),
		version: () => call('com.webos.service.tv.systemproperty/getSystemInfo', { keys: ['firmwareVersion', 'sdkVersion'] }),
		networkStatus: networkStatus,
		networks: networks,
		joinNetwork: joinNetwork,
		forgetNetwork: (profile) => call(WIFI + 'deleteprofile', { profileId: profile }),
		setWifi: (on) => call(WIFI + 'setstate', { state: on ? 'enabled' : 'disabled' }),
		setAddress: (params) => call(NETWORK + 'setipv4', params),
		setDns: (servers, ssid) => call(NETWORK + 'setdns', Object.assign({ dns: servers }, ssid ? { ssid: ssid } : {})),
		pairedAudio: () => call(BLUETOOTH + 'getPairedDevices').then((reply) => (reply.devices || []).filter((device) => device.display !== false)),
		searchAudio: (onDevice) => listen('menuBluetoothSearch', { subscribe: true }, (reply) => {
			if (reply.device && reply.device.type === 'bt_audio' && reply.device.name) onDevice(reply.device);
		}),
		connectAudio: (address) => call(BLUETOOTH + 'connect', { address: address }, '', CONNECT_MS),
		disconnectAudio: (address) => call(BLUETOOTH + 'disconnect', { address: address }),
		launchParams: () => JSON.parse((system && system.launchParams) || '{}'),
		show: () => system.activate(),
		hide: () => system.hide()
	};
})();
