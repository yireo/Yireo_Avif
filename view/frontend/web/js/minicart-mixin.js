define([
    'jquery',
    'underscore',
    'Yireo_Avif/js/avif-support!'
], function ($, _, hasAvif) {
    'use strict';

    const mixin = {
        update: function (updatedCart) {
            if (hasAvif) {
                updatedCart = this._replaceItemImagesWithAvif(updatedCart);
            }

            return this._super(updatedCart);
        },

        _replaceItemImagesWithAvif: function (cart) {
            if (!cart || !_.isArray(cart.items)) {
                return cart;
            }

            return $.extend({}, cart, {
                items: _.map(cart.items, function (item) {
                    if (!item || !item.product_image || !item.product_image.src_avif) {
                        return item;
                    }

                    const productImage = $.extend({}, item.product_image, {src: item.product_image.src_avif});
                    delete productImage.src_webp;

                    return $.extend({}, item, {product_image: productImage});
                })
            });
        }
    };

    return function (target) {
        return target.extend(mixin);
    };
});
