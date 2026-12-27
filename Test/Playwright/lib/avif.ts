import {test as baseTest, expect, Page} from '@playwright/test';

export const HYVA_THEME = 'Hyva/default-csp';

export const TEST_IMAGES = ['flowers', 'goku', 'transparent-dragon'];

export const defaultConfig = {
    'yireo_avif/settings/enabled': 1,
    'yireo_avif/settings/quality_level': 60,
    'yireo_avif/settings/speed': 10,
    'yireo_avif/test/enabled': 1,
    'yireo_nextgenimages/settings/enabled': 1,
    'yireo_nextgenimages/settings/convert_images': 1,
    'yireo_nextgenimages/settings/target_directory': 'same_as_source',
    'yireo_nextgenimages/settings/hash': 0,
    'dev/static/sign': 0,
};

export type ConfigurePayload = {
    config?: Record<string, any>;
    [key: string]: any;
};

export async function configureAvif(page: Page, payload: ConfigurePayload = {}) {
    const requestData = {
        ...payload,
        config: {...defaultConfig, ...(payload.config ?? {})},
    };

    const response = await page.request.post('/loki_functional_tests/index/configure?token=' + process.env.TEST_TOKEN, {
        form: {config: JSON.stringify(requestData)},
    });

    const body = await response.text();
    let data: any;
    try {
        data = JSON.parse(body);
    } catch (error) {
        throw new Error(`Configure endpoint returned no JSON (status ${response.status()}): ${body.slice(0, 500)}`);
    }

    if (data.error) {
        throw new Error('Configure error: ' + data.error);
    }

    const themeErrors = data.result?.theme?.errors ?? [];
    if (themeErrors.length > 0) {
        throw new Error('Configure theme error: ' + themeErrors.join(', '));
    }
}

/**
 * The configure endpoint falls back to Magento/luma whenever `theme` is missing, so every configure call in a
 * Hyva test must go through this function.
 */
export async function configureHyvaAvif(page: Page, payload: ConfigurePayload = {}) {
    try {
        await configureAvif(page, {...payload, theme: HYVA_THEME});
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        baseTest.skip(message.includes(`Theme "${HYVA_THEME}" not found`), `Hyvä theme "${HYVA_THEME}" is not installed`);
        throw error;
    }
}

/**
 * In developer mode, static files are only published once they are requested, while AVIF images can only be
 * generated for existing files. So the page is opened once, all images are requested and then the page is opened
 * again. A unique parameter bypasses the Full Page Cache.
 */
export async function gotoTestPage(page: Page) {
    const url = () => '/avif/test/images?nocache=' + Date.now() + Math.random();

    await page.goto(url());
    const imageUrls = await page.locator('img').evaluateAll(
        (images: HTMLImageElement[]) => images.map(image => image.src)
    );

    for (const imageUrl of imageUrls) {
        if (imageUrl.startsWith(new URL(page.url()).origin)) {
            await page.request.get(imageUrl);
        }
    }

    const response = await page.goto(url());
    expect(response?.status(), 'Status of the AVIF test page').toBe(200);
}

export async function getAvifSources(page: Page): Promise<string[]> {
    return page.locator('picture source[type="image/avif"]').evaluateAll(
        (sources: HTMLSourceElement[]) => sources.map(source => source.srcset.trim().split(/\s+/)[0])
    );
}

export async function expectImagesToBeLoaded(page: Page) {
    const images = page.locator('img[src*="/Yireo_Avif/images/test/"]');
    await expect(images).toHaveCount(TEST_IMAGES.length);

    for (const image of await images.all()) {
        await expect.poll(
            () => image.evaluate((element: HTMLImageElement) => element.complete ? element.naturalWidth : 0),
            {message: 'Image is loaded: ' + await image.getAttribute('src')}
        ).toBeGreaterThan(0);
    }
}

export async function expectAvifSourcesToBeRealAvifFiles(page: Page) {
    for (const avifUrl of await getAvifSources(page)) {
        expect(avifUrl).toMatch(/\.avif$/);
        const response = await page.request.get(avifUrl);
        expect(response.status(), `Status of ${avifUrl}`).toBe(200);
        const fileType = (await response.body()).subarray(4, 12).toString('latin1');
        expect(fileType, `File type of ${avifUrl}`).toBe('ftypavif');
    }
}

export async function expectBrowserToPickAvif(page: Page) {
    const avifSources = await getAvifSources(page);
    baseTest.skip(avifSources.length === 0, 'PHP GD on the server does not support AVIF');
    expect(avifSources).toHaveLength(TEST_IMAGES.length);

    for (const imageName of TEST_IMAGES) {
        const image = page.locator(`picture img[src*="/${imageName}."]`);
        const firstSource = image.locator('xpath=ancestor::picture[1]').locator('source').first();
        await expect(firstSource).toHaveAttribute('type', 'image/avif');
        await expect.poll(
            () => image.evaluate((element: HTMLImageElement) => element.complete ? element.currentSrc : ''),
            {message: `Browser picks the AVIF image for "${imageName}"`}
        ).toMatch(new RegExp(`/${imageName}(\\.(jpe?g|png))?\\.avif$`));
    }
}

export async function expectOriginalImagesAsFallback(page: Page) {
    for (const imageName of TEST_IMAGES) {
        const image = page.locator(`img[src*="/Yireo_Avif/images/test/${imageName}."]`);
        await expect(image).toHaveAttribute('src', /\.(jpg|png)$/);
        await expect(image).toHaveAttribute('alt', new RegExp(`^${imageName}\\.(jpg|png)$`));
    }
}

export function trackAvifRequests(page: Page): string[] {
    const avifRequests: string[] = [];
    page.on('request', request => {
        if (request.url().endsWith('.avif')) {
            avifRequests.push(request.url());
        }
    });

    return avifRequests;
}

export const test = baseTest.extend<{ pageErrors: string[] }>({
    pageErrors: async ({page}, use) => {
        const pageErrors: string[] = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        await use(pageErrors);
    },
});

export {expect} from '@playwright/test';

/**
 * Make the browser report that it can not decode AVIF images, as old browsers do
 */
export async function disableAvifSupport(page: Page) {
    await page.addInitScript(() => {
        const OriginalImage = window.Image;
        (window as any).Image = function () {
            const image = new OriginalImage();
            Object.defineProperty(image, 'src', {
                get: () => '',
                set: () => {
                    setTimeout(() => image.onerror && (image.onerror as any)(new Event('error')), 0);
                },
            });

            return image;
        };
    });
}
