#!/bin/bash
# Läuft automatisch zu Beginn jeder Claude-Sitzung (Hook in .claude/settings.json). Ändert keinen Code.
# Holt den neuesten Stand, installiert Abhängigkeiten nur wenn nötig und zeigt offene PRs und Branches.
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 0
git fetch -q origin '+refs/heads/*:refs/remotes/origin/*' 2>/dev/null
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 timeout 300 npm ci --no-audit --no-fund >/dev/null 2>&1 && echo "Abhängigkeiten installiert."
fi
echo "Stand main: $(git log -1 --format='%h %s' origin/main 2>/dev/null)"
if command -v gh >/dev/null; then
  echo "Offene PRs:"; gh api 'repos/Dcabrerizo-lab/claud/pulls?state=open&per_page=30' --jq '.[]|"  #\(.number) \(.head.ref): \(.title)"' 2>/dev/null || echo "  (nicht abrufbar)"
fi
if command -v gh >/dev/null; then
  # Prüfungen (docs/PRUEFUNGEN.md): offene Befunde zuerst abarbeiten (CLAUDE.md, Abschnitt „Prüfungen“)
  echo "Offene Prüf-Befunde (Issues mit Label pruefung-*):"
  gh api 'repos/Dcabrerizo-lab/claud/issues?state=open&per_page=50' --jq '.[] | select(.pull_request|not) | select([.labels[].name] | any(startswith("pruefung-"))) | "  #\(.number) [\([.labels[].name]|join(","))] \(.title)"' 2>/dev/null | grep . || echo "  keine"
  echo "Letzte Läufe der Prüf-Abläufe auf main:"
  for w in pruefbibliothek.yml ci.yml schwer.yml schwer-regeln.yml amtliche-rechner.yml behoerden-pvog.yml gesetze-waechter.yml link-pruefung.yml vordruck-waechter.yml netz-pruefung.yml sicherheit-abhaengigkeiten.yml bildvergleich.yml freigabe.yml fallbibliothek-mutation.yml; do
    gh api "repos/Dcabrerizo-lab/claud/actions/workflows/$w/runs?branch=main&per_page=1" --jq '.workflow_runs[0] | select(.) | "  \(.name): \(.conclusion // .status) (\(.created_at[0:10]))"' 2>/dev/null | grep -v '"message"'
  done | sed 's/: failure/: ROT/'
  echo "  (Abläufe ohne Lauf auf main fehlen in der Liste; Prüfungen erklärt in docs/PRUEFUNGEN.md)"
  echo "Gesetzes-Wächter: ~220 Normen (BGB, SGB I/III–VI/VIII–XI, EStG, AO …) prüft GitHub nicht (gesetze-im-internet.de gesperrt)."
  echo "  Einmal pro Woche in einer Sitzung lokal: node tools/gesetze-waechter.js --pruefen (5–8 Min., im Hintergrund)"
fi
echo "Branches mit Arbeit, die nicht in main ist:"
for b in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -v -e '/HEAD$' -e '^origin/main$'); do
  git merge-base --is-ancestor "$b" origin/main 2>/dev/null || echo "  $b ($(git log -1 --format=%cr "$b"))"
done | head -30
exit 0
