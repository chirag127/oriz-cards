import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import FeeWaiverTool from '@/components/tools/FeeWaiverTool';

export const metadata = cardToolMetadata('fee-waiver');

export default function FeeWaiverPage() {
  return (
    <ToolPage slug="fee-waiver">
      <FeeWaiverTool />
    </ToolPage>
  );
}
