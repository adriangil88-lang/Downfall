# Aplica el parche v068 (SETUP-ORDERS OKW Campaign) a una COPIA de engine.js: python3 apply_v068.py engine.js engine_v068.js
import sys
s=open(sys.argv[1]).read();old="(t[f]=i,e.cup[u]=o,e.flipped)";assert s.count(old)==1
open(sys.argv[2],'w').write(s.replace(old,"(t[f]=null,t[i]=i,e.cup[u]=o,e.flipped)"))
