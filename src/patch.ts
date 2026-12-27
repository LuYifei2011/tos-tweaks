export interface PatchMetadata {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: '所有应用' | '文件管理' | '桌面' | '易用性' | '系统';
  /** Baseline for the implementation, not a compatibility range. */
  readonly developedOn: `${number}.${number}.${number}`;
  /** Shared fixture stem, defaults to id. */
  readonly preview?: string;
  /** Only the simulated UI has been checked. */
  readonly fixtureOnly?: boolean;
  readonly defaultEnabled?: boolean;
}

export interface Patch extends PatchMetadata {
  start(): () => void;
}
