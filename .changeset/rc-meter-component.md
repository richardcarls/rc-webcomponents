---
'@rcarls/rc-meter': minor
'@rcarls/rc-webcomponents': minor
'@rcarls/rc-react': minor
---

Add `rc-meter`, which enhances a native `<meter>`. The fill takes its color
from the region the value falls in (`optimum`, `suboptimal`, or `poor`, derived
from `low`, `high`, and `optimum` the way browsers derive it), and the track is
a dimmed step of that color. A direct-child `<datalist>` draws labeled
threshold marks. Where custom states are supported, the host also matches
`:state(optimum)`, `:state(suboptimal)`, or `:state(poor)`.
