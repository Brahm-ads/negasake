#!/usr/bin/env bash
# 서버 기본 상태 점검. ssh 로 파이프해 실행한다.
#   Get-Content tools\server-check.sh -Raw | ssh -i <key> ubuntu@<ip> "bash -s"
echo "=== SSH OK ==="
hostname
echo "ARCH : $(uname -m)"
echo "OS   : $(lsb_release -ds)"
echo "CPU  : $(nproc) core"
free -m | awk '/Mem:/{print "RAM  : "$2" MB"}'
df -h / | awk 'NR==2{print "DISK : "$2" total, "$5" used"}'
echo "TZ   : $(timedatectl show -p Timezone --value)"
if sudo -n true 2>/dev/null; then echo "SUDO : passwordless OK"; else echo "SUDO : NEEDS PASSWORD"; fi
echo "DOCKER: $(command -v docker || echo none)"
echo "JAVA  : $(command -v java || echo none)"
echo "PSQL  : $(command -v psql || echo none)"
