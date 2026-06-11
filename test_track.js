const html = imports.gi.GLib.file_get_contents('frontend/track.html')[1].toString();
const scripts = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/g);
if (scripts) {
    scripts.forEach((s, i) => {
        let code = s.replace(/<\/?script[^>]*>/g, '');
        try {
            // we use Function constructor to parse the syntax
            new Function(code);
            print(`Script ${i} syntax OK.`);
        } catch (e) {
            print(`Script ${i} syntax ERROR: ${e}`);
        }
    });
}
