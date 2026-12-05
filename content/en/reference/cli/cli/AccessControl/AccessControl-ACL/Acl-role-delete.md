---
title: "role delete | Cloud"
slug: /cli/cli/Acl-role-delete
sidebar_label: "role delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation deletes a custom role. | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role delete

This operation deletes a custom role.

## Description\{#description}

The command asks for confirmation unless `--yes` is given. Organization roles cannot be deleted.

## Synopsis\{#synopsis}

```bash
zilliz acl role delete <ROLE_ID>
[--project-id <value>]
[--yes]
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

- **--yes, -y** (*boolean*) -

    Skips the confirmation prompt.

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
# Delete a role after confirmation
zilliz acl role delete r-xxxxxxxx

# Skip the confirmation prompt
zilliz acl role delete r-xxxxxxxx --yes
```