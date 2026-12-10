import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import FinderTool from '@/components/tools/FinderTool';

export const metadata = cardToolMetadata('finder');

export default function FinderPage() {
  return (
    <ToolPage slug="finder">
      <FinderTool />
    </ToolPage>
  );
}
