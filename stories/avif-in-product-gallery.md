%title: Show AVIF images in the product gallery
%status: complete
---

**As a** visitor,  
**I want to** see AVIF images in the gallery of a product page,  
**So that** the large product images load faster.

## Acceptance Criteria

### when-browser-supports-avif

**Given** a product page in Luma or Hyvä and a browser that can decode AVIF  
**When** the gallery is initialized  
**Then** the `full`, `img` and `thumb` images of every gallery image use their AVIF version, if there is one.

### when-image-has-no-avif-version

**Given** a gallery image without an AVIF version  
**When** the gallery is initialized  
**Then** the original image is used.

### when-browser-lacks-avif-support

**Given** a browser that can not decode AVIF  
**When** the gallery is initialized  
**Then** the original images are used.

### when-webp-is-also-enabled

**Given** both this module and Yireo_Webp2 are enabled  
**When** the browser supports AVIF  
**Then** the AVIF images are used instead of the WebP images.

### when-configurable-option-is-selected

**Given** a configurable product with swatches or options on a product page  
**When** the images of an option are loaded, from the page or via AJAX  
**Then** these images use their AVIF version as well.
