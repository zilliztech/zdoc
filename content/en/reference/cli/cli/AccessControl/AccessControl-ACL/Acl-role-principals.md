---
title: "role principals | Cloud"
slug: /cli/cli/Acl-role-principals
sidebar_label: "role principals"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the principals bound to a role. | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role principals

This operation lists the principals bound to a role.

## Description\{#description}

The response carries each principal as a single `principalId` value.

## Synopsis\{#synopsis}

```bash
zilliz acl role principals <ROLE_ID>
[--project-id <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **ROLE_ID** (*string*) -

    **[REQUIRED]**

    Indicates the role ID.

- **--project-id** (*string*) -

    Indicates the project boundary for a pre-defined project role.

- **--page** (*integer*) -

    Indicates the page number.

- **--page-size** (*integer*) -

    Indicates the number of items per page (maximum 100).

- **--all, -a** (*boolean*) -

    Fetches all pages of results.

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
zilliz acl role principals r-xxxxxxxx --all
```