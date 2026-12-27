# AVIF images in the product gallery, minicart and all Hyvä pages

- Date: 2026-12-27
- Status: Accepted

## Context
Only the `<picture>` elements and the swatches of product listings used AVIF. Images that are rendered by JavaScript, like the Luma gallery (Fotorama), the Luma and Hyvä minicart and the Hyvä gallery, kept using the original images, although NextGenImages 0.6 adds `full_avif`, `img_avif`, `thumb_avif` and `src_avif` values to their data. The Hyvä swatch script also only worked where the Hyvä product item component existed.

## Decision
- The RequireJS loader plugin `Yireo_Avif/js/avif-support` detects AVIF support once, by decoding a tiny AVIF image, and caches the result. Canvas detection is not used because it does not work for AVIF.
- Luma: the mixins `Yireo_Avif/js/gallery-mixin` (on `mage/gallery/gallery`) and `Yireo_Avif/js/minicart-mixin` (on `Magento_Checkout/js/view/minicart`) replace the image URLs with their AVIF versions and remove the WebP values, so AVIF wins when Yireo_Webp2 is installed as well. `Yireo_Avif/js/swatch-renderer` does the same for the images of configurable options on product pages.
- Hyvä: the new template `view/frontend/templates/hyva/images.phtml` does the same for the events `gallery-init`, `configurable-options-init` and `private-content-loaded`. `view/frontend/templates/hyva/swatch-image.phtml` now listens to the event `yireo-nextgenimages-product-item-image-update` of NextGenImages instead of wrapping `initProductItemImage` itself, so it works on every Hyvä page.

## Consequences
- Templates and layout: `view/frontend/layout/hyva_default.xml` adds the block `yireo_avif.hyva.images`. `swatch-image.phtml` was rewritten.
- Requirements: the event `yireo-nextgenimages-product-item-image-update` requires NextGenImages 0.6.
- Behavior: browsers without AVIF support keep using the original or WebP images.

## Upgrade notes
Themes that override `hyva/swatch-image.phtml` should listen to `yireo-nextgenimages-product-item-image-update` as well. Run the static content deployment again.
