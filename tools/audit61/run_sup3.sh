#!/bin/bash
cd /home/claude/work/audit61
for a in "Campaign 16021 normal" "Husky 16022 extreme" "Overlord 16023 normal" "Campaign 16024 extreme" "Husky 16025 normal" "Overlord 16026 extreme"; do set -- $a
 echo "$a: $(node t_sup.js /home/claude/work/app/engine.js $1 $2 $3 3000 4 | cut -c1-600)" >> out/sup_final.log; done
