---
title: "role describe | Cloud"
slug: /cli/cli/Acl-role-describe
sidebar_label: "role describe"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation shows a role and its policy. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role describe

This operation shows a role and its policy.

## Description\{#description}

The role is identified by its ID. Pass `--project-id` when the role is a pre-defined project role.

## Synopsis\{#synopsis}

```bash
zilliz acl role describe <ROLE_ID>
[--project-id <value>]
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
zilliz acl role describe r-xxxxxxxx
```