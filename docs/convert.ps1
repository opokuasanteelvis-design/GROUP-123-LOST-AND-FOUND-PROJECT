$dir = 'C:\Users\user\.gemini\antigravity\scratch\lost-and-found\docs'
$w = New-Object -ComObject Word.Application
$w.Visible = $false
try {
  $d = $w.Documents.Open("$dir\Project-Proposal.html")
  $d.ActiveWindow.View.Type = 3   # print layout

  # Replace [[TOC]] with a real table of contents
  $rng = $d.Content
  $f = $rng.Find
  if ($f.Execute('[[TOC]]')) {
    $rng.Text = ''
    [void]$d.TablesOfContents.Add($rng, $true, 1, 1)
  }

  # Plain tables: no shading, black borders
  foreach ($t in $d.Tables) {
    $t.Shading.BackgroundPatternColor = -16777216  # wdColorAutomatic
    $t.Range.Shading.BackgroundPatternColor = -16777216
    $t.Range.Font.Color = -16777216
    $t.Borders.Enable = $true
    $t.Borders.InsideLineStyle = 1
    $t.Borders.OutsideLineStyle = 1
    $t.Borders.InsideColor = 0
    $t.Borders.OutsideColor = 0
    $t.Rows.Item(1).Range.Font.Bold = $true
  }
  # Remove any highlight
  $d.Content.HighlightColorIndex = 0

  # Footer with page numbers
  $sec = $d.Sections.Item(1)
  $footer = $sec.Footers.Item(1)
  $footer.Range.Text = 'QuadFind Campus Lost & Found - Project Proposal  |  Confidential  |  Page '
  $footer.Range.ParagraphFormat.Alignment = 1
  $footer.Range.Font.Size = 9
  $r = $footer.Range
  $r.Collapse(0)
  [void]$d.Fields.Add($r, 33)

  # Keep TOC compact so Document Control + TOC fit cleanly on Page 2
  try {
    $tocStyle = $d.Styles.Item('TOC 1')
    $tocStyle.ParagraphFormat.SpaceBefore = 0
    $tocStyle.ParagraphFormat.SpaceAfter = 1.5
    $tocStyle.Font.Size = 10
  } catch {}
  $d.TablesOfContents.Item(1).Update()
  $d.Repaginate()

  # Report each page's text length to catch blank pages
  $pages = $d.ComputeStatistics(2)
  for ($i = 1; $i -le $pages; $i++) {
    $pr = $d.GoTo(1, 1, $i)
    $start = $pr.Start
    if ($i -lt $pages) { $end = $d.GoTo(1, 1, $i + 1).Start } else { $end = $d.Content.End }
    $txt = $d.Range($start, $end).Text
    $clean = ($txt -replace '\s', '').Length
    $first = ($txt.Trim() -split "`r")[0]
    if ($first.Length -gt 40) { $first = $first.Substring(0, 40) }
    Write-Output ("Page {0}: {1} chars | {2}" -f $i, $clean, $first)
  }

  $d.SaveAs2("$dir\Project-Proposal.docx", 16)
  $d.Close()
  Write-Output "Total pages: $pages"
} finally {
  $w.Quit()
}
Get-Item "$dir\Project-Proposal.docx" | Select-Object Name, Length
