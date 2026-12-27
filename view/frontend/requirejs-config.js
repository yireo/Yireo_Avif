var config = {
    config: {
        mixins: {
            'Magento_Swatches/js/swatch-renderer': {
                'Yireo_Avif/js/swatch-renderer': true
            },
            'mage/gallery/gallery': {
                'Yireo_Avif/js/gallery-mixin': true
            },
            'Magento_Checkout/js/view/minicart': {
                'Yireo_Avif/js/minicart-mixin': true
            }
        }
    }
};
