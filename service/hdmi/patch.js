const fs = require('fs');

const [source, target, script] = process.argv.slice(2);
const IMPORTS = 'import QtQuick 2.12\n';
const VISIBLE = '    onVisibleChanged: {\n';
const text = fs.readFileSync(source, 'utf8');
const once = (part) => text.split(part).length === 2;
if (!once(IMPORTS) || !once(VISIBLE) || /\n {4}(opacity|Component\.onCompleted) *:/.test(text)) {
	console.log('hdmi card: this firmware has another banner, keeping it');
	process.exit(1);
}

const showCard = `    property bool cardShown: false
    opacity: cardShown ? 0 : 1

    function showCard () {
        const banner = interfaces[C.NAME_INBANNER];
        cardShown = visible && !!banner && banner.bannerState === C.V_STATE_LAUNCHING && TvHome.show(rootWindow, banner, systemProperties.appId);
        if (cardShown) {
            Qt.callLater(banner.hide);
        }
    }

    Component.onCompleted: showCard()

`;
fs.writeFileSync(target, text
	.replace(IMPORTS, () => IMPORTS + `import "file://${script}" as TvHome\n`)
	.replace(VISIBLE, () => showCard + VISIBLE + '        showCard();\n'));
