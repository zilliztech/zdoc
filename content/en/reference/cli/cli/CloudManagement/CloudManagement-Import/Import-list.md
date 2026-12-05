---
title: "list | Cloud"
slug: /cli/cli/Import-list
sidebar_label: "list"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "This operation lists import jobs for a cluster. | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

This operation lists import jobs for a cluster.

## Synopsis\{#synopsis}

```bash
zilliz import list
[--cluster-id <value>]
[--page-size <value>]
[--page <size>]
[--database <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## Options\{#options}

- **--cluster-id** (*string*) -

    Indicates a cluster ID, which is similar to `inxx-xxxxx`.

    If a cluster is configured using `zilliz context set`, it automatically applies if this option is left unconfigured.

- **--page-size** (*integer*) -

    Indicates the number of items per page. The value defaults to **10**.

- **--page** (*integer*) -

    Indicates the current page number. The value defaults to **1**.

- **--database** (*string*) -

    Indicates the name of a database in the specified cluster.

    If a database is configured using `zilliz context set`, it automatically applies if this option is left unconfigured.

- **--project-id** (*string*) -

    Indicates the project ID. Use it with `--region-id` as an alternative to `--cluster-id`.

- **--region-id** (*string*) -

    Indicates the region ID. Use it with `--project-id` as an alternative to `--cluster-id`.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values:

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when output is set to `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates a JMESPath expression to filter output.

## Example\{#example}

```bash
zilliz import list --cluster-id in01-xxxxxxxxxxxx
```