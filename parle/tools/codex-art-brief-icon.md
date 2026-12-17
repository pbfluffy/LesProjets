# Codex art brief — Parle! app icon and share thumbnail

You are designing the artwork for **Parle!**, a mobile web app (installable PWA) for learning to
**speak Québec French**: you hear a phrase, say it aloud, and get a score. Live at
`https://pumbafluffycorgi.com/parle/`. Make the pictures with your built-in **image generation tool**
(bitmaps; do not draw them with code or SVG). You may use code only to resize, crop, pad and check files.

Work only in `C:\Temp\LesProjets-parle\parle\`. Scratch files go in `.art-scratch-parle-icon\` there.
Write final files ONLY to `public\art-v1\` (create it). **Do not touch or overwrite anything else**,
including the current placeholder icons in `public\`.

## Look and feel
- Colours of the Québec flag and the app: deep blue `#0a3fa8`, white, red accent `#e0303f`.
- The app's fonts are Young Serif (titles) and Outfit; the mood is friendly, bold, clean, flat or soft-flat.
- Subject ideas (pick the strongest, keep it simple): a speech bubble with a small fleur-de-lis or a
  sound-wave inside; a stylised mouth / sound wave; the letter **P** with a speech-bubble tail.
  It must read at 48 px on a phone home screen: one clear shape, high contrast, no thin lines,
  **no small text** (the letter P is fine; no words in the icon).
- Not: Canadian maple leaf, French tricolour, the Eiffel Tower, a parrot, real logos or brands.

## Files to deliver (PNG, sRGB)
1. `icon-master-1024.png` 1024x1024: the icon, full-bleed square background (no transparency, no rounded corners — phones round them).
2. `icon-512.png`, `icon-192.png`: downscaled from the master.
3. `apple-touch-icon.png` 180x180: same, solid background.
4. `icon-512-maskable.png` 512x512: same design with the important shape inside the central **80% circle**
   (Android crops it to a circle or squircle); background fills the whole square.
5. `favicon-48.png` 48x48: check it is still readable; simplify if needed.
6. `og-thumbnail-1200x630.png` 1200x630: the share / app thumbnail (link previews in LINE, WhatsApp,
   Facebook). The icon shape on the left or centre, with the words **"Parle!"** large and
   **"Québec French pronunciation coach"** smaller. Text must be spelled exactly (accent on é). Keep
   everything important away from the outer 60 px.
7. `preview.html`: a contact sheet showing every file at real size and at 2x, on white and on dark
   `#0a1433` backgrounds, plus the icons at 48 px inside a mock phone home-screen grid and the
   maskable icon clipped to a circle.

## Steps
1. Generate 3 different icon concepts (one image each), pick the best for small-size readability,
   and say why in your final message. Keep the other two in the scratch folder.
2. Refine the chosen one into the 1024 master, then derive every size from it (high-quality resize).
3. Make the thumbnail with the same icon and colours.
4. Check: exact pixel sizes (print them), no transparency in icons, no text errors in the thumbnail.

## Final message
List the files with sizes, which concept you chose and why, and anything still imperfect.
