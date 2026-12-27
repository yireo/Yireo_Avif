<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Integration\Product;

use Magento\Catalog\Block\Product\View\Gallery;
use Magento\Checkout\CustomerData\ItemInterface;
use Magento\Framework\App\Filesystem\DirectoryList;
use Magento\Framework\Filesystem;
use Magento\Framework\Serialize\SerializerInterface;
use Magento\TestFramework\Helper\Bootstrap;
use Magento\TestFramework\ObjectManager;
use PHPUnit\Framework\TestCase;
use Yireo\Avif\Convertor\Convertor;
use Yireo\Avif\Test\Integration\Stub\FakeGdEncoder;
use Yireo\NextGenImages\Convertor\ConvertorListing;
use Yireo\NextGenImages\Image\Image;
use Yireo\NextGenImages\Image\ImageCollector;
use Yireo\NextGenImages\Image\ImageFactory;
use Yireo\NextGenImages\Image\TargetImageFactory;
use Yireo\NextGenImages\Plugin\AddImagesToCustomerDataItem;
use Yireo\NextGenImages\Plugin\AddImagesToGalleryImagesJson;

/**
 * The gallery and minicart scripts of this module (Luma and Hyva) depend on the AVIF image data added here
 *
 * @magentoAppArea frontend
 */
class ProductImageDataTest extends TestCase
{
    private ObjectManager $objectManager;
    private string $imageUrl;
    private string $imagePathOfUrl;

    protected function setUp(): void
    {
        $objectManager = Bootstrap::getObjectManager();
        $this->assertInstanceOf(ObjectManager::class, $objectManager);
        $this->objectManager = $objectManager;
        $mediaDirectory = $this->objectManager->get(Filesystem::class)->getDirectoryRead(DirectoryList::MEDIA);
        $imageFactory = $this->objectManager->get(ImageFactory::class);
        $this->imageUrl = $imageFactory->createFromPath(
            $mediaDirectory->getAbsolutePath('yireo_avif_product_test/goku.jpg')
        )->getUrl();

        $this->imagePathOfUrl = $imageFactory->createFromUrl($this->imageUrl)->getPath();
        if (!is_dir(dirname($this->imagePathOfUrl))) {
            mkdir(dirname($this->imagePathOfUrl), 0777, true);
        }

        copy(dirname(__DIR__, 3) . '/view/frontend/web/images/test/goku.jpg', $this->imagePathOfUrl);
        touch($this->imagePathOfUrl, time() - 100);
    }

    protected function tearDown(): void
    {
        @unlink($this->getAvifImage()->getPath());
        @unlink($this->imagePathOfUrl);
        @rmdir(dirname($this->imagePathOfUrl));
    }

    public function testIfGalleryJsonContainsAvifImages(): void
    {
        $data = $this->getGalleryData(new FakeGdEncoder());

        foreach (['thumb', 'img', 'full'] as $imageType) {
            $this->assertSame($this->getAvifImage()->getUrl(), $data[$imageType . '_avif'] ?? null, $imageType);
            $this->assertSame($this->imageUrl, $data[$imageType], 'The original image stays available');
        }
    }

    public function testIfGalleryJsonContainsNoAvifImageThatIsNotSmaller(): void
    {
        $data = $this->getGalleryData(new FakeGdEncoder(true, true, 1.5));

        foreach (['thumb', 'img', 'full'] as $imageType) {
            $this->assertArrayNotHasKey($imageType . '_avif', $data, $imageType);
        }
    }

    /**
     * @magentoConfigFixture current_store yireo_avif/settings/enabled 0
     */
    public function testIfGalleryJsonContainsNoAvifImagesWhenDisabled(): void
    {
        $this->assertArrayNotHasKey('img_avif', $this->getGalleryData(new FakeGdEncoder()));
    }

    public function testIfMinicartItemContainsAvifImage(): void
    {
        $productImage = $this->getCartItemData(new FakeGdEncoder())['product_image'];

        $this->assertSame($this->getAvifImage()->getUrl(), $productImage['src_avif'] ?? null);
        $this->assertSame($this->imageUrl, $productImage['src']);
    }

    public function testIfMinicartItemContainsNoAvifImageThatIsNotSmaller(): void
    {
        $productImage = $this->getCartItemData(new FakeGdEncoder(true, true, 1.5))['product_image'];

        $this->assertArrayNotHasKey('src_avif', $productImage);
    }

    /**
     * @magentoConfigFixture current_store yireo_avif/settings/enabled 0
     */
    public function testIfMinicartItemContainsNoAvifImageWhenDisabled(): void
    {
        $this->assertArrayNotHasKey('src_avif', $this->getCartItemData(new FakeGdEncoder())['product_image']);
    }

    public function testIfMinicartItemWithoutImageIsKept(): void
    {
        $plugin = $this->objectManager->create(
            AddImagesToCustomerDataItem::class,
            ['imageCollector' => $this->getImageCollector(new FakeGdEncoder())]
        );

        $itemData = ['item_id' => 1, 'product_image' => ['src' => '']];
        $this->assertSame($itemData, $plugin->afterGetItemData($this->createMock(ItemInterface::class), $itemData));
    }

    /**
     * @return array<string, string>
     */
    private function getGalleryData(FakeGdEncoder $gdEncoder): array
    {
        $serializer = $this->objectManager->get(SerializerInterface::class);
        $plugin = $this->objectManager->create(
            AddImagesToGalleryImagesJson::class,
            ['imageCollector' => $this->getImageCollector($gdEncoder)]
        );

        $json = $plugin->afterGetGalleryImagesJson(
            $this->createMock(Gallery::class),
            (string)$serializer->serialize([['thumb' => $this->imageUrl, 'img' => $this->imageUrl, 'full' => $this->imageUrl]])
        );

        $data = $serializer->unserialize($json);
        $this->assertIsArray($data);

        return $data[0];
    }

    /**
     * @return array<string, mixed>
     */
    private function getCartItemData(FakeGdEncoder $gdEncoder): array
    {
        $plugin = $this->objectManager->create(
            AddImagesToCustomerDataItem::class,
            ['imageCollector' => $this->getImageCollector($gdEncoder)]
        );

        $itemData = $plugin->afterGetItemData(
            $this->createMock(ItemInterface::class),
            ['item_id' => 1, 'product_image' => ['src' => $this->imageUrl]]
        );
        $this->assertIsArray($itemData);

        return $itemData;
    }

    private function getAvifImage(): Image
    {
        $image = $this->objectManager->get(ImageFactory::class)->createFromPath($this->imagePathOfUrl);

        return $this->objectManager->get(TargetImageFactory::class)->create($image, 'avif');
    }

    private function getImageCollector(FakeGdEncoder $gdEncoder): ImageCollector
    {
        $convertor = $this->objectManager->create(Convertor::class, ['gdEncoder' => $gdEncoder]);
        $convertorListing = $this->objectManager->create(ConvertorListing::class, ['convertors' => [$convertor]]);

        return $this->objectManager->create(ImageCollector::class, ['convertorListing' => $convertorListing]);
    }
}
