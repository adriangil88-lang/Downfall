#!/bin/sh
cd /home/claude/work/audit62
node e9test.js 62444 80 > out/e9test.log 2>&1
N=3000 SEED=62113 node a11test.js > out/a11test.log 2>&1
for s in 17021 17022 17023; do node ovltest.js $s 6233$s normal 2500 >> out/ovltest.log 2>&1; done
for s in 17024 17025; do node ovltest.js $s 6233$s extreme 2500 >> out/ovltest.log 2>&1; done
N=600 node a12test.js > out/a12test.log 2>&1
