<#
.SYNOPSIS
    negasake 백엔드용 Oracle Cloud A1 인스턴스를 용량이 풀릴 때까지 반복 생성 시도한다.

.DESCRIPTION
    Always Free ARM(A1) 은 상시 용량 부족이라 한 번에 만들어지지 않는다.
    (lottostats 인스턴스는 348회 시도 끝에 생성되었다)

    Resource Manager 를 거치지 않고 compute instance launch 를 직접 호출한다.
    Apply job 은 한 번에 4~6분이 걸리는데 직접 호출은 2초면 실패가 확정되므로
    같은 시간에 시도 횟수를 80배 가까이 늘릴 수 있다.

    성공하면 RUNNING 을 기다린 뒤 공용 IP 를 파일에 기록한다.
    용량 부족이 아닌 오류(설정 문제 등)는 즉시 중단하고 원인을 남긴다.

.NOTES
    사전 준비: oci CLI 설치 + API 키 프로필(osaka-api) 구성
    작업 스케줄러로 등록하면 IDE 를 닫아도 계속 돈다.
#>
[CmdletBinding()]
param(
    [string]$Profile   = "osaka-api",
    [string]$Name      = "negasake",
    [int]$Ocpus        = 1,
    [int]$MemoryGB     = 6,
    [int]$IntervalSec  = 45,
    [string]$SshPubKey = "$env:USERPROFILE\.ssh\oci_negasake.pub",
    [string]$LogPath   = "$env:TEMP\negasake-launch.log",
    [string]$OkPath    = "$env:TEMP\negasake-SUCCESS.txt"
)

$ErrorActionPreference = 'Continue'
$env:SUPPRESS_LABEL_WARNING = "True"

$oci     = "C:\Program Files (x86)\Oracle\oci_cli\oci.exe"
$tenancy = "ocid1.tenancy.oc1..aaaaaaaasmppgqlkpmkc56rklchpqqcxsrzhuyxhedibwty4ugzeall4m2pq"
$ad      = "XOWK:AP-OSAKA-1-AD-1"

# lottostats 와 같은 VCN 의 미사용 퍼블릭 서브넷을 쓴다.
# 별도 VCN 을 만들 이유가 없고, 무료 한도에도 영향이 없다.
$subnet  = "ocid1.subnet.oc1.ap-osaka-1.aaaaaaaalncl6bi52xgndr4crtcwlqn7jx6rp55qetsdg2ht5rwavsuxoica"

# Ubuntu 24.04 aarch64 (lottostats 와 동일 이미지 — 검증된 조합)
$image   = "ocid1.image.oc1.ap-osaka-1.aaaaaaaaxw6fpt2zzpehahohsg4d6y4uayrt26vyejkk25vgx2il3ujqwkxa"

function Log($msg) {
    $line = "{0}  {1}" -f (Get-Date).ToString('MM-dd HH:mm:ss'), $msg
    Write-Output $line
    Add-Content -Path $LogPath -Value $line
}

if (-not (Test-Path $SshPubKey)) {
    Log "FATAL SSH 공개키가 없습니다: $SshPubKey"
    Log "      먼저 생성하세요: ssh-keygen -t ed25519 -C negasake -f `"$($SshPubKey -replace '\.pub$','')`""
    exit 1
}

# shape-config 는 JSON 인자라 PowerShell 인용 문제를 피해 파일로 넘긴다.
$shapeFile = Join-Path $env:TEMP "negasake-shape.json"
'{"ocpus":' + $Ocpus + ',"memoryInGBs":' + $MemoryGB + '}' |
    Out-File -Encoding ascii -NoNewline $shapeFile
$shapeArg = "file://" + ($shapeFile -replace '\\', '/')

Add-Content -Path $LogPath -Value ("=== negasake launch retry 시작 {0} (간격 {1}초, {2} OCPU / {3} GB) ===" -f (Get-Date), $IntervalSec, $Ocpus, $MemoryGB)

# 인증 사전 점검. 키가 잘못되었으면 밤새 헛돌지 않도록 여기서 멈춘다.
& $oci iam region-subscription list --profile $Profile > "$env:TEMP\negasake-auth.txt" 2>&1
if ((Get-Content "$env:TEMP\negasake-auth.txt" -Raw) -notmatch '"data"') {
    Log "FATAL 인증 실패. $env:TEMP\negasake-auth.txt 를 확인하세요."
    exit 1
}
Log "인증 확인 완료 (API 키, 만료 없음)"

$outFile = Join-Path $env:TEMP "negasake-launch-last.txt"
$attempt = 0
$backoff = 0

while ($true) {
    $attempt++

    & $oci compute instance launch --profile $Profile `
        -c $tenancy `
        --availability-domain $ad `
        --shape "VM.Standard.A1.Flex" `
        --shape-config $shapeArg `
        --image-id $image `
        --subnet-id $subnet `
        --assign-public-ip true `
        --display-name $Name `
        --ssh-authorized-keys-file $SshPubKey `
        --no-retry > $outFile 2>&1

    $res = Get-Content $outFile -Raw -ErrorAction SilentlyContinue
    if (-not $res) { $res = '' }

    # ---- 성공 ----
    if ($res -match '"lifecycle-state"') {
        $instId = $null
        try { $instId = ($res | ConvertFrom-Json).data.id } catch { }

        Log "=========================================="
        Log " 성공 — 인스턴스 생성됨 (시도 $attempt 회)"
        Log " instance id = $instId"
        Log "=========================================="

        $ip = ''
        if ($instId) {
            for ($i = 1; $i -le 40; $i++) {
                Start-Sleep -Seconds 15
                & $oci compute instance get --instance-id $instId --profile $Profile > "$env:TEMP\negasake-inst.txt" 2>&1
                $st = ''
                try { $st = ((Get-Content "$env:TEMP\negasake-inst.txt" -Raw) | ConvertFrom-Json).data.'lifecycle-state' } catch { }
                if ($st -eq 'RUNNING') {
                    & $oci compute instance list-vnics --instance-id $instId --profile $Profile > "$env:TEMP\negasake-vnic.txt" 2>&1
                    try { $ip = (((Get-Content "$env:TEMP\negasake-vnic.txt" -Raw) | ConvertFrom-Json).data | Select-Object -First 1).'public-ip' } catch { }
                    break
                }
            }
        }

        if ($ip) {
            Log " PUBLIC IP = $ip"
            Set-Content -Path $OkPath -Value "PUBLIC_IP=$ip`nINSTANCE_ID=$instId`nTIME=$(Get-Date)"
        } else {
            Log " 공용 IP 를 읽지 못했습니다. 콘솔에서 확인하세요."
            Set-Content -Path $OkPath -Value "SUCCESS (IP unknown)`nINSTANCE_ID=$instId`nTIME=$(Get-Date)"
        }
        break
    }

    # ---- 용량 부족: 계속 시도 ----
    if ($res -match 'apacity') {
        $backoff = 0
        if ($attempt % 20 -eq 1) { Log "시도 $attempt : 용량 부족 (${IntervalSec}초 간격으로 계속)" }
        Start-Sleep -Seconds $IntervalSec
        continue
    }

    # ---- 요청 제한: 지수 백오프 ----
    if ($res -match 'TooManyRequests|429|Throttl') {
        $backoff = [Math]::Min(600, [Math]::Max(120, $backoff * 2))
        Log "시도 $attempt : 요청 제한 — ${backoff}초 대기"
        Start-Sleep -Seconds $backoff
        continue
    }

    # ---- 그 외: 설정 문제일 수 있으므로 중단 ----
    $flat = ($res -replace '\s+', ' ').Trim()
    if ($flat.Length -gt 400) { $flat = $flat.Substring(0, 400) }
    Log "중단 — 용량 문제가 아닌 오류:"
    Log "   $flat"
    break
}
