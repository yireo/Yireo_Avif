import {Page} from '@playwright/test';
import {test, expect, configureHyvaAvif, disableAvifSupport, gotoTestPage} from '@yireo-avif/avif';

const image = () => ({
    full: '/media/full.jpg', full_avif: '/media/full.avif', full_webp: '/media/full.webp',
    img: '/media/img.jpg', img_avif: '/media/img.avif', img_webp: '/media/img.webp',
    thumb: '/media/thumb.jpg', thumb_avif: '/media/thumb.avif', thumb_webp: '/media/thumb.webp',
});

async function waitForAvifSupport(page: Page, supported = true) {
    await expect.poll(() => page.evaluate(() => (window as any).yireoAvif.isSupported())).toBe(supported);
}

async function dispatch(page: Page, target: 'document' | 'window', name: string, detail: any): Promise<any> {
    return page.evaluate(({target, name, detail}) => {
        (target === 'document' ? document : window).dispatchEvent(new CustomEvent(name, {detail}));

        return detail;
    }, {target, name, detail});
}

test.describe('AVIF images in Hyva', function () {
    test.beforeEach(async function ({page}) {
        await configureHyvaAvif(page);
    });

    test('shows AVIF images in the gallery', async function ({page, pageErrors}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        const detail = await dispatch(page, 'document', 'gallery-init', {images: [image()], initialImages: [image()]});

        for (const gallery of [detail.images[0], detail.initialImages[0]]) {
            expect(gallery.full).toBe('/media/full.avif');
            expect(gallery.img).toBe('/media/img.avif');
            expect(gallery.thumb).toBe('/media/thumb.avif');
            expect(gallery).not.toHaveProperty('img_webp');
        }
        expect(pageErrors).toEqual([]);
    });

    test('keeps images without an AVIF version in the gallery', async function ({page}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        const detail = await dispatch(page, 'document', 'gallery-init', {images: [{full: '/media/full.jpg', img: '/media/img.jpg'}]});

        expect(detail.images[0]).toEqual({full: '/media/full.jpg', img: '/media/img.jpg'});
    });

    test('keeps a gallery without images alone', async function ({page, pageErrors}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        await dispatch(page, 'document', 'gallery-init', {});
        await dispatch(page, 'document', 'gallery-init', null);

        expect(pageErrors).toEqual([]);
    });

    test('shows AVIF images of configurable options', async function ({page}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        const detail = await dispatch(page, 'document', 'configurable-options-init', {images: {42: [image()], 43: [image()]}});

        expect(detail.images[42][0].img).toBe('/media/img.avif');
        expect(detail.images[43][0].thumb).toBe('/media/thumb.avif');
    });

    test('shows AVIF images of cart items in the minicart', async function ({page}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        const detail = await dispatch(page, 'window', 'private-content-loaded', {data: {cart: {items: [
            {product_image: {src: '/media/a.jpg', src_avif: '/media/a.avif', src_webp: '/media/a.webp'}},
            {product_image: {src: '/media/b.jpg'}},
            {},
        ]}}});

        expect(detail.data.cart.items[0].product_image.src).toBe('/media/a.avif');
        expect(detail.data.cart.items[0].product_image).not.toHaveProperty('src_webp');
        expect(detail.data.cart.items[1].product_image.src).toBe('/media/b.jpg');
    });

    test('keeps customer data without a cart alone', async function ({page, pageErrors}) {
        await gotoTestPage(page);
        await waitForAvifSupport(page);

        await dispatch(page, 'window', 'private-content-loaded', {data: {}});
        await dispatch(page, 'window', 'private-content-loaded', {});

        expect(pageErrors).toEqual([]);
    });

    test('keeps the original images in a browser without AVIF support', async function ({page}) {
        await disableAvifSupport(page);
        await gotoTestPage(page);
        await waitForAvifSupport(page, false);

        const detail = await dispatch(page, 'document', 'gallery-init', {images: [image()]});
        const cart = await dispatch(page, 'window', 'private-content-loaded', {data: {cart: {items: [
            {product_image: {src: '/media/a.jpg', src_avif: '/media/a.avif'}},
        ]}}});

        expect(detail.images[0].img).toBe('/media/img.jpg');
        expect(cart.data.cart.items[0].product_image.src).toBe('/media/a.jpg');
    });
});
