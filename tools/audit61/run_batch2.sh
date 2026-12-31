#!/bin/bash
cd /home/claude/work/audit61
E=/home/claude/work/app/engine.js
nohup node batch61.js $E out/b2 Campaign:16009:normal Husky:16010:extreme Overlord:16011:normal Campaign:16012:mixed > out/b2_A.log 2>&1 &
nohup node batch61.js $E out/b2 Husky:16013:normal Overlord:16014:extreme Campaign:16015:normal Husky:16016:mixed > out/b2_B.log 2>&1 &
