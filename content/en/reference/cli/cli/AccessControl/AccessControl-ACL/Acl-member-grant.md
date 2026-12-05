---
title: "member grant | Cloud"
slug: /cli/cli/Acl-member-grant
sidebar_label: "member grant"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation grants a role to a member. | Cloud"
sidebar_position: 8
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member grant

This operation grants a role to a member.

## Description\{#description}

`--role` accepts a role ID (`r-...`) or an exact role name. Granting a project role by name needs `--project-id` (prompted on a terminal); an organization role by name does not.

Grant is not idempotent: granting an existing binding is rejected.

## Synopsis\{#synopsis}

```bash
zilliz acl member grant <MEMBER>
[--role <value>]
[--project-id <value>]
[--yes]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **MEMBER** (*string*) -

    **[REQUIRED]**

    Indicates the member, as an email address or a user ID (`usr-...`).

- **--role** (*string*) -

    Indicates the role ID or exact role name. This option is required.

- **--project-id** (*string*) -

    Indicates the target project.

- **--yes, -y** (*boolean*) -

    Skips the confirmation prompt.

- **--api-key** (*string*) -

    Indicates the API key, which overrides the environment variable and the configuration file.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when the output format is `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates the JMESPath expression used to filter the output.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values are `json`, `table`, `text`, `yaml`, and `csv`.

## Example\{#example}

```bash
zilliz acl member grant user@example.com --role "Data Reader"
zilliz acl member grant usr-xxxxxxxx --role r-xxxxxxxx --project-id proj-xxxxxxxx
```