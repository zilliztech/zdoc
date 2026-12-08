export type GeneratedDocument = Readonly<{
  path: string;
  contents: string;
}>;

export type PublicationSourceIdentity = Readonly<{
  type: string;
  [key: string]: string;
}>;

export type PublicationContext = Readonly<{
  site: 'en' | 'zh-CN';
  manual: string;
  // Publication-relative output directory (for example
  // `content/zh-CN/guides/tutorials`), used by validators that scan the
  // staged tree for this manual only.
  outputDir: string;
  publicationRoot: string;
  baselineCommit: string;
  sourceIdentity: PublicationSourceIdentity;
}>;

export interface PublicationAdapter {
  id: string;
  transformDocument(document: GeneratedDocument, context: PublicationContext): GeneratedDocument;
  validatePublication(root: string, context: PublicationContext): Promise<void>;
}
