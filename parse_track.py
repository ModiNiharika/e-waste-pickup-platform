import re
with open("frontend/track.js") as f:
    code = f.read()
lines = code.split("\n")
print(len(lines))
