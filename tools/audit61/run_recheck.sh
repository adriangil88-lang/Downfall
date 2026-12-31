#!/bin/bash
cd /home/claude/work/audit61
nice node batch61.js /home/claude/work/app/engine.js out/b3 Campaign:16001:normal:0 Campaign:16004:extreme:0 Campaign:16005:normal:0 Campaign:16007:mixed:0 Campaign:16008:extreme:0 Husky:16002:normal:0 Husky:16004:normal:0 Campaign:16015:normal:0 > out/b3.log 2>&1
