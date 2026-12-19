---
'@rcarls/rc-common': patch
'@rcarls/rc-listbox': patch
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
'@rcarls/rc-transfer-list': patch
'@rcarls/rc-webcomponents': patch
---

Improve the contrast of highlighted options in unthemed selection controls.
The default highlight uses CanvasText for the background and Canvas for
the label. Standalone listbox selections now use the same shared tokens.
Set `--rc-highlight` and `--rc-highlight-text` together to customize the pair.
Listbox-specific selection colors still take precedence.
