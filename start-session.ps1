# 채용으로 열린 새 탭에서 돈다. 지시 파일(첫 줄 C/N = 이어서 열기 여부, 둘째 줄 = 폴더, 셋째 줄부터 첫 지시)을 읽자마자 지우고 Claude 를 시작한다.
param([string]$PromptFile = '')
$p = ''; $cont = $false
if ($PromptFile -and (Test-Path -LiteralPath $PromptFile)) {
  $t = (Get-Content -Raw -Encoding UTF8 -LiteralPath $PromptFile) -split "`r?`n", 3; Remove-Item -LiteralPath $PromptFile
  $cont = $t[0].Trim() -eq 'C'
  if ($t.Count -gt 2) { $p = $t[2].Trim() }
}
# 이어서 열기: 이 폴더에서 쓴 세션 기록이 있을 때만 -c (가장 최근 세션). 없으면 새 세션
$a = @()
if ($cont) {
  $proj = Join-Path $HOME ('.claude\projects\' + ($PWD.Path -replace '[^a-zA-Z0-9]', '-'))
  if (Test-Path (Join-Path $proj '*.jsonl')) { $a += '-c' }
}
if ($p) { $a += $p }
claude @a
