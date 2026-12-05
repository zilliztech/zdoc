---
title: "status | Cloud"
slug: /cli/cli/Import-status
sidebar_label: "status"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "This operation gets the status of an import job. | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

This operation gets the status of an import job.

## Synopsis\{#synopsis}

```bash
zilliz import status
--job-id <value>
[--cluster-id <value>]
[--project-id <value>]
[--region-id <value>]
[--output <value>]
[--query <value>]
[--no-header]
```

## Options\{#options}

- **--job-id** (*string*) -

    **[REQUIRED]**

    Indicates an import job ID, which is similar to `job-xxxxx`.

- **--cluster-id** (*string*) -

    Indicates the ID of the involved cluster in the specified import job, which is similar to `inxx-xxxxx`.

    If a cluster is configured using `zilliz context set`, it automatically applies if this option is left unconfigured.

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
zilliz import status --job-id job-xxxx --cluster-id in01-xxxxxxxxxxxx
```