%title: Show AVIF images in the minicart
%status: complete
---

**As a** visitor,  
**I want to** see AVIF images of the products in my minicart,  
**So that** the minicart loads faster.

## Acceptance Criteria

### when-cart-item-has-avif-image

**Given** a Luma or Hyvä shop and a browser that can decode AVIF  
**When** the minicart is updated with a cart item that has an AVIF image  
**Then** the AVIF image is shown for that item.

### when-cart-item-has-no-avif-image

**Given** a cart item without an AVIF image, for instance because the AVIF image is not smaller  
**When** the minicart is updated  
**Then** the original image is shown for that item.

### when-browser-lacks-avif-support

**Given** a browser that can not decode AVIF  
**When** the minicart is updated  
**Then** the original images are shown.
