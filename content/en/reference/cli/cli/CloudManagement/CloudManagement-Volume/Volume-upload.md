---
title: "upload | Cloud"
slug: /cli/cli/Volume-upload
sidebar_label: "upload"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation uploads a local file or directory into a volume. | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# upload

This operation uploads a local file or directory into a volume.

## Description\{#description}

Files are uploaded under the volume root, or under `--path` when it is given. Large files are uploaded in multipart parts; `--part-size` sets the part size in MiB.

The `--policy` option controls what happens when a file already exists at the target: `overwrite`, `skip-if-exists`, `skip-if-same-size`, or `size-and-mtime`.

## Synopsis\{#synopsis}

```bash
zilliz volume upload
--name <value>
--source <value>
[--path <value>]
[--concurrency <value>]
[--part-size <value>]
[--policy <value>]
[--max-retries <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## Options\{#options}

- **--name** (*string*) -

    **[REQUIRED]**

    Indicates the volume name.

- **--source** (*string*) -

    **[REQUIRED]**

    Indicates the local file or directory to upload.

- **--path** (*string*) -

    Indicates the directory inside the volume. Defaults to the volume root.

- **--concurrency** (*integer*) -

    Indicates the number of concurrent upload requests.

- **--part-size** (*integer*) -

    Indicates the multipart part size in MiB, from 5 to 5120. By default the size is chosen automatically.

- **--policy** (*string*) -

    Indicates how to handle files that already exist: `overwrite`, `skip-if-exists`, `skip-if-same-size`, or `size-and-mtime`.

- **--max-retries** (*integer*) -

    Indicates the number of retries for a failed storage request.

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
# Upload a directory to the volume root
zilliz volume upload --name my-volume --source ./data

# Upload into a subdirectory and skip files that already exist
zilliz volume upload --name my-volume --source ./data --path imports/2026-12 --policy skip-if-exists
```