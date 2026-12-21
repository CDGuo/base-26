Put your custom symbol images here (PNG or SVG).

Then open script.js, find the SYMBOLS list near the top, and set the "img" path
for each symbol you want to replace, for example:

  tab_timer: { char: "◷", img: "symbols/timer.svg" },

Tips:
- Use white (or light) artwork on a transparent background, since the page is black.
- SVG files need an explicit white fill. "currentColor" does not carry into an image.
- Square images work best. They are sized to match the text next to them.
- If a path is wrong, the original text character shows instead.
