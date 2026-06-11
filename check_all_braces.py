import sys
import re

def check(content, name):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    in_str = False
    str_char = ''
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
            
        if not in_str:
            if char == '/' and i + 1 < len(content):
                if content[i+1] == '/':
                    in_line_comment = True
                    continue
                elif content[i+1] == '*':
                    in_block_comment = True
                    continue
            
            if char in ("'", '"', '`'):
                in_str = True
                str_char = char
            elif char in "({[":
                stack.append((char, i))
            elif char in ")}]":
                if not stack:
                    print(f"Error in {name}: Unmatched closing {char} at {i}")
                    return
                top, _ = stack.pop()
                if top != pairs[char]:
                    print(f"Error in {name}: Mismatched {top} and {char} at {i}")
                    return
        else:
            if char == str_char and content[i-1] != '\\':
                in_str = False
                
    if stack:
        print(f"Error in {name}: Unclosed {stack[-1][0]} at {stack[-1][1]}")
    elif in_str:
        print(f"Error in {name}: Unclosed string {str_char}")
    elif in_block_comment:
        print(f"Error in {name}: Unclosed block comment")
    else:
        pass

with open('frontend/track.html', 'r') as f:
    html = f.read()
scripts = re.findall(r'<script\b[^>]*>(.*?)</script>', html, re.DOTALL)
for i, s in enumerate(scripts):
    check(s, f"track.html script {i}")

import glob
for file in glob.glob('frontend/*.js'):
    with open(file, 'r') as f:
        check(f.read(), file)
