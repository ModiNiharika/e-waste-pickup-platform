import os
import glob

frontend_dir = r"c:\Users\rkran\Downloads\e-waste-pickup-platform\e-waste-pickup-platform\frontend"
html_files = glob.glob(os.path.join(frontend_dir, "*.html"))

for file_path in html_files:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    # Replace absolute hrefs with relative ones
    content = content.replace('href="/index.html"', 'href="index.html"')
    content = content.replace('href="/schedule.html"', 'href="schedule.html"')
    content = content.replace('href="/track.html"', 'href="track.html"')
    content = content.replace('href="/disposal.html"', 'href="disposal.html"')
    content = content.replace('href="/"', 'href="index.html"')
    
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)

print(f"Fixed hrefs in {len(html_files)} HTML files.")
