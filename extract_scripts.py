import os
import subprocess
from bs4 import BeautifulSoup

for file in os.listdir('frontend'):
    if file.endswith('.html'):
        with open(os.path.join('frontend', file), 'r') as f:
            soup = BeautifulSoup(f.read(), 'html.parser')
            for i, script in enumerate(soup.find_all('script')):
                if script.string:
                    with open(f'temp_script_{file}_{i}.js', 'w') as out:
                        out.write(script.string)
                    result = subprocess.run(['./node-v20.11.0-linux-x64/bin/node', '--check', f'temp_script_{file}_{i}.js'], capture_output=True, text=True)
                    if result.returncode != 0:
                        print(f"Error in {file} script {i}:")
                        print(result.stderr)
