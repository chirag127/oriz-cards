import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import StatementTool from '@/components/tools/StatementTool';

export const metadata = cardToolMetadata('statement');

export default function StatementPage() {
  return (
    <ToolPage slug="statement">
      <StatementTool />
    </ToolPage>
  );
}
