with open('frontend/track.html', 'r') as f:
    text = f.read()

import re
matches = re.finditer(r'</script>', text, re.IGNORECASE)
for m in matches:
    print(f"Found </script> at {m.start()}, Context: {repr(text[m.start()-20:m.end()+20])}")

