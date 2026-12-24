---
'@rcarls/rc-meter': minor
---

`rc-meter` no longer shows its level by color alone. A meter with `low` or
`high` shows “Good”, “Fair” or “Poor” after its reading and announces the same
word, unless you described the meter yourself. The default middle color is now
`#d97706`, easier to tell from the poor red.

**Migration:** meters with `low` or `high` and a `display` gain visible text.
Set your own words with `messages`, or empty strings to keep the old display:
`meter.messages = { optimum: '', suboptimal: '', poor: '' }`. Restore the old
color with `--rc-meter-suboptimal-fill-background: #b45309`.
