import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import InterestTool from '@/components/tools/InterestTool';

export const metadata = cardToolMetadata('interest');

export default function InterestPage() {
  return (
    <ToolPage slug="interest">
      <InterestTool />
    </ToolPage>
  );
}
