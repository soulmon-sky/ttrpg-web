import json,re,os
raw=json.load(open('/tmp/claude-tool-results/afe2a746-4ba0-5d14-a69e-ae4ab769770b/toolu_011dMCM7YQbjq4ru2F6vahDk-29d1f166.txt'))['result']
i=raw.index('[{"k"'); mine=json.JSONDecoder().raw_decode(raw[i:])[0]
D='/home/claude/srd/db/src/2024/en/5e-SRD-'
L=lambda n: json.load(open(D+n+'.json'))
en=lambda n: (re.match(r'^[\x20-\x7e’]+?(?= \(|$)',n) or re.search(r'(?<=\()[A-Za-z ]+(?=\))',n)).group(0).strip() if re.search('[A-Za-z]{2}',n) else n
