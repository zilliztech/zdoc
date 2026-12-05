---
title: "group roles | Cloud"
slug: /cli/cli/Acl-group-roles
sidebar_label: "group roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the roles assigned to a group. | Cloud"
sidebar_position: 12
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group roles

This operation lists the roles assigned to a group.

## Description\{#description}

Pass the group ID to list its roles.

## Synopsis\{#synopsis}

```bash
zilliz acl group roles <GROUP_ID>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **GROUP_ID** (*string*) -

    **[REQUIRED]**

    Indicates the group ID.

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
zilliz acl group roles g-xxxxxxxx
```