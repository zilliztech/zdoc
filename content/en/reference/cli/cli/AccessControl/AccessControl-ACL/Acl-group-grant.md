---
title: "group grant | Cloud"
slug: /cli/cli/Acl-group-grant
sidebar_label: "group grant"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation grants a role to a group. | Cloud"
sidebar_position: 13
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group grant

This operation grants a role to a group.

## Description\{#description}

`--role` accepts a role ID (`r-...`) or an exact role name. Grant is not idempotent: granting an existing binding is rejected.

## Synopsis\{#synopsis}

```bash
zilliz acl group grant <GROUP_ID>
[--role <value>]
[--project-id <value>]
[--yes]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **GROUP_ID** (*string*) -

    **[REQUIRED]**

    Indicates the group ID.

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
zilliz acl group grant g-xxxxxxxx --role "Data Reader"
```