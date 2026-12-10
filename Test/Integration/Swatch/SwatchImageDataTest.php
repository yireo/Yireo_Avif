<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Integration\Swatch;

use Magento\ConfigurableProduct\Block\Product\View\Type\Configurable;
use Magento\Framework\App\Filesystem\DirectoryList;
use Magento\Framework\Filesystem;
use Magento\Framework\Serialize\SerializerInterface;
use Magento\Swatches\Helper\Data as SwatchesDataHelper;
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
use Yireo\NextGenImages\Plugin\AddImagesToConfigurableJsonConfig;
use Yireo\NextGenImages\Plugin\CorrectImagesInAjaxResponse;

/**
 * The swatch scripts of this module (Luma and Hyva) depend on the AVIF image data added here
 *
 * @magentoAppArea frontend
 */
class SwatchImageDataTest extends TestCase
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
            $mediaDirectory->getAbsolutePath('yireo_avif_swatch_test/goku.jpg')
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

    public function testIfAjaxMediaResponseContainsAvifImage(): void
    {
        $plugin = $this->objectManager->create(
            CorrectImagesInAjaxResponse::class,
            ['imageCollector' => $this->getImageCollector()]
        );

        $data = $plugin->afterGetProductMediaGallery(
            $this->createMock(SwatchesDataHelper::class),
            ['medium' => $this->imageUrl]
        );

        $this->assertSame($this->getAvifImage()->getUrl(), $data['medium_avif'] ?? null);
    }

    public function testIfConfigurableJsonConfigContainsAvifImage(): void
    {
        $serializer = $this->objectManager->get(SerializerInterface::class);
        $plugin = $this->objectManager->create(
            AddImagesToConfigurableJsonConfig::class,
            ['imageCollector' => $this->getImageCollector()]
        );

        $jsonConfig = $plugin->afterGetJsonConfig(
            $this->createMock(Configurable::class),
            (string)$serializer->serialize(['images' => ['42' => [['img' => $this->imageUrl]]]])
        );

        $config = $serializer->unserialize($jsonConfig);
        $this->assertIsArray($config);
        $images = $config['images']['42'][0];
        $this->assertSame($this->getAvifImage()->getUrl(), $images['img_avif'] ?? null);
    }

    private function getAvifImage(): Image
    {
        $image = $this->objectManager->get(ImageFactory::class)->createFromPath($this->imagePathOfUrl);

        return $this->objectManager->get(TargetImageFactory::class)->create($image, 'avif');
    }

    private function getImageCollector(): ImageCollector
    {
        $convertor = $this->objectManager->create(Convertor::class, ['gdEncoder' => new FakeGdEncoder()]);
        $convertorListing = $this->objectManager->create(ConvertorListing::class, ['convertors' => [$convertor]]);

        return $this->objectManager->create(ImageCollector::class, ['convertorListing' => $convertorListing]);
    }
}
