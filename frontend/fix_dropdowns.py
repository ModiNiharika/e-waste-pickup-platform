import os
import glob
import re

frontend_dir = r"c:\Users\rkran\Downloads\e-waste-pickup-platform\e-waste-pickup-platform\frontend"
html_files = glob.glob(os.path.join(frontend_dir, "*.html"))

for file_path in html_files:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    if "profile-dropdown" in content or "track-profile-dropdown" in content or "schedule-profile-dropdown" in content:
        # We need to replace all `<a href="..." onclick="openModal('profile-modal')...>👤 My Profile</a>`
        # and `<a href="..." onclick="showTrackNotification...`
        # with `<a href="index.html#profile"...>`
        
        # This is a bit complex with regex, let's just use string replacement for known variants
        
        # 1. Update "Manage Addresses" to index.html#addresses
        content = re.sub(r'<a href="[^"]*".*?>📍 Manage Addresses</a>', r'<a href="index.html#addresses" style="display: block; padding: var(--space-3) var(--space-4); color: var(--color-text-primary); text-decoration: none; border-bottom: 1px solid var(--color-border-light); transition: all var(--transition-fast);" onmouseover="this.style.backgroundColor=getComputedStyle(document.documentElement).getPropertyValue(\'--color-bg-secondary\')" onmouseout="this.style.backgroundColor=\'transparent\'">📍 Manage Addresses</a>', content)

        # 2. Update "Settings" to index.html#settings
        content = re.sub(r'<a href="[^"]*".*?>⚙️ Settings</a>', r'<a href="index.html#settings" style="display: block; padding: var(--space-3) var(--space-4); color: var(--color-text-primary); text-decoration: none; border-bottom: 1px solid var(--color-border-light); transition: all var(--transition-fast);" onmouseover="this.style.backgroundColor=getComputedStyle(document.documentElement).getPropertyValue(\'--color-bg-secondary\')" onmouseout="this.style.backgroundColor=\'transparent\'">⚙️ Settings</a>', content)

        # 3. Update "My Profile" to index.html#profile
        content = re.sub(r'<a href="[^"]*".*?>👤 My Profile</a>', r'<a href="index.html#profile" style="display: block; padding: var(--space-3) var(--space-4); color: var(--color-text-primary); text-decoration: none; border-bottom: 1px solid var(--color-border-light); transition: all var(--transition-fast);" onmouseover="this.style.backgroundColor=getComputedStyle(document.documentElement).getPropertyValue(\'--color-bg-secondary\')" onmouseout="this.style.backgroundColor=\'transparent\'">👤 My Profile</a>', content)

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Updated dropdown links in HTML files.")
