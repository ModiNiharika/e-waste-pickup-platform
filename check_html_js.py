import sys
import re

def check_braces(content, name):
    braces = 0
    in_string = False
    string_char = ''
    in_line_comment = False
    in_block_comment = False
    
    for i, char in enumerate(content):
        if in_line_comment:
            if char == '\n':
                in_line_comment = False
            continue
        if in_block_comment:
            if char == '*' and i + 1 < len(content) and content[i+1] == '/':
                in_block_comment = False
            continue
            
        if not in_string:
            if char == '/' and i + 1 < len(content):
                if content[i+1] == '/':
                    in_line_comment = True
                    continue
                elif content[i+1] == '*':
                    in_block_comment = True
                    continue
            
            if char in ("'", '"', '`'):
                in_string = True
                string_char = char
            elif char == '{':
                braces += 1
            elif char == '}':
                braces -= 1
        else:
            if char == string_char and content[i-1] != '\\':
                in_string = False
                
    if braces != 0:
        print(f"Error in {name}: Unbalanced braces ({braces})")
    else:
        print(f"{name}: OK")

for file in sys.argv[1:]:
    with open(file, 'r') as f:
        html = f.read()
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script>', html, re.DOTALL)
    for idx, script in enumerate(scripts):
        if script.strip():
            check_braces(script, f"{file} - script {idx}")
