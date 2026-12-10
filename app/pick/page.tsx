import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import PickTool from '@/components/tools/PickTool';

export const metadata = cardToolMetadata('pick');

export default function PickPage() {
  return (
    <ToolPage slug="pick">
      <PickTool />
    </ToolPage>
  );
}
