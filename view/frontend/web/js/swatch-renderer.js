define([
    'jquery'
], function ($) {
    'use strict';

    return function (widget) {
        $.widget('mage.SwatchRenderer', widget, {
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
