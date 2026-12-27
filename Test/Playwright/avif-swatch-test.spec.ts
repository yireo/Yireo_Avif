import {Page} from '@playwright/test';
import {test, expect, configureAvif, gotoTestPage} from '@yireo-avif/avif';

type SwatchImage = { img?: string, img_avif?: string };

type PictureState = { sources: { type: string, srcset: string }[], baseCalls: number };

/**
 * Run the mixin on top of a stub SwatchRenderer widget and return the sources of the picture afterwards
 */
async function updateBaseImage(page: Page, updates: SwatchImage[][], isInProductView = false): Promise<PictureState> {
    return page.evaluate(({updates, isInProductView}) => new Promise<PictureState>((resolve, reject) => {
        (window as any).require(['jquery', 'Yireo_Avif/js/swatch-renderer', 'jquery/ui-modules/widget'], ($: any, mixin: any) => {
            try {
                let baseCalls = 0;
                $.widget('yireo.avifTestSwatchRenderer', {
                    updateBaseImage: function () {
                        baseCalls++;
                    },
                });
                mixin($.yireo.avifTestSwatchRenderer);

                const context = $('<div class="product-item-info">'
                    + '<picture><source type="image/avif" srcset="/media/old.avif"><img src="/media/old.jpg" alt=""></picture>'
                    + '</div>').appendTo('body');
                const widget = $('<div>').appendTo(context).SwatchRenderer().SwatchRenderer('instance');

                for (const images of updates) {
                    widget.updateBaseImage(images, context, isInProductView);
                }

                const sources = context.find('picture').children('source').toArray()
                    .map((source: HTMLSourceElement) => ({type: source.type, srcset: source.getAttribute('srcset') ?? ''}));
                context.remove();
                resolve({sources, baseCalls});
            } catch (error) {
                reject(String(error));
            }
        }, reject);
    }), {updates, isInProductView});
}

test.describe('AVIF swatches (Luma)', function () {
    test.beforeEach(async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);
    });

    test('registers the swatch mixin', async function ({page, pageErrors}) {
        const mixins = await page.evaluate(() => (window as any).require.s.contexts._.config.config.mixins);
        expect(mixins['Magento_Swatches/js/swatch-renderer']).toHaveProperty(['Yireo_Avif/js/swatch-renderer'], true);
        expect(pageErrors).toEqual([]);
    });

    test('points the AVIF source to the AVIF image of the selected swatch', async function ({page}) {
        const state = await updateBaseImage(page, [[{img: '/media/new.jpg', img_avif: '/media/new.avif'}]]);

        expect(state.baseCalls).toBe(1);
        expect(state.sources).toEqual([{type: 'image/avif', srcset: '/media/new.avif'}]);
    });

    test('removes the AVIF source when the selected swatch has no AVIF image', async function ({page}) {
        const state = await updateBaseImage(page, [[{img: '/media/new.jpg'}]]);

        expect(state.sources).toEqual([]);
    });

    test('leaves the AVIF source alone without a new image', async function ({page}) {
        const state = await updateBaseImage(page, [[]]);

        expect(state.sources).toEqual([{type: 'image/avif', srcset: '/media/old.avif'}]);
    });

    test('leaves the product page alone', async function ({page}) {
        const state = await updateBaseImage(page, [[{img: '/media/new.jpg'}]], true);

        expect(state.baseCalls).toBe(1);
        expect(state.sources).toEqual([{type: 'image/avif', srcset: '/media/old.avif'}]);
    });

    test('adds the AVIF source again after a swatch without AVIF image was selected', async function ({page}) {
        const state = await updateBaseImage(page, [
            [{img: '/media/new.jpg'}],
            [{img: '/media/other.jpg', img_avif: '/media/other.avif'}],
        ]);

        expect(state.sources).toEqual([{type: 'image/avif', srcset: '/media/other.avif'}]);
    });
});

type ProductViewState = { jsonConfig: any, response: any, baseCall: any };

/**
 * Run the mixin on a stub SwatchRenderer widget that is on a product page
 */
async function initializeProductView(page: Page, jsonConfig: any, response: any, isInProductView = true): Promise<ProductViewState> {
    return page.evaluate(({jsonConfig, response, isInProductView}) => new Promise<ProductViewState>((resolve, reject) => {
        (window as any).require(['jquery', 'Yireo_Avif/js/swatch-renderer', 'jquery/ui-modules/widget'], ($: any, mixin: any) => {
            try {
                let baseCall: any = null;
                $.widget('yireo.avifTestProductSwatchRenderer', {
                    _determineProductData: () => ({isInProductView}),
                    _ProductMediaCallback: function (...args: any[]) {
                        baseCall = args[1];
                    },
                });
                mixin($.yireo.avifTestProductSwatchRenderer);

                const widget = $('<div>').appendTo('body')
                    .SwatchRenderer({jsonConfig})
                    .SwatchRenderer('instance');
                widget._ProductMediaCallback($('<div>'), response, isInProductView);
                widget.element.remove();
                resolve({jsonConfig: widget.options.jsonConfig, response, baseCall});
            } catch (error) {
                reject(String(error));
            }
        }, reject);
    }), {jsonConfig, response, isInProductView});
}

test.describe('AVIF swatches on product pages (Luma)', function () {
    const image = () => ({img: '/media/new.jpg', img_avif: '/media/new.avif', img_webp: '/media/new.webp', full: '/media/full.jpg'});

    test.beforeEach(async function ({page}) {
        await configureAvif(page);
        await gotoTestPage(page);
    });

    test('shows AVIF images of the configurable options in the gallery', async function ({page}) {
        const state = await initializeProductView(page, {images: {42: [image()]}}, {});

        expect(state.jsonConfig.images[42][0].img).toBe('/media/new.avif');
        expect(state.jsonConfig.images[42][0]).not.toHaveProperty('img_webp');
        expect(state.jsonConfig.images[42][0].full).toBe('/media/full.jpg');
    });

    test('shows AVIF images of an AJAX media response in the gallery', async function ({page}) {
        const state = await initializeProductView(page, {}, {...image(), gallery: [image()]});

        expect(state.baseCall.img).toBe('/media/new.avif');
        expect(state.baseCall.gallery[0].img).toBe('/media/new.avif');
    });

    test('keeps the images of product listings alone', async function ({page}) {
        const state = await initializeProductView(page, {images: {42: [image()]}}, image(), false);

        expect(state.jsonConfig.images[42][0].img).toBe('/media/new.jpg');
        expect(state.baseCall.img).toBe('/media/new.jpg');
    });
});
