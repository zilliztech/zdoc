---
title: "role list | Cloud"
slug: /cli/cli/Acl-role-list
sidebar_label: "role list"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation lists the roles available in a scope. | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# role list

This operation lists the roles available in a scope.

## Description\{#description}

Use `--project-id` for project roles (prompted on a terminal when omitted) or `--type org` for organization roles. Organization roles are read-only in this CLI: they cannot be created, updated, or deleted.

## Synopsis\{#synopsis}

```bash
zilliz acl role list
[--type <value>]
[--project-id <value>]
[--page <value>]
[--page-size <value>]
[--all]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--type** (*string*) -

    Indicates the role scope: `project` or `org`.

- **--project-id** (*string*) -

    Indicates the project to list roles for.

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
# Roles in a project
zilliz acl role list --project-id proj-xxxxxxxx

# Roles in the organization
zilliz acl role list --type org
```