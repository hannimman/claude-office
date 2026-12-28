# 승인·질문을 기다리며 멈춰 있는 Claude 세션을 조회한다 (12-02, 999-claude2 요청). 조회만 한다. 대신 승인하는 길은 없다.
#   pwsh -File <사무실 폴더>\waiting.ps1 [-Json]
# 출력(기다리는 세션마다 한 줄, 오래 기다린 순): 폴더<TAB>무엇<TAB>기다린 시간<TAB>세션ID 앞 8자리
#   무엇 = 도구 이름 + Claude 가 붙인 짧은 설명(21자) 또는 파일명. 명령 전문·파일 내용은 사무실이 원래 기록하지 않아서 없다
#   -Json: [{ sid, proj, tool, desc, file, t(ms), waitedSec, by }] 그대로
# 답 없이 멈춘 세션도 나온다(12-02): SendMessage 로 일을 받은 세션이 답장 없이 턴을 끝내면 "답 없이 멈춤: 마지막 말 앞 80자"(-Json 이면 kind='silent', from=보낸 세션).
#   서버가 켜진 뒤의 일만 안다. 받은 세션이 다시 일하거나 답장하면 빠진다
# 없으면 아무것도 출력하지 않는다(-Json 이면 []). 종료 코드: 0 조회 성공(있든 없든) / 2 사무실 서버(127.0.0.1:4777) 꺼짐
param([switch]$Json)
try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 'http://127.0.0.1:4777/waiting' }
catch { [Console]::Error.WriteLine("waiting: 사무실 서버(127.0.0.1:4777)에 붙지 못했습니다: $($_.Exception.Message)"); exit 2 }
$text = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
if ($Json) { Write-Output $text; exit 0 }
foreach ($w in @($text | ConvertFrom-Json)) {
  $what = if ($w.tool -eq 'AskUserQuestion') { '질문' } elseif ($w.tool) { $w.tool + $(if ($w.desc) { ": $($w.desc)" } elseif ($w.file) { " $($w.file)" } else { '' }) } else { '승인' }
  $ago = if ($w.waitedSec -lt 60) { "$($w.waitedSec)초" } else { "$([math]::Floor($w.waitedSec / 60))분" }
  Write-Output "$($w.proj)`t$what`t$ago`t$($w.sid)"
}
exit 0
