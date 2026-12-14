import {manualRegistry} from '../registry.ts';

type PolicyRule = Readonly<{
  mode: 'automatic' | 'review_required';
  automaticKinds: readonly string[];
  maxOperations: number;
  maxPercent: number;
  requiresCompletenessEvidence: boolean;
  preservedRoots: readonly string[];
}>;

function referenceManuals() {
  return manualRegistry
    .filter((manual) => manual.kind === 'reference' && manual.presentation !== undefined)
    .sort((left, right) => left.presentation!.groupOrder - right.presentation!.groupOrder);
}

// The REST manual has no preserved landing root (its Chinese reference is
// spec-generated), so it contributes an empty preservedRoots list.
function enLandingPath(manual: ReturnType<typeof referenceManuals>[number]): string | null {
  if (manual.presentation!.referenceKind === 'restful') return null;
  const basename = manual.presentation!.landingPage.split('/').at(-1);
  return `content/en/reference/${manual.presentation!.documentIdPrefix}/${basename}`;
}

function automaticRule(preservedRoots: readonly string[]): PolicyRule {
  return Object.freeze({
    mode: 'automatic',
    automaticKinds: ['delete_target', 'remove_navigation_only', 'replace_path'],
    maxOperations: 1000,
    maxPercent: 100,
    requiresCompletenessEvidence: false,
    preservedRoots: Object.freeze([...preservedRoots].sort()),
  });
}

const REST_REVIEW_RULE: PolicyRule = Object.freeze({
  mode: 'review_required',
  automaticKinds: Object.freeze([]),
  maxOperations: 25,
  maxPercent: 10,
  requiresCompletenessEvidence: true,
  preservedRoots: Object.freeze([]),
});

function landingsReviewRule(preservedRoots: readonly string[]): PolicyRule {
  return Object.freeze({
    mode: 'review_required',
    automaticKinds: Object.freeze([]),
    maxOperations: 5,
    maxPercent: 20,
    requiresCompletenessEvidence: false,
    preservedRoots: Object.freeze([...preservedRoots].sort()),
  });
}

export function generateReconciliationPolicyJson(): string {
  // Reference manuals without a localized site (none today; Terraform P0 was
  // the last) never enter the translation/reconciliation surface, and the
  // runtime TARGET_GROUPS whitelist in
  // scripts/translation/reconciliation-policy.js validates each target's
  // groups against an exact static list — so filtered manuals must not appear
  // in this derivation at all. Each site section follows manualSites (the
  // same localizedSites predicate the runtime groups derive from): a zh-only
  // manual (Terraform, D8 defers ja) joins zh-CN-reference but not ja-JP.
  const includesSite = (manual: ReturnType<typeof referenceManuals>[number], site: 'zh-CN' | 'ja-JP'): boolean =>
    (manual.presentation!.localizedSites ?? ['zh-CN', 'ja-JP']).includes(site);
  const jaManuals = referenceManuals().filter((manual) => includesSite(manual, 'ja-JP'));
  const zhManuals = referenceManuals().filter((manual) => includesSite(manual, 'zh-CN'));
  const jaJp: Record<string, PolicyRule> = {
    guides: automaticRule([]),
  };
  const zhCnReference: Record<string, PolicyRule> = {};
  const landingRoots: string[] = [];
  for (const manual of jaManuals) {
    const root = enLandingPath(manual);
    jaJp[manual.id] = manual.presentation!.referenceKind === 'restful' ? REST_REVIEW_RULE : automaticRule(root ? [root] : []);
  }
  for (const manual of zhManuals) {
    const root = enLandingPath(manual);
    if (manual.presentation!.referenceKind === 'restful') {
      zhCnReference[manual.id] = REST_REVIEW_RULE;
    } else {
      zhCnReference[manual.id] = automaticRule(root ? [root] : []);
      if (root) landingRoots.push(root);
    }
  }
  jaJp['reference-landings'] = landingsReviewRule(landingRoots);
  zhCnReference['reference-landings'] = landingsReviewRule(landingRoots);

  const policy = {
    schemaVersion: 1,
    policyId: 'translation-reconciliation-2026-08-15-v1',
    targets: {
      'ja-JP': jaJp,
      'zh-CN-reference': zhCnReference,
    },
  };
  return `${JSON.stringify(policy, null, 2)}\n`;
}
