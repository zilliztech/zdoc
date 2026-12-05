---
title: "member roles | Cloud"
slug: /cli/cli/Acl-member-roles
sidebar_label: "member roles"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the roles assigned to a member. | Cloud"
sidebar_position: 7
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# member roles

This operation lists the roles assigned to a member.

## Description\{#description}

The member can be an email address or a user ID (`usr-...`).

## Synopsis\{#synopsis}

```bash
zilliz acl member roles <MEMBER>
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **MEMBER** (*string*) -

    **[REQUIRED]**

    Indicates the member, as an email address or a user ID (`usr-...`).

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
zilliz acl member roles user@example.com
```