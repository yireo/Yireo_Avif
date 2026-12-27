define([
    'jquery',
    'underscore',
    'Yireo_Avif/js/avif-support!'
], function ($, _, hasAvif) {
    'use strict';

    const imageTypes = ['full', 'img', 'thumb'];

    const replaceImageData = function (imageData) {
        if (_.isEmpty(imageData)) {
            return;
        }

        imageTypes.forEach(function (imageType) {
            if (imageData[imageType + '_avif']) {
                imageData[imageType] = imageData[imageType + '_avif'];
                delete imageData[imageType + '_webp'];
            }
        });
    };

    return function (widget) {
        $.widget('mage.SwatchRenderer', widget, {
            _init: function () {
                if (hasAvif && this.options.jsonConfig && !_.isEmpty(this.options.jsonConfig.images)
                    && this._determineProductData().isInProductView
                ) {
                    $.each(this.options.jsonConfig.images, function (productId, imagesData) {
                        $.each(imagesData, function (index, imageData) {
                            replaceImageData(imageData);
                        });
                    });
                }

                this._super();
            },

            _ProductMediaCallback: function ($this, response, isInProductView) {
                if (hasAvif && isInProductView) {
                    replaceImageData(response);
                    if (response && response.gallery) {
                        $.each(response.gallery, function (index, galleryImage) {
                            replaceImageData(galleryImage);
                        });
                    }
                }

                this._super($this, response, isInProductView);
            },

            updateBaseImage: function (images, context, isInProductView) {
                this._super(images, context, isInProductView);

                if (isInProductView) {
                    return;
                }

                const image = images[0];
                if (!image || !image.img) {
                    return;
                }

                const pictures = context.find('picture');
                if (!image.img_avif) {
                    pictures.children('source[type="image/avif"]').remove();
                    return;
                }

                pictures.each(function () {
                    let avifSource = $(this).children('source[type="image/avif"]');
                    if (avifSource.length === 0) {
                        avifSource = $('<source type="image/avif">').prependTo(this);
                    }

                    avifSource.attr('srcset', image.img_avif);
                });
            }
        });

        return $.mage.SwatchRenderer;
    };
});
