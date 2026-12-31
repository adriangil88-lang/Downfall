#!/bin/sh
cd /home/claude/work/audit62
while [ "$(wc -l < out/b1.log)" -lt 24 ]; do sleep 20; done
cat jobs2.txt | xargs -P1 -L1 node run_games.js >> out/b2.log 2>&1
