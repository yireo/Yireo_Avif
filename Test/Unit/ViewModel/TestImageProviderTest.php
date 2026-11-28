<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Unit\ViewModel;

use PHPUnit\Framework\TestCase;
use Yireo\Avif\ViewModel\TestImageProvider;

class TestImageProviderTest extends TestCase
{
    public function testImagesAreJpegOrPngFilesShippedWithTheModule(): void
    {
        $images = (new TestImageProvider())->getImages();

        $this->assertCount(3, $images);
        foreach ($images as $image) {
            $this->assertMatchesRegularExpression('/^images\/test\/[a-z-]+\.(jpg|png)$/', $image);
            $this->assertFileExists(dirname(__DIR__, 3) . '/view/frontend/web/' . $image);
        }
    }
}
