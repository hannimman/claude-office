# hire-here.ps1 의 짝: 부른 Claude 세션이 hire-here 로 띄운 세션을 퇴근시킨다 (12-02, 999-claude2 요청).
#   pwsh -File <사무실 폴더>\fire-here.ps1 -Name my-api[,my-web ...] [-Force]
# -Name: 세션 이름(ListAgents·~/.claude/sessions 의 name) 또는 세션 ID 앞 8자리. 쉼표로 여러 개.
# 닫는 방법은 직원 팝업 "퇴근시키기"와 같다: Ctrl+C 두 번으로 스스로 끝나게 해서 세션 종료 훅(harvest 등)이 돌고, 정상 퇴근으로 적혀 앱을 다시 켜도 안 열린다.
#   20초 안에 안 끝나면 강제로 끝낸다. 앱 안 터미널 탭은 앱 화면이 3초 뒤 닫는다. Windows Terminal 탭은 셸이 남는다(직접 닫기).
# 거부: 부른 세션 자신, 남(사람이나 다른 세션)이 띄운 세션, 일하는 중·승인 대기 중인 세션(-Force 면 일하는 중·대기 중이어도 닫음).
# 출력: 세션마다 한 줄 ("퇴근: 이름 (sid)" 또는 "fire-here: 이름: 사유" 는 오류 출력).
# 종료 코드(여러 개면 가장 큰 값): 0 모두 퇴근 / 1 인자 잘못·세션 없음·부른 세션 모름 / 2 서버 꺼짐·토큰 파일 없음 / 4 30초 안에 안 꺼짐 / 5 토큰 불일치 / 6 거부(내가 띄운 게 아님·자기 자신) / 7 일하는 중·승인 대기
param([Parameter(Mandatory)][string[]]$Name, [switch]$Force)
$ErrorActionPreference = 'Stop'
$tokFile = Join-Path $PSScriptRoot 'data\office-token.txt'
if (-not (Test-Path -LiteralPath $tokFile)) { [Console]::Error.WriteLine("fire-here: 토큰 파일이 없습니다: $tokFile"); exit 2 }
$token = (Get-Content -Raw -LiteralPath $tokFile).Trim()

# 부른 세션: 조상 claude.exe 의 ~/.claude/sessions/<pid>.json (hire-here 와 같은 방법)
$procs = @{}; Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name | ForEach-Object { $procs[[int]$_.ProcessId] = $_ }
$by = ''; $cur = $procs[$PID]; $seen = @{}
while ($cur -and -not $seen[[int]$cur.ProcessId]) {
  $seen[[int]$cur.ProcessId] = $true
  if ($cur.Name -eq 'claude.exe') { try { $by = ((Get-Content -Raw -LiteralPath (Join-Path $HOME ".claude\sessions\$($cur.ProcessId).json") | ConvertFrom-Json).sessionId + '').Substring(0, 8) } catch {}; break }
  $cur = $procs[[int]$cur.ParentProcessId]
}
if (-not $by) { [Console]::Error.WriteLine('fire-here: 부른 Claude 세션을 찾지 못했습니다 (Claude 세션 안에서 실행해야 합니다)'); exit 1 }

Add-Type -AssemblyName System.Net.Http
$http = [System.Net.Http.HttpClient]::new(); $http.Timeout = [TimeSpan]::FromSeconds(10)
$worst = 0
foreach ($n in @($Name | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })) {
  $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, 'http://127.0.0.1:4777/fire-here')
  $req.Headers.Add('X-Office-Token', $token)
  $req.Content = [System.Net.Http.StringContent]::new((@{ by = $by; target = $n; force = [bool]$Force } | ConvertTo-Json -Compress), [Text.Encoding]::UTF8, 'application/json')
  try { $r = $http.SendAsync($req).GetAwaiter().GetResult() } catch { [Console]::Error.WriteLine("fire-here: 사무실 서버(127.0.0.1:4777)에 붙지 못했습니다"); exit 2 }
  $code = [int]$r.StatusCode; $o = $null; try { $o = $r.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json } catch {}
  if ($code -ne 200) {
    $ec = switch ($code) { 403 { 5 } 422 { 6 } 423 { 7 } default { 1 } }
    [Console]::Error.WriteLine("fire-here: ${n}: $(if ($o.error) { $o.error } elseif ($code -eq 403) { '토큰이 맞지 않습니다 (서버가 방금 다시 켜졌으면 한 번 더 실행)' } else { "HTTP $code" })")
    $worst = [math]::Max($worst, $ec); continue
  }
  # 꺼질 때까지 기다린다 (fire.ps1 은 최대 20초 기다린 뒤 강제로 끝낸다). 다음 세션은 앞 요청이 끝난 뒤에 보낸다(요청 파일이 한 칸이라)
  $p = Get-Process -Id ([int]$o.pid) -ErrorAction SilentlyContinue
  if ($p -and -not $p.WaitForExit(30000)) { [Console]::Error.WriteLine("fire-here: ${n}: 30초 안에 안 꺼졌습니다"); $worst = [math]::Max($worst, 4); continue }
  Write-Output "퇴근: $($o.name) ($($o.sid))"
}
exit $worst
