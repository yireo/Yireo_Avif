import {
    test,
    expect,
    configureHyvaAvif,
    gotoTestPage,
    getAvifSources,
    expectImagesToBeLoaded,
    expectAvifSourcesToBeRealAvifFiles,
    expectBrowserToPickAvif,
    expectOriginalImagesAsFallback,
    trackAvifRequests,
} from '@yireo-avif/avif';

test.describe('AVIF images (Hyva)', function () {
    test('only adds AVIF sources that point to real AVIF files', async function ({page, pageErrors}) {
        await configureHyvaAvif(page);
        await gotoTestPage(page);

        await expectAvifSourcesToBeRealAvifFiles(page);
        await expectImagesToBeLoaded(page);
        expect(pageErrors).toEqual([]);
    });

    test('lets the browser pick the AVIF image as first source', async function ({page}) {
        await configureHyvaAvif(page);
        await gotoTestPage(page);

        await expectBrowserToPickAvif(page);
    });

    test('keeps the original image as fallback', async function ({page}) {
        await configureHyvaAvif(page);
        await gotoTestPage(page);

        await expectOriginalImagesAsFallback(page);
    });

    test('does not add AVIF sources when disabled', async function ({page}) {
        await configureHyvaAvif(page, {config: {'yireo_avif/settings/enabled': 0}});
        const avifRequests = trackAvifRequests(page);

        await gotoTestPage(page);

        expect(await getAvifSources(page)).toHaveLength(0);
        expect(avifRequests).toEqual([]);
        await expectImagesToBeLoaded(page);
    });
});
