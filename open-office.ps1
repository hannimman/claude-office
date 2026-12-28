# 사무실을 크롬 앱 창으로 열고 최대화한다. hook.js 가 숨김으로 부른다.
# 크롬이 이미 켜져 있으면 --start-maximized 가 무시되므로, 창이 뜨면 찾아서 직접 최대화한다.
param([string]$Url = 'http://127.0.0.1:4777')
Add-Type @'
using System; using System.Text; using System.Diagnostics; using System.Runtime.InteropServices;
public class OfficeWin {
  delegate bool EnumProc(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr p);
  [DllImport("user32.dll")] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  // 크롬 프로세스의 보이는 창 중 제목에 part 가 들어간 것
  public static IntPtr Find(string part) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, p) => {
      var s = new StringBuilder(256); GetWindowText(h, s, 256);
      if (!IsWindowVisible(h) || !s.ToString().Contains(part)) return true;
      uint pid; GetWindowThreadProcessId(h, out pid);
      try { if (Process.GetProcessById((int)pid).ProcessName != "chrome") return true; } catch { return true; }
      found = h; return false;
    }, IntPtr.Zero);
    return found;
  }
}
'@
Set-Location $PSScriptRoot # 열어 둔 저장소 폴더의 같은 이름 exe 가 실행되지 않게
# 데스크톱 앱(desktop 폴더, MyGo)을 설치했으면 그걸로 연다. 이미 떠 있으면 앱이 자기 창을 앞으로 가져오고, 서버가 꺼져 있으면 켠다
$app = Join-Path $env:LOCALAPPDATA 'Programs\Claude Office\Claude Office.exe'
if (Test-Path -LiteralPath $app) { Start-Process -FilePath $app; exit 0 }
# 크롬은 이름이 아니라 전체 경로로 연다 (레지스트리 App Paths, 없으면 기본 설치 위치)
$chrome = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe' -ErrorAction SilentlyContinue | Select-Object -First 1).'(default)'
if (-not $chrome -or -not (Test-Path $chrome)) { $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1 }
if (-not $chrome) { exit 0 }
# 바탕화면 아이콘으로 부를 때: 창이 이미 있으면 앞으로만 가져오고, 서버가 꺼져 있으면 예약 작업으로 먼저 켠다
$open = [OfficeWin]::Find('Claude Office')
if ($open -ne [IntPtr]::Zero) { [OfficeWin]::ShowWindow($open, 3) | Out-Null; [OfficeWin]::SetForegroundWindow($open) | Out-Null; exit 0 }
$port = { try { $c = [Net.Sockets.TcpClient]::new(); $c.Connect('127.0.0.1', 4777); $c.Close(); $true } catch { $false } }
if (-not (& $port)) { schtasks.exe /run /tn 'Claude Office 서버' | Out-Null; for ($i = 0; $i -lt 15 -and -not (& $port); $i++) { Start-Sleep -Milliseconds 200 } }
Start-Process $chrome "--app=$Url --start-maximized"
$h = [IntPtr]::Zero
for ($i = 0; $i -lt 40 -and $h -eq [IntPtr]::Zero; $i++) { Start-Sleep -Milliseconds 200; $h = [OfficeWin]::Find('Claude Office') } # 최대 8초
if ($h -ne [IntPtr]::Zero) {
  for ($k = 0; $k -lt 5; $k++) { # 크롬이 뜬 직후 예전 크기로 되돌리는 경우가 있어 몇 번 더 확인
    if (-not [OfficeWin]::IsZoomed($h)) { [OfficeWin]::ShowWindow($h, 3) | Out-Null }
    Start-Sleep -Milliseconds 300
  }
  [OfficeWin]::SetForegroundWindow($h) | Out-Null
}
