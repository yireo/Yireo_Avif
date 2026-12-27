# Only use AVIF when it is smaller than the original

- Date: 2026-12-27
- Status: Accepted

## Context
AVIF is not always smaller than the original JPEG or PNG, in particular for small or already optimised images. Serving a larger AVIF image makes a page slower instead of faster.

## Decision
`Yireo\Avif\Convertor\Convertor` compares the size of the AVIF image with the size of its original image, for the image itself and for every `srcset` candidate, and throws a `ConvertorException` when the AVIF image is not smaller. NextGenImages then adds no AVIF source and the original image is served. The AVIF file is kept on disk, and the comparison also runs for existing up-to-date AVIF files, so the image is not encoded again on every request. The check is controlled by the new setting `yireo_avif/settings/only_if_smaller` (default Yes, available per store view) and the new method `Yireo\Avif\Config\Config::onlyIfSmaller()`.

## Consequences
- Backward compatibility: none for the API. Images that were served as larger AVIF files are no longer served as AVIF with the default setting.
- Configuration: new setting `yireo_avif/settings/only_if_smaller` under **Stores > Configuration > Yireo > Yireo AVIF**. The sort order of the AVIF support and module version fields changed.
- Behavior: set the setting to No to restore the previous behavior.

## Upgrade notes
No action required. Set **Only use AVIF when smaller** to No to always serve AVIF.
