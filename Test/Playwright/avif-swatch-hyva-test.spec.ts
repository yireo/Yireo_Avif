import {Page} from '@playwright/test';
import {test, expect, configureHyvaAvif, gotoTestPage} from '@yireo-avif/avif';

type GalleryData = { medium?: string, medium_avif?: string };

type PictureState = { sources: { type: string, srcset: string }[] };

/**
 * Dispatch the event "yireo-nextgenimages-product-item-image-update" like NextGenImages does after the Hyva
 * product listing image component has updated an image
 */
async function updateImage(page: Page, updates: GalleryData[], withAvifSource = true): Promise<PictureState> {
    return page.evaluate(({updates, withAvifSource}) => {
        const picture = document.createElement('picture');
        picture.innerHTML = (withAvifSource ? '<source type="image/avif" srcset="/media/old.avif">' : '')
            + '<source type="image/webp" srcset="/media/old.webp">'
            + '<img src="/media/old.jpg" alt="">';
        document.body.appendChild(picture);
        const image = picture.querySelector('img')!;

        for (const detail of updates) {
            document.dispatchEvent(new CustomEvent('yireo-nextgenimages-product-item-image-update', {
                detail: {element: image, image: detail},
            }));
        }

        const sources = Array.from(picture.querySelectorAll('source'))
            .map(source => ({type: source.type, srcset: source.getAttribute('srcset') ?? ''}));
        picture.remove();

        return {sources};
    }, {updates, withAvifSource});
}

test.describe('AVIF swatches (Hyva)', function () {
    test.beforeEach(async function ({page}) {
        await configureHyvaAvif(page);
        await gotoTestPage(page);
    });

    test('points the AVIF source to the AVIF image of the selected swatch', async function ({page, pageErrors}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg', medium_avif: '/media/new.avif'}]);

        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/new.avif'});
        expect(pageErrors).toEqual([]);
    });

    test('removes the AVIF source when the selected swatch has no AVIF image', async function ({page}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg'}]);

        expect(state.sources.map(source => source.type)).not.toContain('image/avif');
    });

    test('leaves the AVIF source alone without a new image', async function ({page}) {
        const state = await updateImage(page, [{}]);

        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/old.avif'});
    });

    test('adds the AVIF source again after a swatch without AVIF image was selected', async function ({page}) {
        const state = await updateImage(page, [
            {medium: '/media/new.jpg'},
            {medium: '/media/other.jpg', medium_avif: '/media/other.avif'},
        ]);

        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/other.avif'});
    });

    test('adds an AVIF source to a picture without one', async function ({page}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg', medium_avif: '/media/new.avif'}], false);

        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/new.avif'});
    });

    test('keeps the original image when the image has no picture', async function ({page, pageErrors}) {
        await page.evaluate(() => {
            const image = document.createElement('img');
            image.src = '/media/old.jpg';
            document.body.appendChild(image);
            document.dispatchEvent(new CustomEvent('yireo-nextgenimages-product-item-image-update', {
                detail: {element: image, image: {medium: '/media/new.jpg', medium_avif: '/media/new.avif'}},
            }));
        });

        expect(pageErrors).toEqual([]);
    });

    test('is available on pages other than category and product pages', async function ({page}) {
        for (const url of ['/catalogsearch/result/?q=bag', '/customer/account/login', '/checkout/cart']) {
            await page.goto(url);
            expect(await page.evaluate(() => typeof (window as any).yireoAvif), `yireoAvif on ${url}`).toBe('object');
        }
    });
});
