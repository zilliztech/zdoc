import {describe, expect, it} from 'vitest';
import {getManualReferenceNavigation, referenceNavLeafIsNextChannel} from './manualReferenceNavigation';

describe('getManualReferenceNavigation', () => {
  it('returns the English reference labels, back routes, and target order on CURRENT (default)', () => {
    const navigation = getManualReferenceNavigation('en');

    expect(navigation.clientLibrariesLabel).toBe('Client Libraries');
    expect(navigation.toolsLabel).toBe('Tools');
    expect(navigation.installSdksLabel).toBe('Install SDKs');
    expect(navigation.installSdksHref).toBe('/docs/install-sdks');
    expect(navigation.toolsHref).toBe('/docs/agents-and-prompts');
    // The terraform manual's landing page is gated to NEXT, so the CURRENT
    // default (fail closed) must not offer a dead entry.
    // cloud-sdk joins NEXT-gated like terraform (whole-manual gate), so the
    // CURRENT default list omits it; the navOrder shift lands CLI before C++
    // on the shared navOrder-6 tie (registry order is the tiebreaker).
    expect(navigation.targets.map(target => [target.kind, target.label])).toEqual([
      ['python', 'Python SDK'],
      ['java', 'Java SDK'],
      ['nodejs', 'Node.js SDK'],
      ['go', 'Go SDK'],
      ['cli', 'CLI'],
      ['cpp', 'C++ SDK'],
      ['rust', 'Rust SDK'],
      ['restful', 'REST API'],
    ]);
    expect(navigation.targets.find(target => target.kind === 'nodejs')).toMatchObject({
      landingHref: '/reference/nodejs',
      hrefPrefixes: ['/reference/nodejs', '/reference/node'],
    });
    expect(navigation.targets.find(target => target.kind === 'cli')).toMatchObject({
      landingHref: '/reference/cli',
      hrefPrefixes: ['/reference/cli'],
    });
    expect(navigation.entryRedirects).toEqual({
      '/reference/cli/overview': '/reference/cli/cli/overview',
    });
  });

  it('keeps the NEXT-gated terraform entry on NEXT deployments', () => {
    const navigation = getManualReferenceNavigation('en', 'next');

    const terraform = navigation.targets.find(target => target.kind === 'terraform');
    expect(terraform).toMatchObject({
      label: 'Terraform Provider',
      landingHref: '/reference/terraform',
      hrefPrefixes: ['/reference/terraform'],
      landingChannel: 'next',
    });
    expect(navigation.targets.map(target => target.kind)).toContain('restful');
  });

  it('fails closed for unknown or missing channel values', () => {
    for (const channel of [undefined, '', 'CURRENT', 'retire-in-next', 'bogus']) {
      expect(getManualReferenceNavigation('en', channel).targets.map(target => target.kind))
        .not.toContain('terraform');
    }
  });

  it('uses the English adapter for the Japanese site integration', () => {
    const navigation = getManualReferenceNavigation('en');

    expect(navigation.clientLibrariesLabel).toBe('Client Libraries');
    expect(navigation.targets.map(target => target.label)).toContain('Node.js SDK');
  });

  it('returns Chinese labels, shared back routes, and the zh-published target order', () => {
    const navigation = getManualReferenceNavigation('zh-CN');

    expect(navigation.clientLibrariesLabel).toBe('客户端参考');
    expect(navigation.toolsLabel).toBe('工具');
    expect(navigation.installSdksLabel).toBe('安装 SDK');
    expect(navigation.installSdksHref).toBe('/docs/install-sdks');
    expect(navigation.toolsHref).toBe('/docs/agents-and-prompts');
    expect(navigation.targets.map(target => [target.kind, target.label])).toEqual([
      ['python', 'Python SDK'],
      ['java', 'Java SDK'],
      ['nodejs', 'Node.js SDK'],
      ['go', 'Go SDK'],
      ['cli', 'Zilliz CLI'],
      ['cpp', 'C++ SDK'],
      ['rust', 'Rust SDK'],
      ['restful', 'RESTful API'],
    ]);
    expect(navigation.entryRedirects).toEqual({
      '/reference/cli/overview': '/reference/cli/cli/overview',
    });
  });

  it('returns immutable adapters', () => {
    const navigation = getManualReferenceNavigation('en');

    expect(Object.isFrozen(navigation)).toBe(true);
    expect(Object.isFrozen(navigation.targets)).toBe(true);
    expect(Object.isFrozen(navigation.targets[0])).toBe(true);
    expect(Object.isFrozen(navigation.targets[0].hrefPrefixes)).toBe(true);
    expect(Object.isFrozen(navigation.entryRedirects)).toBe(true);
  });
});

describe('referenceNavLeafIsNextChannel', () => {
  it('flags the terraform leaf as a dead link on CURRENT deployments', () => {
    expect(referenceNavLeafIsNextChannel({prefix: '/reference/terraform'}, 'current')).toBe(true);
    expect(referenceNavLeafIsNextChannel({href: '/reference/terraform/'}, undefined)).toBe(true);
  });

  it('keeps the leaf on NEXT deployments and unknown prefixes', () => {
    expect(referenceNavLeafIsNextChannel({prefix: '/reference/terraform'}, 'next')).toBe(false);
    expect(referenceNavLeafIsNextChannel({prefix: '/reference/restful'}, 'current')).toBe(false);
    expect(referenceNavLeafIsNextChannel({prefix: '/reference/node'}, 'current')).toBe(false);
    expect(referenceNavLeafIsNextChannel({prefix: '/docs'}, 'current')).toBe(false);
    expect(referenceNavLeafIsNextChannel({}, 'current')).toBe(false);
  });
});
