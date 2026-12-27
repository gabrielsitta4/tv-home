.pragma library

let component = null;
let card = null;

function show(host, banner, appId) {
    if (!/hdmi\d$/.test(appId)) {
        return false;
    }
    if (!component) {
        component = Qt.createComponent("HdmiCard.qml");
    }
    if (component.status !== 1) {
        console.warn("hdmi card: " + component.errorString());
        return false;
    }
    if (!card) {
        card = component.createObject(host, {banner: banner, appId: appId});
    }
    card.show();
    return true;
}
