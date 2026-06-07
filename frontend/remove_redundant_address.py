import os
import glob
import re

frontend_dir = r"c:\Users\rkran\Downloads\e-waste-pickup-platform\e-waste-pickup-platform\frontend"
html_files = glob.glob(os.path.join(frontend_dir, "*.html"))

for file_path in html_files:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    # Remove any line that contains "Manage Addresses" in the profile dropdown
    new_lines = []
    for line in content.split('\n'):
        if '📍 Manage Addresses' in line and '<a href=' in line:
            continue
        new_lines.append(line)
    
    new_content = '\n'.join(new_lines)
    
    if content != new_content:
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(new_content)

print("Removed redundant Manage Addresses buttons.")
