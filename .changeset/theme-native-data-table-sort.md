---
'@rcarls/rc-theme-material': patch
'@rcarls/rc-theme-substrate': patch
'@rcarls/rc-theme-tailwind': patch
'@rcarls/rc-theme-win31': patch
---

Native styles no longer restyle `rc-data-table` sort header buttons as filled buttons. The
data-table recipe owns those controls, so each theme's `native.css` now leaves them alone, the
same as other controls an RC component presents.
