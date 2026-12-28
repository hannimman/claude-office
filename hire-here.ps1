# 다른 Claude 세션이 명령 한 줄로 새 직원(Claude 세션)을 채용한다. 부른 세션이 돌고 있는 곳에 뜬다 (12-02, 999-claude2 요청, 사용자 승인).
#   pwsh -File <사무실 폴더>\hire-here.ps1 -Dir "D:\폴더" [-Prompt "첫 지시"] [-Continue] [-Where auto|app|wt]
# -Where auto(기본): 부른 프로세스의 조상에 "Claude Office.exe" 가 있으면 앱 안 터미널, WindowsTerminal.exe 나 WT_SESSION 이 있으면 그 Windows Terminal 창의 새 탭.
#                    둘 다 아니면 앱 화면이 열려 있으면 앱, 없으면 Windows Terminal.
# 앱 안에서 불렀는데 앱 화면이 없으면 Windows Terminal 로 대신 열지 않고 실패한다 (사용자가 안 보는 곳에 세션이 뜨지 않게).
# 종료 코드: 0 성공 / 1 인자·폴더 잘못 / 2 서버 꺼짐·토큰 파일 없음 / 3 앱 화면 없음 / 4 채용 실패(앱 오류, 20초 시간 초과, 앞 채용 처리 중) / 5 토큰 불일치
param(
  [Parameter(Mandatory)][string]$Dir,
  [string]$Prompt = '',
  [switch]$Continue,
  [ValidateSet('auto', 'app', 'wt')][string]$Where = 'auto'
)
$ErrorActionPreference = 'Stop'
function Stop-Hire([int]$code, [string]$msg) { [Console]::Error.WriteLine("hire-here: $msg"); exit $code }

if (-not (Test-Path -LiteralPath $Dir -PathType Container)) { Stop-Hire 1 "폴더가 없습니다: $Dir" }
$Dir = (Resolve-Path -LiteralPath $Dir).ProviderPath
$tokFile = Join-Path $PSScriptRoot 'data\office-token.txt'
if (-not (Test-Path -LiteralPath $tokFile)) { Stop-Hire 2 "토큰 파일이 없습니다. 사무실 서버가 켜진 적이 없거나 이 기능 전 버전입니다: $tokFile" }
$token = (Get-Content -Raw -LiteralPath $tokFile).Trim()

$procs = @{}; Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name | ForEach-Object { $procs[[int]$_.ProcessId] = $_ }
# 누가 채용했나 (12-02, fire-here.ps1 이 "내가 띄운 세션만" 닫게): 조상 claude.exe 의 ~/.claude/sessions/<pid>.json 세션 ID 앞 8자리
$by = ''; $cur = $procs[$PID]; $seen = @{}
while ($cur -and -not $seen[[int]$cur.ProcessId]) {
  $seen[[int]$cur.ProcessId] = $true
  if ($cur.Name -eq 'claude.exe') { try { $by = ((Get-Content -Raw -LiteralPath (Join-Path $HOME ".claude\sessions\$($cur.ProcessId).json") | ConvertFrom-Json).sessionId + '').Substring(0, 8) } catch {}; break }
  $cur = $procs[[int]$cur.ParentProcessId]
}

# 어디서 불렀나: 조상 프로세스 이름으로 판별
if ($Where -eq 'auto') {
  $cur = $procs[$PID]; $seen = @{}
  while ($cur -and -not $seen[[int]$cur.ProcessId]) {
    $seen[[int]$cur.ProcessId] = $true
    if ($cur.Name -eq 'Claude Office.exe') { $Where = 'app'; break }
    if ($cur.Name -eq 'WindowsTerminal.exe') { $Where = 'wt'; break }
    $cur = $procs[[int]$cur.ParentProcessId]
  }
  if ($Where -eq 'auto' -and $env:WT_SESSION) { $Where = 'wt' }
}

Add-Type -AssemblyName System.Net.Http
$http = [System.Net.Http.HttpClient]::new(); $http.Timeout = [TimeSpan]::FromSeconds(30)
function Send-Office([string]$url, [string]$body, [hashtable]$headers, [string]$type) {
  $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, "http://127.0.0.1:4777$url")
  $req.Headers.Add('X-Office-Token', $token)
  foreach ($k in $headers.Keys) { $req.Headers.Add($k, $headers[$k]) }
  $req.Content = [System.Net.Http.StringContent]::new($body, [Text.Encoding]::UTF8, $type)
  try { $r = $http.SendAsync($req).GetAwaiter().GetResult() } catch { Stop-Hire 2 "사무실 서버(127.0.0.1:4777)에 붙지 못했습니다: $($_.Exception.InnerException.Message)" }
  [pscustomobject]@{ Code = [int]$r.StatusCode; Text = $r.Content.ReadAsStringAsync().GetAwaiter().GetResult() }
}
function Get-Err($r) { try { ($r.Text | ConvertFrom-Json).error } catch { "HTTP $($r.Code)" } }

$tryApp = $Where -ne 'wt'
if ($tryApp) {
  $r = Send-Office '/hire-term' (@{ dir = $Dir; prompt = $Prompt; cont = [bool]$Continue; by = $by } | ConvertTo-Json -Compress) @{} 'application/json'
  if ($r.Code -eq 200) { $o = $r.Text | ConvertFrom-Json; Write-Output "채용: 앱 안 터미널 $($o.name) (터미널 $($o.id))"; exit 0 }
  if ($r.Code -eq 403) { Stop-Hire 5 '토큰이 맞지 않습니다 (서버가 방금 다시 켜졌으면 한 번 더 실행)' }
  if ($r.Code -eq 400) { Stop-Hire 1 (Get-Err $r) }
  if ($r.Code -ne 503 -or $Where -eq 'app') { Stop-Hire ($(if ($r.Code -eq 503) { 3 } else { 4 })) (Get-Err $r) }
  # 판별 못 했고(auto) 앱 화면도 없음 → Windows Terminal 로
}

# Windows Terminal 새 탭: 기존 채용 경로(/hire → hire.ps1, wt -w 0 nt). 탭 번호는 돌려받지 못한다
$r = Send-Office '/hire' $Prompt @{ 'X-Office-Dir' = [uri]::EscapeDataString($Dir); 'X-Office-Continue' = $(if ($Continue) { '1' } else { '0' }); 'X-Office-By' = $by } 'text/plain'
if ($r.Code -eq 204) { Write-Output "채용: Windows Terminal 새 탭 ($Dir)"; exit 0 }
if ($r.Code -eq 403) { Stop-Hire 5 '토큰이 맞지 않습니다 (서버가 방금 다시 켜졌으면 한 번 더 실행)' }
if ($r.Code -eq 409) { Stop-Hire 4 '앞 채용이 아직 처리 중입니다. 몇 초 뒤 다시 실행하세요' }
Stop-Hire 4 "Windows Terminal 채용 실패: HTTP $($r.Code)"
