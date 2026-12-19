import React from 'react';
import {render} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

// Vitest stubs CSS modules as empty objects, which would erase every class
// name; map each key to itself so the visibility contract is assertable.
vi.mock('./index.module.css', () => ({
  default: new Proxy({}, {get: (_target, key) => (typeof key === 'string' ? key : undefined)}),
}));

// The config alias resolves into @docusaurus/core sources, which are JSX in
// .js inside node_modules; a factory mock keeps that file untransformed.
vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({
    siteConfig: {
      customFields: {
        planeConfig: {
          dataPlaneKeywords: {zilliz: [], milvus: []},
          controlPlaneKeywords: {zilliz: ['customermanagedencryptionkeys'], milvus: []},
        },
      },
    },
  }),
}));

import RestSpecs from './index.js';
import {AFTER_ENDPOINT_MARKER} from './utils.js';

const paramName = (name: string) => `<span class="paramName">${name}</span>`;

const renderRequestBody = (schema: Record<string, unknown>, target = 'zilliz') => {
  const specs = {
    summary: 'Validate Storage Integration',
    description: 'Validates a storage integration.',
    parameters: [],
    requestBody: {
      content: {
        'application/json': {schema, example: {}},
      },
    },
    responses: {
      '200': {
        description: 'OK',
        content: {
          'application/json': {
            schema: {type: 'object', properties: {code: {type: 'integer'}}},
            example: {code: 0},
          },
        },
      },
    },
  };

  return render(<RestSpecs specs={specs} endpoint="/v2/storageIntegrations/validate" method="post" target={target} lang="en-US" />).container.innerHTML;
};

describe('RestSpecs schema combinators', () => {
  it('renders a single-element allOf property as the object it wraps', () => {
    const html = renderRequestBody({
      type: 'object',
      properties: {
        externalCred: {
          allOf: [{
            type: 'object',
            description: 'Component-level description.',
            properties: {
              roleArn: {type: 'string', description: 'The role ARN.'},
              clientId: {type: 'string', description: 'The client ID.'},
            },
          }],
          description: 'Provider-specific credential fields.',
        },
      },
    });

    expect(html).toContain(`${paramName('externalCred')}<span class="label">object</span>`);
    expect(html).not.toContain('<span class="label">undefined</span>');
    expect(html).toContain('Provider-specific credential fields.');
    expect(html).not.toContain('Component-level description.');
    expect(html).toContain(paramName('roleArn'));
    expect(html).toContain(paramName('clientId'));
    expect(html).not.toContain('tabPanel');
  });

  it('merges multi-part allOf properties and required lists', () => {
    const html = renderRequestBody({
      type: 'object',
      properties: {
        detail: {
          allOf: [
            {type: 'object', properties: {name: {type: 'string', description: 'Name.'}}},
            {type: 'object', properties: {region: {type: 'string', description: 'Region.'}}, required: ['region']},
          ],
          description: 'Merged detail.',
        },
      },
    });

    expect(html).toContain(paramName('name'));
    expect(html).toContain(`${paramName('region')}<span class="label">string</span><span class="required">`);
    expect(html).not.toContain(`${paramName('name')}<span class="label">string</span><span class="required">`);
  });

  it('keeps a combinator filtered down to one option visible outside any tab group', () => {
    const html = renderRequestBody({
      anyOf: [
        {type: 'object', properties: {clusterId: {type: 'string', description: 'Cluster ID.'}}},
        {type: 'object', properties: {dbName: {type: 'string', description: 'Database.'}}, 'x-include-target': ['milvus']},
      ],
    });

    expect(html).toContain('<div class="singleOptionPanel">');
    expect(html).toContain(paramName('clusterId'));
    expect(html).not.toContain(paramName('dbName'));
    expect(html).not.toContain('tabPanel');
  });

  it('nests a named single-option combinator under its parameter like a plain object', () => {
    const html = renderRequestBody({
      type: 'object',
      properties: {
        dbName: {type: 'string', description: 'Database.'},
        schema: {
          oneOf: [{type: 'object', properties: {autoID: {type: 'boolean', description: 'Auto ID.'}}}],
          description: 'The collection schema.',
        },
      },
    });

    // Its fields sit inside the same 2rem indent a plain object property gets,
    // so they read as children of the parameter rather than as its siblings.
    expect(html).toMatch(/<span class="paramName">schema<\/span><span class="label">object<\/span>[\s\S]*?<div style="margin: 0px 0px 0px 2rem;"><div class="singleOptionPanel">[\s\S]*?<span class="paramName">autoID<\/span>/);
  });

  it('still renders multi-option combinators as a radio tab group', () => {
    const html = renderRequestBody({
      oneOf: [
        {'x-tab-label': 'quick setup', type: 'object', properties: {dimension: {type: 'integer'}}},
        {'x-tab-label': 'custom setup', type: 'object', properties: {schema: {type: 'object', properties: {}}}},
      ],
    });

    expect(html).toContain('<div class="tabs"');
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html.match(/<div class="tabPanel">/g)).toHaveLength(2);
    expect(html).not.toContain('singleOptionPanel');
  });
});

describe('RestSpecs after-endpoint description split', () => {
  const baseSpecs = (description: string) => ({
    summary: 'Create Cloud Role',
    description,
    parameters: [
      {
        name: 'Authorization',
        in: 'header',
        required: true,
        example: 'Bearer {{TOKEN}}',
        description: 'The authentication token.',
        schema: {type: 'string'},
      },
    ],
    requestBody: {
      content: {
        'application/json': {
          schema: {type: 'object', properties: {roleName: {type: 'string', description: 'The role name.'}}},
        },
      },
    },
    responses: {},
  });

  const markerTail = `<details>\n<summary>Policy reference</summary>\n\n| resourceType | Privileges |\n|---|---|\n| \`project_member\` | view |\n\n</details>`;

  const renderSpecs = (description: string) =>
    render(<RestSpecs specs={baseSpecs(description)} endpoint="/v2/roles" method="post" target="zilliz" lang="en-US" />).container;

  it('renders the tail in a drawer attached below the method/endpoint header', () => {
    const container = renderSpecs(`Creates a custom Cloud ACL role.\n\n${AFTER_ENDPOINT_MARKER}\n\n${markerTail}`);
    const html = container.innerHTML;

    // The collapsed reference renders as authored, and the marker itself never leaks.
    expect(html).toContain('<summary>Policy reference</summary>');
    expect(html).toContain('<table>');
    expect(html).toContain('class="afterEndpoint"');
    // The tail's details is tagged .restTail so the scoped drawer styles (endpoint-bar
    // card family) win the site-wide .markdown details rules on specificity alone,
    // and its content is wrapped in the size-contained .restTailBody scroll surface
    // (the wide table must not inflate the joined unit's fit-content width).
    expect(html).toContain('<details class="restTail">');
    expect(html).toContain('<div class="restTailBody">');
    // The drawer lives INSIDE the endpoint wrapper and the wrapper carries the
    // joined class: the unit hugs its content, the bar's bottom corners square
    // off, and the two read as one frame.
    const endpointWrapper = container.querySelector('[class*="introEndpoint"]') as HTMLElement;
    expect(endpointWrapper.className).toContain('introEndpointJoined');
    expect(endpointWrapper.querySelector('[class*="afterEndpoint"]')).not.toBeNull();
    expect(html).not.toContain('zdoc:after-endpoint');

    // Intro block children: description, then the joined endpoint+drawer unit.
    const introBlock = container.querySelector('.introBlock') as HTMLElement;
    expect(Array.from(introBlock.children).some(block => block.className.includes('introEndpoint'))).toBe(true);
    expect(introBlock.innerHTML).toContain('Creates a custom Cloud ACL role.');

    // The second specLayout keeps its original grid flow (the tail must NOT
    // become a grid cell there — that auto-placement pushed Parameters into
    // the right column in production).
    const gridBlocks = Array.from(container.querySelectorAll('.specLayout')[1].children) as HTMLElement[];
    expect(gridBlocks.some(block => block.innerHTML.includes('<details>'))).toBe(false);
    expect(gridBlocks.findIndex(block => block.innerHTML.includes(paramName('roleName')))).toBe(2);
  });

  it('keeps the drawer toggleable natively when WAAPI is unavailable', () => {
    // jsdom has no Element.animate, so the motion effect must stand down and
    // leave the native details/summary toggle untouched.
    const container = renderSpecs(`Creates a custom Cloud ACL role.\n\n${AFTER_ENDPOINT_MARKER}\n\n${markerTail}`);
    const details = container.querySelector('details') as HTMLDetailsElement;
    const summary = container.querySelector('summary') as HTMLElement;
    expect(details.open).toBe(false);
    summary.click();
    expect(details.open).toBe(true);
  });

  it('keeps descriptions without the marker rendering exactly as before', () => {
    const container = renderSpecs('Creates a custom Cloud ACL role.');
    expect(container.innerHTML).not.toContain('<details>');
    expect(container.innerHTML).not.toContain('<table>');
    expect((container.querySelector('.introBlock') as HTMLElement).innerHTML).toContain('Creates a custom Cloud ACL role.');
  });
});

describe('RestSpecs parameter availability badges', () => {
  const AVAILABILITY_KEY = 'x-zilliz-availability';

  it('renders the Public Preview chip for PUBLIC_PREVIEW properties', () => {
    const html = renderRequestBody({
      type: 'object',
      properties: {
        fieldName: {type: 'string', description: 'The field to drop.', [AVAILABILITY_KEY]: 'PUBLIC_PREVIEW'},
        collectionName: {type: 'string', description: 'The target collection.'},
      },
    });

    expect(html).toContain('class="availabilityBadge"');
    expect(html).toContain('>Public Preview</span>');
    // The unmarked sibling stays chip-free.
    const badges = html.match(/class="availabilityBadge"/g) ?? [];
    expect(badges.length).toBe(1);
  });

  it('renders nothing for GA, unknown tiers, or missing marks', () => {
    const html = renderRequestBody({
      type: 'object',
      properties: {
        gaField: {type: 'string', [AVAILABILITY_KEY]: 'GA'},
        unknownField: {type: 'string', [AVAILABILITY_KEY]: 'SOON'},
        plainField: {type: 'string'},
      },
    });

    expect(html).not.toContain('availabilityBadge');
    expect(html).not.toContain('Public Preview');
  });

  it('localizes the chip caption for zh-CN', () => {
    const specs = {
      summary: 'Validate Storage Integration',
      description: 'Validates a storage integration.',
      parameters: [],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                fieldName: {type: 'string', [AVAILABILITY_KEY]: 'PUBLIC_PREVIEW'},
              },
            },
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    const html = render(<RestSpecs specs={specs} endpoint="/v2/storageIntegrations/validate" method="post" target="zilliz" lang="zh-CN" />).container.innerHTML;
    expect(html).toContain('class="availabilityBadge"');
    expect(html).toContain('公测版');
  });

  it('renders the chip on header/query parameters', () => {
    const specs = {
      summary: 'List Clusters',
      description: 'Lists clusters.',
      parameters: [
        {name: 'Authorization', in: 'header', required: true, schema: {type: 'string'}},
        {name: 'PreviewOnly', in: 'query', schema: {type: 'string', [AVAILABILITY_KEY]: 'PUBLIC_PREVIEW'}},
      ],
      requestBody: {
        content: {
          'application/json': {schema: {type: 'object', properties: {}}, example: {}},
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    const html = render(<RestSpecs specs={specs} endpoint="/v2/clusters" method="get" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('class="availabilityBadge"');
    expect(html).toContain('>Public Preview</span>');
  });
});

describe('RestSpecs parameter next/current channel gating', () => {
  const ENV_KEY = '__ZDOC_ENV__';
  const setChannel = (channel: string | undefined) => {
    const envWindow = window as unknown as Record<string, unknown>;
    if (channel === undefined) delete envWindow[ENV_KEY];
    else envWindow[ENV_KEY] = { RELEASE_CHANNEL: channel };
  };
  afterEach(() => setChannel(undefined));

  const renderWithProps = (properties: Record<string, unknown>, parameters: unknown[] = [], channel?: string) => {
    setChannel(channel);
    const specs = {
      summary: 'Validate Storage Integration',
      description: 'Validates a storage integration.',
      parameters,
      requestBody: {
        content: {
          'application/json': {
            schema: {type: 'object', properties},
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };
    return render(<RestSpecs specs={specs} endpoint="/v2/storageIntegrations/validate" method="post" target="zilliz" lang="en-US" />).container.innerHTML;
  };

  it('hides include-staged properties on CURRENT and shows them on NEXT', () => {
    const properties = {
      stagedField: {type: 'string', 'x-next-channel': 'include'},
      plainField: {type: 'string'},
    };

    // No runtime injection resolves to CURRENT (fail-closed) — same as SSR.
    expect(renderWithProps(properties)).not.toContain(paramName('stagedField'));
    expect(renderWithProps(properties)).toContain(paramName('plainField'));
    // An unknown channel value must behave exactly like CURRENT.
    expect(renderWithProps(properties, [], 'bogus')).not.toContain(paramName('stagedField'));

    const nextHtml = renderWithProps(properties, [], 'next');
    expect(nextHtml).toContain(paramName('stagedField'));
    expect(nextHtml).toContain(paramName('plainField'));
  });

  it('keeps exclude-staged properties on CURRENT and removes them on NEXT', () => {
    const properties = {
      retiringField: {type: 'string', 'x-next-channel': 'exclude'},
    };

    expect(renderWithProps(properties)).toContain(paramName('retiringField'));
    expect(renderWithProps(properties, [], 'next')).not.toContain(paramName('retiringField'));
    expect(renderWithProps(properties, [], 'bogus')).toContain(paramName('retiringField'));
  });

  it('gates staged request parameters through the same runtime channel', () => {
    const parameters = [
      {name: 'PlainQuery', in: 'query', schema: {type: 'string'}},
      {name: 'StagedQuery', in: 'query', schema: {type: 'string'}, 'x-next-channel': 'include'},
    ];
    const properties = {bodyField: {type: 'string'}};

    expect(renderWithProps(properties, parameters)).not.toContain(paramName('StagedQuery'));
    expect(renderWithProps(properties, parameters)).toContain(paramName('PlainQuery'));

    const nextHtml = renderWithProps(properties, parameters, 'next');
    expect(nextHtml).toContain(paramName('StagedQuery'));
  });
});

describe('RestSpecs staged field flip pairs', () => {
  const setChannel = (channel: string | undefined) => {
    const envWindow = window as unknown as Record<string, unknown>;
    if (channel === undefined) delete envWindow['__ZDOC_ENV__'];
    else envWindow['__ZDOC_ENV__'] = { RELEASE_CHANNEL: channel };
  };
  afterEach(() => setChannel(undefined));

  it('renders exactly one side of an exclude/include flip pair per channel', () => {
    setChannel('current');
    const currentHtml = renderRequestBody({
      type: 'object',
      properties: {
        cron: {type: 'string', 'x-next-channel': 'exclude'},
        daysOfWeek: {type: 'array', 'x-next-channel': 'include', items: {type: 'integer'}},
      },
    });
    expect(currentHtml).toContain(paramName('cron'));
    expect(currentHtml).not.toContain(paramName('daysOfWeek'));

    setChannel('next');
    const nextHtml = renderRequestBody({
      type: 'object',
      properties: {
        cron: {type: 'string', 'x-next-channel': 'exclude'},
        daysOfWeek: {type: 'array', 'x-next-channel': 'include', items: {type: 'integer'}},
      },
    });
    expect(nextHtml).not.toContain(paramName('cron'));
    expect(nextHtml).toContain(paramName('daysOfWeek'));
  });

  it('keeps operation-level and parameter-level marks independent', () => {
    setChannel('next');
    const specs = {
      summary: 'Refresh External Collection',
      description: 'Refreshes an external collection.',
      parameters: [
        {name: 'StagedQuery', in: 'query', schema: {type: 'string'}, 'x-next-channel': 'include'},
        {name: 'RetiredQuery', in: 'query', schema: {type: 'string'}, 'x-next-channel': 'exclude'},
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                plainField: {type: 'string'},
              },
            },
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    // Operation-level marks ride in the specs JSON untouched — the page-level
    // frontmatter gate owns them; the per-field gate only evaluates fields.
    const html = render(<RestSpecs specs={specs} endpoint="/v2/vectordb/jobs/external_collection/refresh" method="post" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain(paramName('StagedQuery'));
    expect(html).not.toContain(paramName('RetiredQuery'));
    expect(html).toContain(paramName('plainField'));
  });
});

describe('RestSpecs default-value row', () => {
  const renderWithDefault = (lang: string) => {
    const specs = {
      summary: 'Validate Storage Integration',
      description: 'Validates a storage integration.',
      parameters: [],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                pageSize: {type: 'integer', description: 'The page size.', default: 10},
                plainField: {type: 'string', description: 'No default.'},
              },
            },
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    return render(<RestSpecs specs={specs} endpoint="/v2/storageIntegrations/validate" method="post" target="zilliz" lang={lang} />).container.innerHTML;
  };

  it('renders the documented default from the OpenAPI default key with its localized label', () => {
    expect(renderWithDefault('en-US')).toContain('Default Value: ');
    expect(renderWithDefault('zh-CN')).toContain('默认值：');
    // The property without a default stays row-free; exactly one default row renders.
    const rows = renderWithDefault('en-US').match(/Default Value: /g) ?? [];
    expect(rows.length).toBe(1);
    expect(renderWithDefault('en-US')).toContain('>10</span>');
  });

  it('renders boolean defaults as text and keeps a false default row visible', () => {
    // JSX drops boolean children, so `default: true` used to render the label
    // with an empty chip, and `{defaultValue && ...}` hid `default: false`
    // rows entirely; both shapes ship in create-collection-v2 today.
    const specs = {
      summary: 'Create Collection',
      description: 'Creates a collection.',
      parameters: [],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                enableDynamicField: {type: 'boolean', description: 'Whether to enable the dynamic field feature.', default: true},
                partitionKeyIsolation: {type: 'boolean', description: 'Whether to isolate partition keys.', default: false},
                noDefaultFlag: {type: 'boolean', description: 'No default here.'},
              },
            },
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    const html = render(<RestSpecs specs={specs} endpoint="/v2/vectordb/collections/create" method="post" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('>true</span>');
    expect(html).toContain('>false</span>');
    expect(html).not.toContain('<span class="label"></span>');
    // Exactly two default rows: the boolean without a default stays row-free.
    expect((html.match(/Default Value: /g) ?? []).length).toBe(2);
  });

  it('renders array defaults as their JSON literal', () => {
    const specs = {
      summary: 'Search',
      description: 'Searches a collection.',
      parameters: [],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                outputFields: {type: 'array', items: {type: 'string', default: ['id', 'distance']}, description: 'Fields to return.'},
              },
            },
            example: {},
          },
        },
      },
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties: {code: {type: 'integer'}}},
              example: {code: 0},
            },
          },
        },
      },
    };

    const html = render(<RestSpecs specs={specs} endpoint="/v1/vector/search" method="post" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('Default Value: ');
    expect(html).toContain('["id","distance"]</span>');
    expect(html).not.toContain('[object Object]');
  });
});

describe('RestSpecs enum dropdown values', () => {
  const renderResponseEnums = (properties: Record<string, unknown>) => {
    const specs = {
      summary: 'List Cluster Version Options',
      description: 'Lists eligible Milvus major versions and channels.',
      parameters: [],
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {type: 'object', properties},
              example: {code: 0},
            },
          },
        },
      },
    };

    return render(<RestSpecs specs={specs} endpoint="/v2/clusters/versions" method="get" target="zilliz" lang="en-US" />).container;
  };

  it('renders a numeric 0 enum value as a select option', () => {
    // The list-cluster-version-options response `code` ships `enum: [0]`;
    // the markdown renderer's falsy collapse used to empty this select.
    const container = renderResponseEnums({
      code: {type: 'integer', format: 'int32', enum: [0], description: 'The response code.'},
    });

    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).not.toBeNull();
    const options = Array.from(select.querySelectorAll('option'));
    expect(options).toHaveLength(1);
    expect(options[0].value).toBe('0\n');
    expect(options[0].textContent).toBe('0\n');
    // The numeric value is selected like any string enum; the trailing
    // newline rides the shared markdown pipeline (pinned by the sibling test).
    expect(select.value).toBe('0\n');
  });

  it('keeps string enum values rendering as before', () => {
    const container = renderResponseEnums({
      channel: {type: 'string', enum: ['GA', 'PUBLIC_PREVIEW'], description: 'The channel.'},
    });

    const options = Array.from((container.querySelector('select') as HTMLSelectElement).querySelectorAll('option'));
    expect(options.map(option => option.value)).toEqual(['GA\n', 'PUBLIC_PREVIEW\n']);
    expect(options.map(option => option.textContent)).toEqual(['GA\n', 'PUBLIC_PREVIEW\n']);
  });
});

describe('RestSpecs op-level request examples', () => {
  const baseSpecs = {
    summary: 'List Cluster Version Options',
    description: 'Lists eligible Milvus major versions and channels.',
    parameters: [
      {name: 'Authorization', in: 'header', required: true, schema: {type: 'string'}, example: 'Bearer {{TOKEN}}'},
      {name: 'regionId', in: 'query', required: false, schema: {type: 'string'}, example: 'gcp-us-west1'},
      {name: 'backupId', in: 'query', required: false, schema: {type: 'string'}, example: 'backup-example'},
    ],
    responses: {
      '200': {
        description: 'OK',
        content: {
          'application/json': {
            schema: {type: 'object', properties: {code: {type: 'integer'}}},
            examples: {'1': {summary: 'success', value: {code: 0}}},
          },
        },
      },
    },
  };

  it('renders tabbed curl samples from x-request-examples on a body-less GET', () => {
    const specs = {
      ...baseSpecs,
      'x-request-examples': [
        {summary: 'New cluster (regionId)', query: 'regionId=${REGION_ID}', exports: {REGION_ID: 'gcp-us-west1'}},
        {summary: 'Restore (backupId)', query: 'backupId=${BACKUP_ID}', exports: {BACKUP_ID: 'backup0_xxxxxxxxxxxxxxx'}},
      ],
    };
    const html = render(<RestSpecs specs={specs} endpoint="/v2/clusters/versions" method="get" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('NEW CLUSTER (REGIONID)');
    expect(html).toContain('RESTORE (BACKUPID)');
    expect(html).toContain('export REGION_ID="gcp-us-west1"');
    expect(html).toContain('export BACKUP_ID="backup0_xxxxxxxxxxxxxxx"');
    expect(html).toContain('/v2/clusters/versions?regionId=${REGION_ID}');
    expect(html).toContain('/v2/clusters/versions?backupId=${BACKUP_ID}');
    // the Authorization header example rides every sample
    expect(html).toContain('Authorization: Bearer ${TOKEN}');
  });

  it('falls back to a single curl without a query string when no x-request-examples exist', () => {
    const html = render(<RestSpecs specs={baseSpecs} endpoint="/v2/clusters/versions" method="get" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('curl --request GET');
    expect(html).not.toContain('regionId=');
    expect(html).not.toContain('NEW CLUSTER (REGIONID)');
  });
});

// CD-69/CD-70: a control-plane operation must render the management-plane
// endpoint block, the YOUR_API_KEY placeholder, and no data-plane
// Request-Timeout header, while an equivalent data-plane operation keeps them.
describe('RestSpecs control-plane curl shape', () => {
  const cmekSpecs = {
    summary: 'List Customer Managed Encryption Keys',
    description: 'Lists accessible key configurations in a project.',
    parameters: [
      {name: 'Authorization', in: 'header', required: true, schema: {type: 'string'}, example: 'Bearer {{TOKEN}}'},
      {name: 'projectId', in: 'query', required: true, schema: {type: 'string'}, example: '${PROJECT_ID}'},
    ],
    responses: {
      '200': {
        description: 'OK',
        content: {
          'application/json': {
            schema: {type: 'object', properties: {code: {type: 'integer'}}},
            examples: {'1': {summary: 'success', value: {code: 0}}},
          },
        },
      },
    },
  };

  it('renders BASE_URL, YOUR_API_KEY, and no Request-Timeout on a control-plane GET', () => {
    const html = render(<RestSpecs specs={cmekSpecs} endpoint="/v2/customerManagedEncryptionKeys" method="get" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('https://api.cloud.zilliz.com');
    expect(html).toContain('export BASE_URL="https://api.cloud.zilliz.com"');
    expect(html).toContain('export TOKEN="YOUR_API_KEY"');
    expect(html).toContain('--url "${BASE_URL}/v2/customerManagedEncryptionKeys?projectId=${PROJECT_ID}"');
    expect(html).toContain('Authorization: Bearer ${TOKEN}');
    expect(html).toContain('Content-Type: application/json');
    expect(html).not.toContain('Request-Timeout');
    expect(html).not.toContain('CLUSTER_ENDPOINT');
    expect(html).not.toContain('db_admin');
  });

  it('hides parameters and response fields whose x-include-langs excludes the page language', () => {
    const specs = {
      summary: 'List Member Roles',
      description: 'List ACL roles directly assigned to an organization member.',
      parameters: [
        {name: 'user_id', in: 'path', required: true, schema: {type: 'string'}, description: 'Member ID.'},
        {
          name: 'includeInherited',
          in: 'query',
          schema: {type: 'boolean'},
          description: 'Include group-inherited roles.',
          'x-include-langs': ['en-US', 'ja-JP'],
        },
      ],
      responses: {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: {
                    type: 'object',
                    properties: {
                      orgRoles: {type: 'array', description: 'Direct org roles.', items: {type: 'string'}},
                      orgRolesFromGroups: {
                        type: 'array',
                        description: 'Org roles inherited through groups.',
                        items: {type: 'string'},
                        'x-include-langs': ['en-US', 'ja-JP'],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    const english = render(<RestSpecs specs={specs} endpoint="/v2/members/{user_id}/roles" method="get" target="zilliz" lang="en-US" />).container.innerHTML;
    const chinese = render(<RestSpecs specs={specs} endpoint="/v2/members/{user_id}/roles" method="get" target="zilliz" lang="zh-CN" />).container.innerHTML;

    expect(english).toContain(paramName('includeInherited'));
    expect(english).toContain(paramName('orgRolesFromGroups'));
    expect(chinese).toContain(paramName('user_id'));
    expect(chinese).toContain(paramName('orgRoles'));
    expect(chinese).not.toContain(paramName('includeInherited'));
    expect(chinese).not.toContain(paramName('orgRolesFromGroups'));
  });

  it('keeps the cluster endpoint, db_admin token, and Request-Timeout on a data-plane GET', () => {
    const html = render(<RestSpecs specs={cmekSpecs} endpoint="/v2/vectordb/entities/search" method="post" target="zilliz" lang="en-US" />).container.innerHTML;
    expect(html).toContain('export CLUSTER_ENDPOINT=""');
    expect(html).toContain('export TOKEN="db_admin:xxxxxxxxxxxxx"');
    expect(html).toContain('Request-Timeout: 5');
  });
});
