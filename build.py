import json,re
p=json.load(open('_parts.json'))
s=open('index.src.html').read()
def clean(h): return re.sub(r'\s+',' ',h).replace('> <','><').strip()
s=s.replace('{{WISH}}',clean(p['wish'])).replace('{{VOICE}}',clean(p['voice'])).replace('{{GLOBE}}',clean(p['globe'])).replace('{{LETTER}}',clean(p['letter']))
open('index.html','w').write(s)
