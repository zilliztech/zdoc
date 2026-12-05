---
title: "role create | Cloud"
slug: /cli/cli/Acl-role-create
sidebar_label: "role create"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation creates a custom project role. | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role create

This operation creates a custom project role.

## Description\{#description}

Supply the policy as repeatable `--policy` shorthand or as a JSON array with `--policies-file`, but not both. The shorthand format is `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]`; actions such as `create` do not take a selection, while instance-scoped actions do.

Only project roles can be created: the API hardcodes project scope, and organization roles are read-only.

## Synopsis\{#synopsis}

```bash
zilliz acl role create
[--name <value>]
[--description <value>]
[--project-id <value>]
[--policy <value>]
[--policies-file <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    Indicates the role name. This option is required.

- **--description** (*string*) -

    Indicates the role description.

- **--project-id** (*string*) -

    Indicates the owning project. Prompts on a terminal when omitted.

- **--policy** (*array*) -

    Indicates a policy statement in `RESOURCE:ACTIONS[=SELECTION][@cluster=CLUSTER_ID]` form. Repeat the option for multiple statements. Mutually exclusive with `--policies-file`.

- **--policies-file** (*string*) -

    Indicates a JSON file containing the policy array. Use `-` to read from standard input. Mutually exclusive with `--policy`.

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
# Grant read access to a project and selected serving clusters
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" \
  --policy project_member:view \
  --policy serving_cluster:view=in01-a,in01-b \
  --policy 'serving_cluster_data:read=mydb/*@cluster=in01-abc'

# Load the policy array from JSON
zilliz acl role create --project-id proj-xxxxxxxx --name "Data Reader" --policies-file policy.json
```