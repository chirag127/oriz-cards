import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import LoungeTool from '@/components/tools/LoungeTool';

export const metadata = cardToolMetadata('lounge');

export default function LoungePage() {
  return (
    <ToolPage slug="lounge">
      <LoungeTool />
    </ToolPage>
  );
}
