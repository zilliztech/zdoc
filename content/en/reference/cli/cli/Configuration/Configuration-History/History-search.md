---
title: "search | Cloud"
slug: /cli/cli/History-search
sidebar_label: "search"
beta: false
added_since: v1.0.x
last_modified: false
deprecate_since: false
description: "This operation filters command history to entries whose command line contains the given keyword (case-insensitive substring match), ordered newest first. | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# search

This operation filters command history to entries whose command line contains the given keyword (case-insensitive substring match), ordered newest first.

## Synopsis\{#synopsis}

```bash
zilliz history search
--keyword <string>
```

## Options\{#options}

- **--keyword** (*string*) -

    **[REQUIRED]**

    Specifies the search term. Case-insensitive substring match against the recorded command line.

## Example\{#example}

```bash
# Find every recorded `cluster create` invocation
zilliz history search --keyword "cluster create"

# Find any command that mentioned a specific cluster ID
zilliz history search --keyword inxx-1234567890ab
```