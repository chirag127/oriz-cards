import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import ForexTool from '@/components/tools/ForexTool';

export const metadata = cardToolMetadata('forex');

export default function ForexPage() {
  return (
    <ToolPage slug="forex">
      <ForexTool />
    </ToolPage>
  );
}
