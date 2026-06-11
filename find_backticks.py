import sys
import re

content = open('frontend/track.html').read()
scripts = re.findall(r'<script\b[^>]*>(.*?)</script>', content, re.DOTALL)

for idx, script_content in enumerate(scripts):
    in_string = False
    string_char = ''
    start_line = 0
    line = 1
    i = 0
    while i < len(script_content):
        c = script_content[i]
        if c == '\n':
            line += 1
        if not in_string and c == '/' and i+1 < len(script_content):
            if script_content[i+1] == '/':
                while i < len(script_content) and script_content[i] != '\n':
                    i += 1
                line += 1
                i += 1
                continue
            elif script_content[i+1] == '*':
                while i+1 < len(script_content) and not (script_content[i] == '*' and script_content[i+1] == '/'):
                    if script_content[i] == '\n': line += 1
                    i += 1
                i += 2
                continue
        
        if c in '"\'`':
            if not in_string:
                in_string = True
                string_char = c
                start_line = line
            elif string_char == c and script_content[i-1] != '\\':
                in_string = False
        i += 1

    if in_string:
        print(f"Unclosed {string_char} found in script {idx} starting at line {start_line}!")
    else:
        print(f"Script {idx} strings OK.")
