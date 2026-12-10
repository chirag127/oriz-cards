import { cardToolMetadata, ToolPage } from '@/components/shell/ToolPage';
import RewardsTool from '@/components/tools/RewardsTool';

export const metadata = cardToolMetadata('rewards');

export default function RewardsPage() {
  return (
    <ToolPage slug="rewards">
      <RewardsTool />
    </ToolPage>
  );
}
