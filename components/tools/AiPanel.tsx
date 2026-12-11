'use client';

import { AiAssist, privacyFor, useAiSettings } from '@chirag127/ai-settings';
import { AI_THIRD_PARTY_NOTICE, type Privacy } from '@chirag127/oz-ai';
import { SparklesIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Textarea } from '@/components/ui/fields';
import { type AiFeatureId, aiFeature, getAiClient, getAiSettingsStore } from '@/lib/ai';
import { YMYL_DISCLAIMER } from '@/lib/site';

interface AiPanelProps {
  readonly title: string;
  /** Which AI feature this is (see `AI_FEATURES`). Sets the privacy floor; the user can only make it stricter. */
  readonly feature: AiFeatureId;
  /** System instruction. For money tools it must only ask to explain the given numbers. */
  readonly instruction: string;
  /** The computed numbers (or text) the AI may explain. Built by the tool, not typed by the user. */
  readonly context: string;
  readonly label: string;
}

const PRIVACY_NOTICE: Record<Privacy, string> = {
  any: AI_THIRD_PARTY_NOTICE,
  'no-log':
    'Private mode: this helper skips AI services that may log prompts. It uses only on-device AI or services that do not keep your prompts.',
  local: 'Local only: this helper runs only with on-device AI and never sends your data to a cloud service.',
};

/**
 * Optional AI explainer. It only explains numbers the tool already computed, never picks a card for the
 * user, and shows the not-advice disclaimer. No ads render in this panel.
 */
export function AiPanel({ title, feature, instruction, context, label }: AiPanelProps) {
  const id = useId();
  const [answer, setAnswer] = useState('');
  const settings = useAiSettings(getAiSettingsStore());
  const info = aiFeature(feature);
  const privacy = privacyFor(settings, info.id, info.floor);

  return (
    <div className="space-y-2 rounded-lg border border-dashed p-4" data-testid="ai-panel">
      <div className="flex items-center gap-2">
        <SparklesIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium" id={`${id}-title`}>
          {title}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <AiAssist
          client={getAiClient()}
          instruction={`${instruction} Explain only the numbers given. Do not recommend a product, do not give financial advice, and do not invent fees or rates.`}
          value={context}
          label={label}
          disabled={!context.trim()}
          onFill={setAnswer}
          privacy={privacy}
        />
        <a
          href="https://oriz.in/settings/"
          className="text-xs text-muted-foreground underline hover:text-foreground"
        >
          AI settings
        </a>
      </div>
      {answer && (
        <Textarea
          aria-labelledby={`${id}-title`}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={6}
          className="font-sans"
        />
      )}
      <p className="text-xs text-muted-foreground" data-testid="ai-privacy">
        {PRIVACY_NOTICE[privacy]} {YMYL_DISCLAIMER}
      </p>
    </div>
  );
}
