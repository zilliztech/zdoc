---
title: "group members | Cloud"
slug: /cli/cli/Acl-group-members
sidebar_label: "group members"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the members of a group. | Cloud"
sidebar_position: 11
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# group members

This operation lists the members of a group.

## Description\{#description}

Pass the group ID to list its members.

## Synopsis\{#synopsis}

```bash
zilliz acl group members <GROUP_ID>
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **GROUP_ID** (*string*) -

    **[REQUIRED]**

    Indicates the group ID.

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
zilliz acl group members g-xxxxxxxx --all
```