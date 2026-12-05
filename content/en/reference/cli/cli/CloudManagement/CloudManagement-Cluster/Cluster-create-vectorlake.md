---
title: "create-vectorlake | Cloud"
slug: /cli/cli/Cluster-create-vectorlake
sidebar_label: "create-vectorlake"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation creates a standalone VectorLake instance. | Cloud"
sidebar_position: 11
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create-vectorlake

This operation creates a standalone VectorLake instance.

## Description\{#description}

The instance is created in the specified project and region. Use `--session-ttl` to suspend an idle instance and the query-node limits to cap its capacity.

Use `--wait` to wait for the asynchronous creation job.

## Synopsis\{#synopsis}

```bash
zilliz cluster create-vectorlake
--project-id <value>
--region-id <value>
[--session-ttl <value>]
[--max-query-node-cu <value>]
[--max-query-node-replicas <value>]
[--api-key <value>]
[--wait]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[REQUIRED]**

    Indicates the ID of the project that owns the instance.

- **--region-id** (*string*) -

    **[REQUIRED]**

    Indicates the cloud region, for example `aws-us-east-1`.

- **--session-ttl** (*string*) -

    Indicates the auto-suspend TTL, for example `30m`, `1h`, or `90s`. The minimum is 60 seconds.

- **--max-query-node-cu** (*integer*) -

    Indicates the maximum query node CU.

- **--max-query-node-replicas** (*integer*) -

    Indicates the maximum number of query node replicas.

- **--api-key** (*string*) -

    Indicates the API key, which overrides the environment variable and the configuration file.

- **--wait** (*boolean*) -

    Waits for the asynchronous job to complete.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when the output format is `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates the JMESPath expression used to filter the output.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values are `json`, `table`, `text`, `yaml`, and `csv`.

## Example\{#example}

```bash
# Create a VectorLake instance in a project and region
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1

# Cap the query nodes and suspend after 30 minutes of inactivity
zilliz cluster create-vectorlake --project-id proj-xxxxxxxx --region-id aws-us-east-1 \
  --session-ttl 30m --max-query-node-cu 4 --max-query-node-replicas 2
```