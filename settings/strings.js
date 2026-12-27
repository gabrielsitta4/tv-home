const TEXTS = {
	en: {
		picture: 'Picture', sound: 'Sound', network: 'Network', games: 'Games', tv: 'TV', allSettings: 'All settings',
		backlight: 'Brightness', pictureMode: 'Picture mode', contrast: 'Contrast', brightness: 'Black level', color: 'Color', sharpness: 'Sharpness',
		colorTemperature: 'Color temperature', hdrDynamicToneMapping: 'HDR tone mapping', arcPerApp: 'Aspect ratio', energySaving: 'Energy saving', eyeComfortMode: 'Reduce blue light',
		soundMode: 'Sound mode', soundOutput: 'Sound output', bluetooth: 'Bluetooth', audioBalance: 'Balance', autoVolume: 'Automatic volume', supportATMOS: 'Dolby Atmos',
		avSync: 'Audio sync', avSyncSpeaker: 'Audio delay', eArcSupport: 'eARC', soundOutputDigital: 'Digital output',
		sleepTimer: 'Sleep timer', screenOff: 'Screen off',
		wifi: 'Wi-Fi', otherNetwork: 'Other network', networkName: 'Network name', password: 'Password', connect: 'Connect', forget: 'Forget this network',
		address: 'IP address', dns: 'DNS', wolwowlOnOff: 'Turn on over Wi-Fi', cable: 'Cable',
		connected: 'Connected', connecting: 'Connecting', failed: 'Could not connect', saved: 'Saved', offline: 'No connection', noInternet: 'No internet', none: 'None', searching: 'Searching',
		passwordNote: 'At least 8 characters.', bluetoothNote: 'Put the speaker or headphones in pairing mode.', forgetNote: 'The TV will ask for the password again.',
		gameOptimizationPort: 'Optimize for games', gameOptimization: 'Variable refresh rate', inputOptimization: 'Input delay', gameGenre: 'Game genre',
		blackStabilizer: 'Dark areas', whiteStabilizer: 'Bright areas', freesync: 'FreeSync', uhdDeepColor: 'HDMI Deep Color', gamesNote: 'Open the input of the console or PC to see its game settings.',
		simplinkEnable: 'Control over HDMI (CEC)', simplinkAutoPowerOn: 'Turn on with the device', quickStartMode: 'Quick start', autoOff15Min: 'Turn off after 15 min without signal',
		standByLight: 'Standby light', pointerSpeed: 'Pointer speed', restart: 'Restart the TV', restartNow: 'Restart', cancel: 'Cancel',
		lgSettings: 'LG settings', lgSettingsNote: 'Updates, accounts and channels',
		warm: 'Warm', cool: 'Cool', min: 'min'
	},
	pt: {
		picture: 'Imagem', sound: 'Som', network: 'Rede', games: 'Jogos', tv: 'TV', allSettings: 'Todos os ajustes',
		backlight: 'Brilho', pictureMode: 'Modo de imagem', contrast: 'Contraste', brightness: 'Nível de preto', color: 'Cor', sharpness: 'Nitidez',
		colorTemperature: 'Temperatura de cor', hdrDynamicToneMapping: 'Mapa de tons HDR', arcPerApp: 'Formato da tela', energySaving: 'Economia de energia', eyeComfortMode: 'Reduzir luz azul',
		soundMode: 'Modo de som', soundOutput: 'Saída de som', bluetooth: 'Bluetooth', audioBalance: 'Balanço', autoVolume: 'Volume automático', supportATMOS: 'Dolby Atmos',
		avSync: 'Sincronia de áudio', avSyncSpeaker: 'Atraso do áudio', eArcSupport: 'eARC', soundOutputDigital: 'Saída digital',
		sleepTimer: 'Timer', screenOff: 'Desligar a tela',
		wifi: 'Wi-Fi', otherNetwork: 'Outra rede', networkName: 'Nome da rede', password: 'Senha', connect: 'Conectar', forget: 'Esquecer esta rede',
		address: 'Endereço IP', dns: 'DNS', wolwowlOnOff: 'Ligar a TV pelo Wi-Fi', cable: 'Cabo',
		connected: 'Conectada', connecting: 'Conectando', failed: 'Não conectou', saved: 'Salva', offline: 'Sem conexão', noInternet: 'Sem internet', none: 'Nenhum', searching: 'Procurando',
		passwordNote: 'Pelo menos 8 caracteres.', bluetoothNote: 'Coloque a caixa ou o fone em modo de pareamento.', forgetNote: 'A TV vai pedir a senha de novo.',
		gameOptimizationPort: 'Otimizar para jogos', gameOptimization: 'Taxa de atualização variável', inputOptimization: 'Atraso de entrada', gameGenre: 'Gênero do jogo',
		blackStabilizer: 'Áreas escuras', whiteStabilizer: 'Áreas claras', freesync: 'FreeSync', uhdDeepColor: 'HDMI Deep Color', gamesNote: 'Abra a entrada do videogame ou do PC para ver os ajustes de jogos.',
		simplinkEnable: 'Controle por HDMI (CEC)', simplinkAutoPowerOn: 'Ligar junto com o aparelho', quickStartMode: 'Início rápido', autoOff15Min: 'Desligar após 15 min sem sinal',
		standByLight: 'Luz de espera', pointerSpeed: 'Velocidade do ponteiro', restart: 'Reiniciar a TV', restartNow: 'Reiniciar', cancel: 'Cancelar',
		lgSettings: 'Ajustes da LG', lgSettingsNote: 'Atualizações, contas e canais',
		warm: 'Quente', cool: 'Fria', min: 'min'
	}
};

const VALUES = {
	en: {
		off: 'Off', on: 'On', auto: 'Automatic', min: 'Minimum', med: 'Medium', max: 'Maximum', slow: 'Slow', normal: 'Normal', fast: 'Fast', standard: 'Standard',
		vivid: 'Vivid', eco: 'Eco', cinema: 'Cinema', cinemaBright: 'Cinema Home', filmMaker: 'Filmmaker', game: 'Game', sports: 'Sports', photo: 'Photo', personalized: 'Personalized', expert1: 'Expert, bright room', expert2: 'Expert, dark room',
		aiSoundPlus: 'AI Sound Pro+', aiSound: 'AI Sound', movie: 'Cinema', news: 'Clear Voice', music: 'Music',
		tv_speaker: 'TV speakers', external_arc: 'HDMI ARC', tv_external_speaker: 'TV and external', external_optical: 'Optical', bt_soundbar: 'Bluetooth', headphone: 'Headphones',
		pcm: 'PCM', passThrough: 'Pass through', '16x9': '16:9', original: 'Original', '4x3': '4:3', vertZoom: 'Vertical zoom', allDirZoom: 'Zoom', '4k': '4K', HGIG: 'HGiG',
		FPS: 'Shooter', RPG: 'Role-playing', RTS: 'Strategy', USER: 'Custom', fixed: 'Fixed'
	},
	pt: {
		off: 'Desligado', on: 'Ligado', auto: 'Automático', min: 'Mínimo', med: 'Médio', max: 'Máximo', slow: 'Lenta', normal: 'Normal', fast: 'Rápida', standard: 'Padrão',
		vivid: 'Vívido', eco: 'Eco', cinema: 'Cinema', cinemaBright: 'Cinema em casa', filmMaker: 'Filmmaker', game: 'Jogos', sports: 'Esportes', photo: 'Foto', personalized: 'Personalizado', expert1: 'Especialista, sala clara', expert2: 'Especialista, sala escura',
		aiSoundPlus: 'Som com IA Pro+', aiSound: 'Som com IA', movie: 'Cinema', news: 'Voz nítida', music: 'Música',
		tv_speaker: 'Alto-falantes da TV', external_arc: 'HDMI ARC', tv_external_speaker: 'TV e saída externa', external_optical: 'Óptica', bt_soundbar: 'Bluetooth', headphone: 'Fones de ouvido',
		pcm: 'PCM', passThrough: 'Passagem', '16x9': '16:9', original: 'Original', '4x3': '4:3', vertZoom: 'Zoom vertical', allDirZoom: 'Zoom', '4k': '4K', HGIG: 'HGiG',
		FPS: 'Tiro', RPG: 'RPG', RTS: 'Estratégia', USER: 'Personalizado', fixed: 'Fixo'
	}
};

const VALUES_BY_SETTING = {
	en: { pictureMode: { normal: 'Standard' }, inputOptimization: { auto: 'Standard', on: 'Boost' }, energySaving: { min: 'Low', max: 'High' } },
	pt: { pictureMode: { normal: 'Padrão' }, inputOptimization: { auto: 'Padrão', on: 'Reduzido' }, energySaving: { off: 'Desligada', auto: 'Automática', min: 'Baixa', med: 'Média', max: 'Alta' } }
};

const LANG = (navigator.language || 'en').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en';
const LOCALE = LANG === 'pt' ? 'pt-BR' : 'en-US';

const text = (id) => TEXTS[LANG][id];

function plainName(id) {
	const words = String(id).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
	return words.charAt(0).toUpperCase() + words.slice(1);
}

function valueText(setting, value) {
	let id = String(value);
	if (setting === 'sleepTimer' && id !== 'off') return id + ' ' + text('min');
	if (setting === 'colorTemperature') return id === '0' ? '0' : text(value < 0 ? 'warm' : 'cool') + ' ' + Math.abs(value);
	if (setting === 'pictureMode') id = id.replace(/^(dolbyHdr|technicolorHdr|hdr)([A-Z])/, (all, family, first) => first.toLowerCase());
	if (typeof value === 'number') return id;
	if (setting === 'pictureMode' && id === 'standard') id = 'normal';
	return (VALUES_BY_SETTING[LANG][setting] || {})[id] || VALUES[LANG][id] || VALUES[LANG][id.charAt(0).toLowerCase() + id.slice(1)] || (/^-?\d/.test(id) ? id : plainName(id));
}
