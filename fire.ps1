# 퇴근시키기: 사무실에서 고른 세션의 Claude 를 끝낸다. server.js 가 data/fire.txt 에 세션 ID 를 적고 이 파일을 돌린다.
# 터미널이 관리자 권한이면 일반 권한으로는 못 끝내므로, 관리자 권한 예약 작업 "Claude Office 퇴근"이 돌린다.
# 먼저 Ctrl+C 를 두 번 보내 스스로 끝나게 하고(그 탭의 셸은 남는다), 2초 안에 안 끝나면 강제로 끝낸다.
$data = Join-Path $PSScriptRoot 'data'
$req = Join-Path $data 'fire.txt'
if (-not (Test-Path -LiteralPath $req)) { exit 0 }
$lines = @(Get-Content -LiteralPath $req) + '', '', '' # 첫 줄 = 세션 ID, 둘째 줄 = 서버가 찾아 둔 프로세스 번호, 셋째 줄 = 스스로 끝나길 기다릴 초(없으면 2초. fire-here 는 세션 종료 훅이 끝나게 20초)
$waitMs = if ($lines[2].Trim() -match '^\d{1,2}$') { [int]$lines[2].Trim() * 1000 } else { 2000 }
Remove-Item -LiteralPath $req
$sid = $lines[0] -replace '[^0-9a-fA-F-]', ''
if (-not $sid) { exit 0 }
$raw = $lines[1].Trim()
if ($raw -notmatch '^[1-9]\d*$') { # 예전 서버가 적은 요청: pid 파일에서 (훅이 막 적은 "?번호" 면 아직 모름)
  $pidFile = Join-Path $data "pid-$sid.txt"
  if (-not (Test-Path -LiteralPath $pidFile)) { exit 0 }
  $raw = (Get-Content -Raw -LiteralPath $pidFile).Trim()
  if ($raw -notmatch '^[1-9]\d*$') { exit 0 }
}
$id = [int]$raw
$p = Get-Process -Id $id -ErrorAction SilentlyContinue
# 번호가 다른 프로그램에 다시 쓰였을 수 있으므로 이름을 확인한다.
# Claude Code 가 실행 중에 업데이트되면 돌고 있던 프로그램 이름이 claude.exe.old.<숫자> 로 바뀐다
if ($p -and $p.ProcessName -match '^claude(\.exe\.old\.\d+)?$') {
  Add-Type -Namespace OfficeFire -Name K -MemberDefinition '
    [DllImport("kernel32.dll")] public static extern bool FreeConsole();
    [DllImport("kernel32.dll")] public static extern bool AttachConsole(uint pid);
    [DllImport("kernel32.dll")] public static extern bool SetConsoleCtrlHandler(IntPtr h, bool add);
    [DllImport("kernel32.dll")] public static extern bool GenerateConsoleCtrlEvent(uint ev, uint group);'
  [OfficeFire.K]::FreeConsole() | Out-Null
  if ([OfficeFire.K]::AttachConsole([uint32]$id)) {
    [OfficeFire.K]::SetConsoleCtrlHandler([IntPtr]::Zero, $true) | Out-Null # 나는 Ctrl+C 를 무시
    foreach ($i in 1..2) { [OfficeFire.K]::GenerateConsoleCtrlEvent(0, 0) | Out-Null; Start-Sleep -Milliseconds 400 }
    [OfficeFire.K]::FreeConsole() | Out-Null
  }
  if (-not $p.WaitForExit($waitMs)) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue; $p.WaitForExit(2000) | Out-Null }
}
# 강제로 끝내면 세션 종료 신호가 안 오므로, 사무실이 바로 퇴근 처리하도록 기록에 한 줄 남긴다
if (-not (Get-Process -Id $id -ErrorAction SilentlyContinue)) {
  Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
  $line = '{"t":' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() + ',"ev":"SessionEnd","sid":"' + $sid + '"}'
  # AppendAllText 는 남이 쓰지 못하게 열어서, 그 순간 훅·서버가 쓰면 한쪽 줄이 사라진다. 남도 쓸 수 있게(ReadWrite) 연다
  $f = [IO.FileStream]::new((Join-Path $data ('events-' + (Get-Date -Format 'yyyy-MM-dd') + '.jsonl')), 'Append', 'Write', 'ReadWrite')
  try { $b = [Text.Encoding]::UTF8.GetBytes($line + "`n"); $f.Write($b, 0, $b.Length) } finally { $f.Dispose() }
}
