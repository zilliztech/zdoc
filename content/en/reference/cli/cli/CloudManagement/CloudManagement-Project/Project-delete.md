---
title: "delete | Cloud"
slug: /cli/cli/Project-delete
sidebar_label: "delete"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation deletes an empty project. | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

This operation deletes an empty project.

## Description\{#description}

A project can only be deleted when it contains no clusters or other resources. The command asks for confirmation unless `--yes` is given.

## Synopsis\{#synopsis}

```bash
zilliz project delete
--project-id <value>
[--output <value>]
[--no-header]
[--query <value>]
[--api-key <value>]
[--wait]
[--body <value>]
[--yes]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[REQUIRED]**

    Indicates the ID of the project to delete.

- **--output, -o** (*string*) -

    Indicates the output format. Possible values are `json`, `table`, `text`, `yaml`, and `csv`.

- **--no-header** (*boolean*) -

    Indicates whether to omit the header row when the output format is `table` or `csv`.

- **--query, -q** (*string*) -

    Indicates the JMESPath expression used to filter the output.

- **--api-key** (*string*) -

    Indicates the API key, which overrides the environment variable and the configuration file.

- **--wait** (*boolean*) -

    Waits for the asynchronous job to complete.

- **--body** (*string*) -

    Indicates the raw JSON request body, or a `file://` path to one.

- **--yes, -y** (*boolean*) -

    Skips the confirmation prompt.

## Example\{#example}

```bash
# Delete a project after confirmation
zilliz project delete --project-id proj-xxxxxxxx

# Skip the confirmation prompt
zilliz project delete --project-id proj-xxxxxxxx --yes
```