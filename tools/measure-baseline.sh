#!/usr/bin/env bash
# Docker 도입 판단을 위한 기준선 측정.
# 1 vCPU / 6GB 환경에서 컨테이너 2개를 돌릴 여유가 있는지 보려면
# 현재 시스템이 무엇을 얼마나 쓰고 있는지부터 알아야 한다.

echo "=== CPU / MEM ==="
nproc
free -m | head -2

echo ""
echo "=== 현재 메모리 상위 프로세스 ==="
ps -eo user,pcpu,pmem,rss,comm --sort=-rss | head -8 | awk '{printf "%-10s %5s%% %5s%% %8s KB  %s\n", $1,$2,$3,$4,$5}'

echo ""
echo "=== 사용 가능 메모리 ==="
free -m | awk '/Mem:/{printf "  total=%s MB  used=%s MB  available=%s MB\n", $2, $3, $7}'

echo ""
echo "=== swap ==="
free -m | awk '/Swap:/{printf "  total=%s MB  used=%s MB\n", $2, $3}'
if [ ! -f /swapfile ] && [ "$(free -m | awk '/Swap:/{print $2}')" = "0" ]; then
  echo "  swap 없음 — 메모리 압박 시 OOM 킬러가 프로세스를 죽인다"
fi

echo ""
echo "=== 디스크 ==="
df -h / | awk 'NR==2{printf "  %s total, %s used (%s), %s available\n", $2,$3,$5,$4}'

echo ""
echo "=== 커널 / 아키텍처 ==="
uname -srm

echo ""
echo "=== cgroup v2 (컨테이너 자원 제한 지원) ==="
if [ -f /sys/fs/cgroup/cgroup.controllers ]; then
  echo "  v2 사용 가능: $(cat /sys/fs/cgroup/cgroup.controllers)"
else
  echo "  v2 아님"
fi
