import os

docs = ['README.md', 'PRD.md', 'problem_statement.md']
base_path = r'c:\Users\rkran\Downloads\e-waste-pickup-platform\e-waste-pickup-platform'

replacements = {
    'Eco-Collect': 'Chakra',
    'ECO-COLLECT': 'CHAKRA',
    'Eco Collect': 'Chakra',
    'eco-collect': 'chakra'
}

for doc in docs:
    path = os.path.join(base_path, doc)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        for old, new in replacements.items():
            content = content.replace(old, new)
            
        with open(path, 'w', encoding='utf-8') as f:
            f.write(content)
            
print("Documentation rebranded successfully.")
