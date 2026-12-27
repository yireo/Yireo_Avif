<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Integration\Config;

use Magento\Store\Model\StoreManagerInterface;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\TestCase;
use Yireo\Avif\Config\Config;

class ConfigTest extends TestCase
{
    public function testDefaultValues(): void
    {
        $config = Bootstrap::getObjectManager()->create(Config::class);
        $this->assertTrue($config->enabled());
        $this->assertSame(60, $config->getQualityLevel());
        $this->assertSame(6, $config->getSpeed());
        $this->assertTrue($config->onlyIfSmaller());
    }

    /**
     * @magentoConfigFixture current_store yireo_avif/settings/enabled 0
     * @magentoConfigFixture current_store yireo_avif/settings/quality_level 85
     * @magentoConfigFixture current_store yireo_avif/settings/speed 2
     */
    public function testStoreValues(): void
    {
        $config = Bootstrap::getObjectManager()->create(Config::class);
        $this->assertFalse($config->enabled());
        $this->assertSame(85, $config->getQualityLevel());
        $this->assertSame(2, $config->getSpeed());
    }

    /**
     * @magentoDataFixture Magento/Store/_files/second_store.php
     * @magentoConfigFixture fixture_second_store_store yireo_avif/settings/enabled 0
     * @magentoConfigFixture fixture_second_store_store yireo_avif/settings/quality_level 30
     * @magentoConfigFixture fixture_second_store_store yireo_avif/settings/speed 9
     */
    public function testStoreViewHasOwnValues(): void
    {
        $storeManager = Bootstrap::getObjectManager()->get(StoreManagerInterface::class);
        $currentStore = $storeManager->getStore();
        $config = Bootstrap::getObjectManager()->create(Config::class);

        try {
            $this->assertTrue($config->enabled());
            $this->assertSame(60, $config->getQualityLevel());

            $storeManager->setCurrentStore('fixture_second_store');
            $this->assertFalse($config->enabled());
            $this->assertSame(30, $config->getQualityLevel());
            $this->assertSame(9, $config->getSpeed());
        } finally {
            $storeManager->setCurrentStore($currentStore);
        }
    }

    /**
     * @magentoConfigFixture current_store yireo_nextgenimages/settings/convert_images 0
     */
    public function testImageCreationFollowsNextGenImages(): void
    {
        $this->assertFalse(Bootstrap::getObjectManager()->create(Config::class)->allowImageCreation());
    }
}
