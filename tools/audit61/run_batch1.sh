#!/bin/bash
cd /home/claude/work/audit61
E=/home/claude/work/app/engine.js
nohup node batch61.js $E out/b1 Campaign:16001:normal Husky:16001:extreme Overlord:16001:normal Campaign:16004:extreme Husky:16004:normal Overlord:16004:extreme Campaign:16007:mixed > out/b1_A.log 2>&1 &
nohup node batch61.js $E out/b1 Campaign:16002:extreme Husky:16002:normal Overlord:16002:extreme Campaign:16005:normal Husky:16005:extreme Overlord:16005:normal Campaign:16008:extreme > out/b1_B.log 2>&1 &
