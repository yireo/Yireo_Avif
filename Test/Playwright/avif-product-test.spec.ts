import {Page} from '@playwright/test';
import {test, expect, configureAvif, disableAvifSupport, gotoTestPage} from '@yireo-avif/avif';

type ImageData = Record<string, string>;

async function requireAvif<T>(page: Page, modules: string[], callback: (...args: any[]) => T, args: any = {}): Promise<T> {
    return page.evaluate(({modules, callback, args}) => new Promise<any>((resolve, reject) => {
        (window as any).require(modules, (...loaded: any[]) => {
            try {
                resolve(new Function('return ' + callback)()(...loaded, args));
            } catch (error) {
                reject(String(error));
            }
        }, (error: any) => reject(String(error)));
    }), {modules, callback: callback.toString(), args});
}

test.describe('AVIF support detection (Luma)', function () {
    test('detects AVIF support of the browser', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const supported = await requireAvif(page, ['Yireo_Avif/js/avif-support!'], (supported: boolean) => supported);
        expect(supported).toBe(true);
    });

    test('detects a browser without AVIF support', async function ({page}) {
        await configureAvif(page);
        await disableAvifSupport(page);
        await gotoTestPage(page);

        const supported = await requireAvif(page, ['Yireo_Avif/js/avif-support!'], (supported: boolean) => supported);
        expect(supported).toBe(false);
    });
});

async function initializeGallery(page: Page, data: ImageData[]): Promise<ImageData[]> {
    return requireAvif(page, ['Yireo_Avif/js/gallery-mixin'], (mixin: any, data: ImageData[]) => {
        const gallery: any = mixin({extend: (extension: any) => extension});
        gallery._super = () => {};
        gallery.initialize({data}, document.body);

        return data;
    }, data);
}

test.describe('AVIF gallery (Luma)', function () {
    const image = {
        full: '/media/full.jpg', full_avif: '/media/full.avif', full_webp: '/media/full.webp',
        img: '/media/img.jpg', img_avif: '/media/img.avif', img_webp: '/media/img.webp',
        thumb: '/media/thumb.jpg', thumb_avif: '/media/thumb.avif', thumb_webp: '/media/thumb.webp',
    };

    test('registers the gallery and minicart mixins', async function ({page, pageErrors}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const mixins = await page.evaluate(() => (window as any).require.s.contexts._.config.config.mixins);
        expect(mixins['mage/gallery/gallery']).toHaveProperty(['Yireo_Avif/js/gallery-mixin'], true);
        expect(mixins['Magento_Checkout/js/view/minicart']).toHaveProperty(['Yireo_Avif/js/minicart-mixin'], true);
        expect(pageErrors).toEqual([]);
    });

    test('shows AVIF images in the gallery', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const [data] = await initializeGallery(page, [{...image}]);

        expect(data.full).toBe('/media/full.avif');
        expect(data.img).toBe('/media/img.avif');
        expect(data.thumb).toBe('/media/thumb.avif');
    });

    test('lets AVIF win from WebP', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const [data] = await initializeGallery(page, [{...image}]);

        expect(data).not.toHaveProperty('img_webp');
    });

    test('keeps images without an AVIF version', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const [data] = await initializeGallery(page, [{full: '/media/full.jpg', img: '/media/img.jpg', thumb: '/media/thumb.jpg'}]);

        expect(data).toEqual({full: '/media/full.jpg', img: '/media/img.jpg', thumb: '/media/thumb.jpg'});
    });

    test('keeps the gallery alone without data', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        expect(await initializeGallery(page, [])).toEqual([]);
    });

    test('keeps the original images in a browser without AVIF support', async function ({page}) {
        await configureAvif(page);
        await disableAvifSupport(page);
        await gotoTestPage(page);

        const [data] = await initializeGallery(page, [{...image}]);

        expect(data.full).toBe('/media/full.jpg');
        expect(data.img).toBe('/media/img.jpg');
        expect(data.thumb).toBe('/media/thumb.jpg');
    });
});

async function updateMinicart(page: Page, cart: any): Promise<any> {
    return requireAvif(page, ['Yireo_Avif/js/minicart-mixin'], (mixin: any, cart: any) => {
        const minicart: any = mixin({extend: (extension: any) => extension});
        let updated: any = null;
        minicart._super = (updatedCart: any) => {
            updated = updatedCart;
        };
        minicart.update(cart);

        return updated;
    }, cart);
}

test.describe('AVIF minicart (Luma)', function () {
    const cart = {
        items: [
            {product_image: {src: '/media/a.jpg', src_avif: '/media/a.avif', src_webp: '/media/a.webp'}},
            {product_image: {src: '/media/b.jpg'}},
            {},
        ],
    };

    test('shows AVIF images of cart items', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const updated = await updateMinicart(page, cart);

        expect(updated.items[0].product_image.src).toBe('/media/a.avif');
        expect(updated.items[0].product_image).not.toHaveProperty('src_webp');
        expect(updated.items[1].product_image.src).toBe('/media/b.jpg');
        expect(updated.items[2]).toEqual({});
    });

    test('keeps the original cart data untouched', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        const updated = await updateMinicart(page, cart);

        expect(updated).not.toBe(cart);
        expect(cart.items[0].product_image.src).toBe('/media/a.jpg');
    });

    test('keeps a cart without items alone', async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);

        expect(await updateMinicart(page, {summary_count: 0})).toEqual({summary_count: 0});
    });

    test('keeps the original images in a browser without AVIF support', async function ({page}) {
        await configureAvif(page);
        await disableAvifSupport(page);
        await gotoTestPage(page);

        const updated = await updateMinicart(page, cart);

        expect(updated.items[0].product_image.src).toBe('/media/a.jpg');
    });
});
