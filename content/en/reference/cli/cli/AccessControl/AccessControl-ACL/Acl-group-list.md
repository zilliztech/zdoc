---
title: "group list | Cloud"
slug: /cli/cli/Acl-group-list
sidebar_label: "group list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the organization's SCIM groups. | Cloud"
sidebar_position: 10
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group list

This operation lists the organization's SCIM groups.

## Description\{#description}

Use `--name` to filter by group name.

## Synopsis\{#synopsis}

```bash
zilliz acl group list
[--name <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    Filters by group name.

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
zilliz acl group list
zilliz acl group list --name platform
```