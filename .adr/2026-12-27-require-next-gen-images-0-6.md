# Require Yireo_NextGenImages 0.6

- Date: 2026-12-27
- Status: Accepted

## Context
Yireo_Avif required `yireo/magento2-next-gen-images` `^0.5.16`, which excludes 0.6. Yireo_Webp2 requires `^0.6.0`, so both convertors could not be installed in the same shop, while the module promises that AVIF sources come before WebP sources. NextGenImages 0.6 also changes how target files are named (the source extension is kept when the image hash is disabled, like `photo.jpg.avif`), adds `image-set()` for CSS backgrounds and adds `src_<format>` values to the cart items in the customer data.

## Decision
The constraint is raised to `^0.6.2`. Support for 0.5 is dropped instead of maintaining both, because the new gallery, minicart and product list features of this module build on data that NextGenImages 0.6 provides.

## Consequences
- Backward compatibility: shops on NextGenImages 0.5 must upgrade NextGenImages before upgrading this module.
- Behavior: with the image hash disabled, AVIF files are named `photo.jpg.avif` and `photo.png.avif`. A JPEG and a PNG with the same basename no longer overwrite each other.

## Upgrade notes
Run `composer require yireo/magento2-next-gen-images:^0.6.2 yireo/magento2-avif`. Existing hashless AVIF files are encoded again once under their new name.
