// Eigener Faden: Der Browser bremst Uhren in Tabs im Hintergrund, hier nicht.
let uhr;
onmessage = (e) => { clearInterval(uhr); if (e.data > 0) uhr = setInterval(() => postMessage(0), e.data); };
