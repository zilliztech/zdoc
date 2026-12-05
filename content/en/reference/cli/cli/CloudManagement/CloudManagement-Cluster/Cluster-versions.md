---
title: "versions | Cloud"
slug: /cli/cli/Cluster-versions
sidebar_label: "versions"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the Milvus versions available for a region or a backup. | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# versions

This operation lists the Milvus versions available for a region or a backup.

## Description\{#description}

Pass `--region-id` to list the versions available for new clusters in that region, or `--backup-id` to list the versions a backup can be restored to in its source region. Exactly one of the two is required.

## Synopsis\{#synopsis}

```bash
zilliz cluster versions
[--region-id <value>]
[--backup-id <value>]
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
```

## Options\{#options}

- **--region-id** (*string*) -

    Indicates the target region ID, for example `aws-us-west-2`. Required unless `--backup-id` is given.

- **--backup-id** (*string*) -

    Indicates the backup ID. Lists the versions available for restoring this backup in its source region.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values are `json`, `table`, `text`, `yaml`, and `csv`.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when the output format is `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates the JMESPath expression used to filter the output.

- **--api-key** (*string*) -

    Indicates the API key, which overrides the environment variable and the configuration file.

- **--wait** (*boolean*) -

    Waits for the asynchronous job to complete.

- **--body** (*string*) -

    Indicates the raw JSON request body, or a `file://` path to one.

## Example\{#example}

```bash
# Versions available in a region
zilliz cluster versions --region-id aws-us-east-1

# Versions a backup can be restored to
zilliz cluster versions --backup-id backup-xxxxxxxx
```