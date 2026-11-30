---
'@rcarls/rc-meter': minor
'@rcarls/rc-webcomponents': minor
'@rcarls/rc-react': minor
---

Add `rc-meter`, which enhances a native `<meter>`. The fill takes its color
from the region the value falls in (`optimum`, `suboptimal`, or `poor`, derived
from `low`, `high`, and `optimum` the way browsers derive it), and the track is
a dimmed step of that color. The gauge follows the native meter's reading
unless the host sets `value`, and `value-text` overrides the native
`aria-valuetext` only while set. A direct-child `<datalist>` draws labeled
threshold marks, which wrap into a key when they would overlap. Where custom
states are supported, the host also matches `:state(optimum)`,
`:state(suboptimal)`, or `:state(poor)`.
