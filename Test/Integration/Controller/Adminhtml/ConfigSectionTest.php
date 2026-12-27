<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Integration\Controller\Adminhtml;

use Laminas\Http\Header\HeaderInterface;
use Magento\Framework\App\Request\Http as HttpRequest;
use Magento\Framework\App\Response\Http as HttpResponse;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class ConfigSectionTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        $this->resource = 'Yireo_Avif::config';
        $this->uri = 'backend/admin/system_config/edit/section/yireo_avif';
        $this->httpMethod = HttpRequest::METHOD_GET;
        $this->expectedNoAccessResponseCode = 302;
        parent::setUp();
    }

    public function testAclNoAccess(): void
    {
        parent::testAclNoAccess();

        $response = $this->getResponse();
        $this->assertInstanceOf(HttpResponse::class, $response);
        $location = $response->getHeader('Location');
        $this->assertInstanceOf(HeaderInterface::class, $location, 'Redirect location');
        $this->assertStringNotContainsString('section/yireo_avif', $location->getFieldValue());
    }

    public function testIfSectionShowsAvifSupportAndModuleVersion(): void
    {
        $this->dispatch($this->uri);

        $response = $this->getResponse();
        $this->assertInstanceOf(HttpResponse::class, $response);
        $body = (string)$response->getBody();
        $this->assertStringContainsString('AVIF support in PHP GD', $body);
        $this->assertStringContainsString('Module version', $body);
        $this->assertStringContainsString('groups[settings][fields][quality_level][value]', $body);
        $this->assertStringContainsString('groups[settings][fields][only_if_smaller][value]', $body);
    }
}
