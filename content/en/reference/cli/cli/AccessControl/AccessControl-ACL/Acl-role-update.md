---
title: "role update | Cloud"
slug: /cli/cli/Acl-role-update
sidebar_label: "role update"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation updates a custom role. | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role update

This operation updates a custom role.

## Description\{#description}

Pass at least one of `--name`, `--description`, `--policy`, or `--policies-file`. Policy flags replace the existing statements.

Organization roles are read-only; the command warns when the target is an organization role.

## Synopsis\{#synopsis}

```bash
zilliz acl role update <ROLE_ID>
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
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

- **--name** (*string*) -

    Indicates the new role name.

- **--description** (*string*) -

    Indicates the new role description.

- **--project-id** (*string*) -

    Indicates the project boundary assertion.

- **--policy** (*array*) -

    Indicates a replacement policy statement in `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` form. Repeat for multiple statements.

- **--policies-file** (*string*) -

    Indicates a JSON file containing the replacement policy array. Use `-` to read from standard input.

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
# Rename a role and replace its policy
zilliz acl role update r-xxxxxxxx --name "Project Reader" --policy project_member:view
```