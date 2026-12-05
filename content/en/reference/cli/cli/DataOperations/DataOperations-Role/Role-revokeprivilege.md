---
title: "revoke-privilege | Cloud"
slug: /cli/cli/Role-revokeprivilege
sidebar_label: "revoke-privilege"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "This operation revokes a privilege from a role. | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# revoke-privilege

This operation revokes a privilege from a role.

<Admonition type="info" title="Notes">

This command is available for Dedicated clusters only.

</Admonition>

## Synopsis\{#synopsis}

```bash
zilliz role revoke-privilege
--role <value>
--privilege <value>
[--database <value>]
--collection <value>
[--output <json | table | text | yaml | csv>]
[--no-header]
[--query <value>]
```

## Options\{#options}

- **--role** (*string*) -

    **[REQUIRED]**

    Indicates the role name.

- **--privilege** (*string*) -

    **[REQUIRED]**

    Indicates the privilege name.

- **--database** (*string*) -

    Indicates the database name.

- **--collection** (*string*) -

    **[REQUIRED]**

    Indicates the collection name, or `*` for all collections. This option is required.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values:

    - `json`,

    - `table`,

    - `text`,

    - `yaml`,

    - `csv`.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when the output is set to `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates a JMESPath expression to filter output.

## Example\{#example}

```bash
zilliz role revoke-privilege --role my_role --collection my_col --privilege Search
```