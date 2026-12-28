# 세션의 터미널 탭을 앞으로 가져온다. server.js 가 숨김으로 부른다 (사무실에서 직원 팝업의 "터미널 탭으로 가기").
# 원리: 그 세션 claude 프로세스의 콘솔 제목 = Windows Terminal 탭 이름. 같은 이름의 탭을 찾아 선택한다.
param([int]$ClaudePid)
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public class OfficeTab {
  [DllImport("kernel32.dll")] static extern bool FreeConsole();
  [DllImport("kernel32.dll")] static extern bool AttachConsole(uint pid);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern int GetConsoleTitleW(StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  public static string TitleOf(uint pid) { FreeConsole(); if (!AttachConsole(pid)) return null; var s = new StringBuilder(512); GetConsoleTitleW(s, 512); FreeConsole(); return s.ToString(); }
  public static void Front(IntPtr h) { // 뒤에서 도는 프로세스는 창을 앞으로 못 가져오므로 Alt 를 한 번 눌렀다 뗀다
    if (IsIconic(h)) ShowWindow(h, 9);
    keybd_event(0x12, 0, 0, UIntPtr.Zero); keybd_event(0x12, 0, 2, UIntPtr.Zero); SetForegroundWindow(h);
  }
}
'@
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$title = [OfficeTab]::TitleOf($ClaudePid)
if (-not $title -or $title.Length -lt 2) { exit 1 }
$key = $title.Substring(1).Trim() # 맨 앞 상태 기호는 수시로 바뀌므로 빼고 비교
$tabType = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::TabItem)
foreach ($wt in Get-Process WindowsTerminal -ErrorAction SilentlyContinue) {
  $byPid = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ProcessIdProperty, $wt.Id)
  foreach ($w in [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $byPid)) {
    foreach ($t in $w.FindAll('Descendants', $tabType)) {
      if ($t.Current.Name.EndsWith($key)) {
        $t.GetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern).Select()
        [OfficeTab]::Front([IntPtr]$w.Current.NativeWindowHandle); exit 0
      }
    }
  }
}
exit 1
