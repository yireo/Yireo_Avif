<?php
declare(strict_types=1);

namespace Yireo\Avif\Test\Integration\Config\Backend;

use Magento\Config\Model\Config\Structure;
use Magento\Config\Model\Config\Structure\Element\Field;
use Magento\Framework\Exception\ValidatorException;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Yireo\Avif\Config\Backend\IntegerRange;

/**
 * @magentoAppArea adminhtml
 */
class IntegerRangeTest extends TestCase
{
    #[DataProvider('getInvalidValues')]
    public function testIfOutOfRangeValueIsRejected(string $field, string $value): void
    {
        $this->expectException(ValidatorException::class);
        $this->getBackendModel($field, $value)->beforeSave();
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function getInvalidValues(): array
    {
        return [
            'quality level too high' => ['quality_level', '101'],
            'quality level not a number' => ['quality_level', 'abc'],
            'speed too high' => ['speed', '11'],
            'speed negative' => ['speed', '-1'],
        ];
    }

    #[DataProvider('getValidValues')]
    public function testIfValidValueIsAccepted(string $field, string $value, string $expected): void
    {
        $backendModel = $this->getBackendModel($field, $value);
        $backendModel->beforeSave();

        $this->assertSame($expected, $backendModel->getValue());
    }

    /**
     * @return array<string, array{string, string, string}>
     */
    public static function getValidValues(): array
    {
        return [
            'quality level' => ['quality_level', '100', '100'],
            'speed with spaces' => ['speed', ' 10 ', '10'],
        ];
    }

    private function getBackendModel(string $field, string $value): IntegerRange
    {
        $element = Bootstrap::getObjectManager()->get(Structure::class)
            ->getElement('yireo_avif/settings/' . $field);
        $this->assertInstanceOf(Field::class, $element);

        $backendModel = $element->getBackendModel();
        $this->assertInstanceOf(IntegerRange::class, $backendModel);
        $backendModel->setPath('yireo_avif/settings/' . $field);
        $backendModel->setValue($value);

        return $backendModel;
    }
}
