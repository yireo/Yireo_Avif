import {Page} from '@playwright/test';
import {test, expect, configureHyvaAvif, gotoTestPage} from '@yireo-avif/avif';

type GalleryData = { medium?: string, medium_avif?: string };

type PictureState = { src: string, sources: { type: string, srcset: string }[] };

/**
 * Same as initProductItemImage() in the Hyva template Magento_Catalog::product/list/js/image.phtml, which only
 * exists on product listings
 */
async function addProductItemImageComponent(page: Page) {
    await page.addInitScript(() => {
        (window as any).initProductItemImage = function () {
            return {
                updateImage() {
                    const image = this.$event.detail.medium;
                    if (!image) return;
                    this.$el.src = image;
                }
            };
        };
    });
}

/**
 * Call updateImage() like Alpine does for the event "update-gallery-<productId>" dispatched by the Hyva swatches
 */
async function updateImage(page: Page, updates: GalleryData[], withAvifSource = true): Promise<PictureState> {
    return page.evaluate(({updates, withAvifSource}) => {
        const picture = document.createElement('picture');
        picture.innerHTML = (withAvifSource ? '<source type="image/avif" srcset="/media/old.avif">' : '')
            + '<source type="image/webp" srcset="/media/old.webp">'
            + '<img src="/media/old.jpg" alt="">';
        document.body.appendChild(picture);
        const image = picture.querySelector('img')!;

        const component: any = (window as any).initProductItemImage();
        component.$el = image;
        for (const detail of updates) {
            component.$event = new CustomEvent('update-gallery-42', {detail});
            component.updateImage();
        }

        const sources = Array.from(picture.querySelectorAll('source'))
            .map(source => ({type: source.type, srcset: source.getAttribute('srcset') ?? ''}));
        const src = image.getAttribute('src') ?? '';
        picture.remove();

        return {src, sources};
    }, {updates, withAvifSource});
}

test.describe('AVIF swatches (Hyva)', function () {
    test.beforeEach(async function ({page}) {
        await configureHyvaAvif(page);
        await addProductItemImageComponent(page);
        await gotoTestPage(page);
    });

    test('points the AVIF source to the AVIF image of the selected swatch', async function ({page, pageErrors}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg', medium_avif: '/media/new.avif'}]);

        expect(state.src).toBe('/media/new.jpg');
        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/new.avif'});
        expect(pageErrors).toEqual([]);
    });

    test('removes the AVIF source when the selected swatch has no AVIF image', async function ({page}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg'}]);

        expect(state.src).toBe('/media/new.jpg');
        expect(state.sources.map(source => source.type)).not.toContain('image/avif');
    });

    test('leaves the AVIF source alone without a new image', async function ({page}) {
        const state = await updateImage(page, [{}]);

        expect(state.src).toBe('/media/old.jpg');
        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/old.avif'});
    });

    test('adds the AVIF source again after a swatch without AVIF image was selected', async function ({page}) {
        const state = await updateImage(page, [
            {medium: '/media/new.jpg'},
            {medium: '/media/other.jpg', medium_avif: '/media/other.avif'},
        ]);

        expect(state.src).toBe('/media/other.jpg');
        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/other.avif'});
    });

    test('adds an AVIF source to a picture without one', async function ({page}) {
        const state = await updateImage(page, [{medium: '/media/new.jpg', medium_avif: '/media/new.avif'}], false);

        expect(state.sources[0]).toEqual({type: 'image/avif', srcset: '/media/new.avif'});
    });
});
