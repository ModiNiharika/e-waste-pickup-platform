const GLib = imports.gi.GLib;
const files = ['frontend/app.js', 'frontend/auth.js', 'frontend/core.js', 'frontend/disposal.html', 'frontend/index.html', 'frontend/journey.html', 'frontend/login.html', 'frontend/schedule.html', 'frontend/admin.html'];

files.forEach(f => {
    try {
        const [, bytes] = GLib.file_get_contents(f);
        // workaround string conversion warning
        const content = imports.byteArray.toString(bytes);
        if (f.endsWith('.js')) {
            new Function(content);
            print(f + ' OK');
        } else {
            const scripts = content.match(/<script\b[^>]*>([\s\S]*?)<\/script>/g);
            if (scripts) {
                scripts.forEach((s, i) => {
                    let code = s.replace(/<\/?script[^>]*>/g, '');
                    try {
                        new Function(code);
                        print(f + ' Script ' + i + ' OK');
                    } catch (e) {
                        print(f + ' Script ' + i + ' ERROR: ' + e);
                    }
                });
            }
        }
    } catch (e) {
        print(f + ' ERROR: ' + e);
    }
});
