define([
    'jquery',
    'underscore',
    'Yireo_Avif/js/avif-support!'
], function ($, _, hasAvif) {
    'use strict';

    const imageTypes = ['full', 'img', 'thumb'];

    const mixin = {
        initialize: function (config, element) {
            if (hasAvif) {
                this._replaceImageDataWithAvif(config.data);
            }

            this._super(config, element);
        },

        _replaceImageDataWithAvif: function (imagesData) {
            if (_.isEmpty(imagesData)) {
                return;
            }

            $.each(imagesData, function (key, imageData) {
                imageTypes.forEach(function (imageType) {
                    if (imageData[imageType + '_avif']) {
                        imageData[imageType] = imageData[imageType + '_avif'];
                        delete imageData[imageType + '_webp'];
                    }
                });
            });
        }
    };

    return function (target) {
        return target.extend(mixin);
    };
});
