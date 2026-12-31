#!/bin/bash
cd /home/claude/work/audit61
for a in "Campaign 16041 normal" "Husky 16042 extreme" "Overlord 16043 extreme" "Campaign 16044 extreme" "Husky 16045 normal" "Overlord 16046 normal"; do set -- $a
 echo "$a: $(nice node t_supsea.js /home/claude/work/app/engine.js $1 $2 $3 2500 4 ideology | cut -c1-500)" >> out/supsea.log; done
