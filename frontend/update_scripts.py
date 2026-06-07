import os
import re

directory = r"c:\Users\rkran\Downloads\e-waste-pickup-platform\e-waste-pickup-platform\frontend"

html_files = [f for f in os.listdir(directory) if f.endswith('.html')]

# We want to replace any script tags for auth.js, ux-helpers.js, chakra-updates.js with just core.js
for filename in html_files:
    filepath = os.path.join(directory, filename)
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    if 'auth.js' in content or 'ux-helpers.js' in content or 'chakra-updates.js' in content:
        class Replacer:
            def __init__(self):
                self.first_replaced = False
            def __call__(self, match):
                if not self.first_replaced:
                    self.first_replaced = True
                    return '<script src="core.js?v=30"></script>\n    '
                return ''
                
        replacer = Replacer()
        content = re.sub(r'<script\s+src="auth\.js[^>]*>\s*</script>\s*', replacer, content)
        content = re.sub(r'<script\s+src="ux-helpers\.js[^>]*>\s*</script>\s*', replacer, content)
        content = re.sub(r'<script\s+src="chakra-updates\.js[^>]*>\s*</script>\s*', replacer, content)
        
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated {filename}")
