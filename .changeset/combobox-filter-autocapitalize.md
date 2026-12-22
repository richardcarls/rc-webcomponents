---
'@rcarls/rc-combobox': patch
---

The filter input sets `autocapitalize="none"` unless `allow-create` is on. Android keyboards could
capitalize the query as Enter committed an option, and TalkBack in Chrome then read only the end of
the selected label.
