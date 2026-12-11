'use client';

import { UploadIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Stat } from '@/components/cards/bits';
import { AiPanel } from '@/components/tools/AiPanel';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/primitives';
import { CATEGORY_LABEL } from '@/lib/cards/engine';
import { inr } from '@/lib/cards/format';
import {
  parseStatementCsv,
  SAMPLE_STATEMENT_CSV,
  type StatementSummary,
  summarizeRows,
} from '@/lib/cards/statement';
import { SPEND_CATEGORIES, type SpendCategory } from '@/lib/cards/types';

const MAX_BYTES = 5 * 1024 * 1024;

export default function StatementTool() {
  const [summary, setSummary] = useState<StatementSummary | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const load = (text: string, name: string) => {
    const s = parseStatementCsv(text);
    if (s.rows.length === 0) {
      setError('No spend rows found. The file needs a description column and an amount or debit column.');
      setSummary(null);
      return;
    }
    setError('');
    setFileName(name);
    setSummary(s);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'text/csv': ['.csv'], 'text/plain': ['.txt'] },
    maxFiles: 1,
    maxSize: MAX_BYTES,
    onDropRejected: () => setError('Drop one CSV file under 5 MB.'),
    onDropAccepted: async (files) => {
      const file = files[0];
      if (file) load(await file.text(), file.name);
    },
  });

  const recategorize = (index: number, category: SpendCategory) => {
    if (!summary) return;
    const rows = summary.rows.map((r) => (r.index === index ? { ...r, category, unmatched: false } : r));
    setSummary(summarizeRows(rows, summary.skippedCredits));
  };

  const pickQuery = summary
    ? SPEND_CATEGORIES.filter((c) => (summary.monthly[c] ?? 0) > 0)
        .map((c) => `${c}=${summary.monthly[c]}`)
        .join('&')
    : '';
  const unmatched = summary?.rows.filter((r) => r.unmatched) ?? [];

  return (
    <div className="space-y-5">
      <div
        {...getRootProps({
          className:
            'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-center hover:bg-muted/50',
        })}
      >
        <input {...getInputProps({ 'aria-label': 'Statement CSV file' })} data-testid="statement-input" />
        <UploadIcon className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium">
          {isDragActive ? 'Drop the CSV here' : 'Drop a card or bank statement CSV, or click to pick one'}
        </p>
        <p className="text-xs text-muted-foreground">The file is read in this tab. Nothing is uploaded.</p>
      </div>
      <Button variant="outline" onClick={() => load(SAMPLE_STATEMENT_CSV, 'sample.csv')}>
        Load sample statement
      </Button>
      {error && <Alert variant="destructive">{error}</Alert>}

      {summary && (
        <>
          <p className="text-sm text-muted-foreground" data-testid="statement-meta">
            {fileName}: {summary.rows.length} spend rows over {summary.months} month(s);{' '}
            {summary.skippedCredits} credit or payment rows skipped; {summary.unmatchedCount} rows matched no
            rule.
          </p>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Total spend" value={inr(summary.totalSpend)} testId="statement-total" />
            {SPEND_CATEGORIES.filter((c) => summary.byCategory[c] > 0)
              .sort((a, b) => summary.byCategory[b] - summary.byCategory[a])
              .slice(0, 3)
              .map((c) => (
                <Stat key={c} label={CATEGORY_LABEL[c]} value={inr(summary.byCategory[c])} />
              ))}
          </div>
          <Link className="inline-block text-sm font-medium underline" href={`/pick/?${pickQuery}`}>
            Find best cards for this spend
          </Link>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[36rem] text-sm" data-testid="statement-table">
              <caption className="sr-only">Categorized statement rows</caption>
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th scope="col" className="p-2">
                    Date
                  </th>
                  <th scope="col" className="p-2">
                    Description
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Amount
                  </th>
                  <th scope="col" className="p-2">
                    Category
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.rows.slice(0, 500).map((r) => (
                  <tr key={r.index} className="border-b last:border-b-0">
                    <td className="p-2 whitespace-nowrap">{r.date}</td>
                    <td className="p-2">{r.description}</td>
                    <td className="p-2 text-right">{inr(r.amount)}</td>
                    <td className="p-2">
                      <select
                        aria-label={`Category for ${r.description}`}
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        value={r.category}
                        onChange={(e) => recategorize(r.index, e.target.value as SpendCategory)}
                      >
                        {SPEND_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_LABEL[c]}
                          </option>
                        ))}
                      </select>
                      {r.unmatched && <span className="ml-1 text-xs text-muted-foreground">(no rule)</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {unmatched.length > 0 && (
            <AiPanel
              feature="cards.statement"
              title="Suggest categories for unmatched rows (on-device AI only)"
              instruction={`For each line, reply "description => category" using one of: ${SPEND_CATEGORIES.join(', ')}.`}
              context={unmatched
                .slice(0, 30)
                .map((r) => r.description)
                .join('\n')}
              label="Suggest"
            />
          )}
        </>
      )}
    </div>
  );
}
