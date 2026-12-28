# 채용: 폴더 선택 창(새 폴더 만들기 가능)을 띄우고, 고른 폴더에서 새 Claude 세션을 연다. server.js 가 부른다.
# 열려 있는 Windows Terminal 창이 있으면 그 창의 새 탭으로 붙는다(-w 0). 없을 때만 새 창.
# 고른 폴더 경로와 첫 지시는 기록하지 않는다(첫 지시는 서버가 data\hire-prompt.txt 에 잠깐 두고, 새 탭이 읽자마자 지운다).
# 터미널을 관리자 권한으로 쓰면 일반 권한에서는 그 창에 탭을 못 붙인다. 그래서 관리자 권한 예약 작업 "Claude Office 채용"이 이 파일을 돌린다.
# 지시 파일: 첫 줄 = 이어서 열기(C/N), 둘째 줄 = 폴더(데스크톱 앱이 미리 고른 경우), 셋째 줄부터 첫 지시
$PromptFile = Join-Path $PSScriptRoot 'data\hire-prompt.txt'
$dir = ''
if (Test-Path -LiteralPath $PromptFile) { $dir = ((Get-Content -Encoding UTF8 -LiteralPath $PromptFile -TotalCount 2) + '', '')[1].Trim() } else { $PromptFile = '' }
if (-not $dir -or -not (Test-Path -LiteralPath $dir -PathType Container)) {
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Namespace OfficeHire -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);'
# 선택 창이 다른 창 뒤나 다른 모니터에 뜨지 않게: 마우스가 있는 모니터 가운데에 맨 위 창을 만들고 그 창을 주인으로 삼는다
$scr = [Windows.Forms.Screen]::FromPoint([Windows.Forms.Cursor]::Position).WorkingArea
$owner = New-Object Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false; Opacity = 0; StartPosition = 'Manual'; Width = 300; Height = 200 }
$owner.Location = New-Object Drawing.Point(($scr.X + ($scr.Width - 300) / 2), ($scr.Y + ($scr.Height - 200) / 2))
$owner.Show()
[OfficeHire.U]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [OfficeHire.U]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero) # 뒤에서 도는 프로세스도 창을 앞으로 가져올 수 있게 Alt 를 눌렀다 뗀다
[OfficeHire.U]::SetForegroundWindow($owner.Handle) | Out-Null; $owner.Activate()
$dlg = New-Object Windows.Forms.FolderBrowserDialog
$dlg.Description = '새 직원이 일할 프로젝트 폴더를 고르세요 (새 폴더를 만들어서 골라도 됩니다)'
$dlg.ShowNewFolderButton = $true
if ($dlg.PSObject.Properties['UseDescriptionForTitle']) { $dlg.UseDescriptionForTitle = $true }
$ok = $dlg.ShowDialog($owner) -eq 'OK'
$owner.Dispose()
if (-not $ok) { if ($PromptFile) { Remove-Item -LiteralPath $PromptFile -ErrorAction SilentlyContinue }; exit 0 }
$dir = $dlg.SelectedPath
}
if ($dir.EndsWith('\')) { $dir += '\' } # 따옴표 앞의 역슬래시가 따옴표를 먹지 않게
$wt = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\wt.exe'
if (-not (Test-Path $wt)) { if ($PromptFile) { Remove-Item -LiteralPath $PromptFile -ErrorAction SilentlyContinue }; exit 1 } # 첫 지시를 남겨 두지 않는다
$dir = $dir -replace ';', '\;' # wt 는 따옴표 안의 ; 도 명령 구분자로 읽는다. 폴더 이름의 ; 로 다른 명령이 끼어들지 않게
$shell = (Get-Command pwsh.exe -ErrorAction SilentlyContinue).Source
if (-not $shell) { $shell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe' }
$cmd = '-w 0 nt -d "{0}" "{1}" -NoExit -ExecutionPolicy Bypass -File "{2}"' -f $dir, $shell, (Join-Path $PSScriptRoot 'start-session.ps1')
if ($PromptFile) { $cmd += ' -PromptFile "{0}"' -f $PromptFile }
Start-Process $wt $cmd
