export interface Table {
  headers: string[];
  rows: string[][];
}
export interface KeyBreakdown {
  key: string[];
  left: number;
  right: number;
  inner: number;
  extra: number;
}
export interface JoinReport {
  leftRows: number;
  rightRows: number;
  missingLeft: number;
  missingRight: number;
  duplicateLeft: number;
  duplicateRight: number;
  relationship: 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';
  matchedKeys: number;
  leftOnly: number;
  rightOnly: number;
  extra: number;
  totals: {inner: number; left: number; right: number; full: number};
  keys: KeyBreakdown[];
}
export function parseCSV(source: string): Table;
export function analyze(left: Table, right: Table, leftKeys: string[], rightKeys: string[]): JoinReport;
