import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import CompareTool from '@/components/tools/CompareTool';
import { getPopularPairs } from '@/lib/cards/loader';

export const metadata = cardToolMetadata('compare');

export default function ComparePage() {
  const pairs = getPopularPairs();
  return (
    <ToolPage slug="compare">
      <CompareTool pairs={pairs} />
    </ToolPage>
  );
}
