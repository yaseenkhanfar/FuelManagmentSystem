# FLUENTA interface design system

FLUENTA uses a light mineral canvas (#f4f5f3), charcoal text (#202d36), white login and dialog surfaces, and quiet neutral cards (#fafbf9). Muted text uses #52616a and #68747b. Violet (#8052ff) remains the primary action color; amber emphasis uses #94600c for contrast on light surfaces. Tank fill uses Deep Verdant (#15846e).

The supplied logo is preserved at `wwwroot/images/fluenta-logo.png`. CSS displays its original symbol beside the FLUENTA wordmark and as a small signature above the login form. Cropping is presentational only; the original image remains intact. Multiply blending removes the visual white rectangle on the light canvas.

Typography uses locally available PPNeueMontreal or bundled Inter, with Noto Sans Arabic for Arabic glyphs. Body copy remains weight 200 and headings weight 400. Layout, tables, and forms adapt to Arabic and English and narrow screens. The muted constellation remains the only decorative background visual.

Tokens live in `FuelManagement.PL/wwwroot/app.css`. Files use content-versioned URLs in index.html. The supplied logo replaces the previous YAKH/FUEL identity throughout the visible application.

## Fonts and licenses

- Inter: https://github.com/rsms/inter, `wwwroot/fonts/InterVariable.woff2`; license included as `Inter-LICENSE.txt`.
- Noto Sans Arabic: https://github.com/google/fonts/tree/main/ofl/notosansarabic, `wwwroot/fonts/NotoSansArabic.ttf`; license included as `NotoSansArabic-OFL.txt`.

Fonts are served locally without a runtime third-party font request. After changing CSS or JavaScript, update their content hashes in index.html so returning browsers load the new version.
