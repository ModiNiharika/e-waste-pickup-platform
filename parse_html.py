with open('frontend/track.html', 'r') as f:
    text = f.read().lower()

idx = 0
while True:
    idx = text.find('</script>', idx)
    if idx == -1: break
    print(f"Found </script> at {idx}")
    print(f"Context: {text[idx-30:idx+30]}")
    idx += 1
