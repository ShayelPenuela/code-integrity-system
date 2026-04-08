import zipfile

z = zipfile.ZipFile('TestSet_Java_A4.zip')

# Get similar pair
inner_25 = zipfile.ZipFile(z.open('submissions/Student_25.zip'))
inner_26 = zipfile.ZipFile(z.open('submissions/Student_26.zip'))

code_25 = inner_25.read('Assignment25.java').decode('utf-8')
code_26 = inner_26.read('Assignment26.java').decode('utf-8')

print('SIMILAR PAIR COMPARISON:')
print('=' * 70)
print('\nStudent 25 (lines 1-30):')
print('-' * 70)
for i, line in enumerate(code_25.split('\n')[:30], 1):
    print(f'{i:3d}: {line}')

print('\n\nStudent 26 (lines 1-30):')
print('-' * 70)
for i, line in enumerate(code_26.split('\n')[:30], 1):
    print(f'{i:3d}: {line}')

print('\n' + '=' * 70)
print('PAIR DIFFERENCES:')
print('  - Student 26 uses compCount instead of comparisons')
print('  - Student 26 uses sortBubble() instead of bubbleSort()')  
print('  - Comments are IDENTICAL (tests comment stripping capability)')
print('\nFILE STATISTICS:')
print(f'  - Student 25: {len(code_25.split(chr(10)))} total lines, {len([l for l in code_25.split(chr(10)) if l.strip().startswith("//")])} comment lines')
print(f'  - Student 26: {len(code_26.split(chr(10)))} total lines, {len([l for l in code_26.split(chr(10)) if l.strip().startswith("//")])} comment lines')
