from bs4 import BeautifulSoup

with open('test2.html', 'r') as f:
    soup = BeautifulSoup(f.read(), 'html.parser')

print("TEXT IN BODY:")
print(soup.body.get_text())
