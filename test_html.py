from html.parser import HTMLParser

class MyHTMLParser(HTMLParser):
    def handle_data(self, data):
        if data.strip():
            print("Encountered some data:", repr(data.strip()))

with open('test2.html', 'r') as f:
    parser = MyHTMLParser()
    parser.feed(f.read())
