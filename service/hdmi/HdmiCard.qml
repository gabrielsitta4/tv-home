import QtQuick 2.12

Rectangle {
    id: card

    property var banner
    property string appId
    property string title: input
    readonly property string input: appId.replace(/^.*hdmi(\d)$/, "HDMI $1")
    readonly property var details: [title === input ? "" : input].concat(describe(banner.videoInfo)).filter(Boolean)
    readonly property real unit: parent.width / 1920

    function show () {
        title = customTitle() || input;
        opacity = 1;
        hideTimer.restart();
    }

    function customTitle () {
        const request = new XMLHttpRequest();
        request.open("GET", "file:///media/developer/tvhome-inputs.json", false);
        request.send();
        try {
            return JSON.parse(request.responseText)[appId].title;
        } catch (e) {
            return "";
        }
    }

    function describe (video) {
        if (!video || !video.height) {
            return [];
        }
        const names = {2160: "4K", 4320: "8K"};
        const size = names[video.height] || video.height + (video.scanType === "VIDEO_INTERLACED" ? "i" : "p");
        const rate = Math.round(video.frameRate || 0);
        return [rate ? size + " " + rate + " Hz" : size, rangeName(video.hdrType || video.HDRType || "")];
    }

    function rangeName (type) {
        if (/dolby/i.test(type)) {
            return "Dolby Vision";
        }
        return /^(HLG|HDR10)/.test(type) ? type : "";
    }

    onDetailsChanged: if (hideTimer.running) hideTimer.restart()

    x: 108 * unit
    y: 65 * unit
    z: 1000
    width: content.width + 67 * unit
    height: 138 * unit
    radius: 43 * unit
    color: "#1c1e23"
    opacity: 0
    visible: opacity > 0

    Behavior on opacity {
        NumberAnimation { duration: 180 }
    }

    Timer {
        id: hideTimer
        interval: 2000
        onTriggered: card.opacity = 0
    }

    FontLoader {
        id: regular
        source: "Inter-Regular.ttf"
    }

    FontLoader {
        id: semiBold
        source: "Inter-SemiBold.ttf"
    }

    Row {
        id: content

        x: 21 * unit
        anchors.verticalCenter: parent.verticalCenter
        spacing: 25 * unit

        Rectangle {
            width: 96 * unit
            height: width
            radius: 29 * unit
            color: "#3d787880"

            Image {
                anchors.centerIn: parent
                width: 50 * unit
                height: width
                source: "hdmi.png"
                smooth: true
            }
        }

        Column {
            anchors.verticalCenter: parent.verticalCenter
            spacing: 6 * unit

            Text {
                text: card.title
                color: "white"
                font.family: semiBold.name
                font.pixelSize: 34 * unit
            }

            Text {
                visible: text !== ""
                text: card.details.join(" · ")
                color: "#99ebebf5"
                font.family: regular.name
                font.pixelSize: 25 * unit
            }
        }
    }
}
