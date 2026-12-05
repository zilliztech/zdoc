---
title: "status | Cloud"
slug: /cli/cli/Completion-status
sidebar_label: "status"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation checks whether shell completion is installed. | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

This operation checks whether shell completion is installed.

## Description\{#description}

The command checks the shell's RC file for the completion setup written by `zilliz completion install`.

## Synopsis\{#synopsis}

```bash
zilliz completion status [<SHELL>]
```

## Options\{#options}

- **SHELL** (*string*) -

    Indicates the shell to check. Supported values are `bash`, `zsh`, `fish`, `elvish`, and `powershell`. If omitted, the CLI detects the current shell from `$SHELL`.

## Example\{#example}

```bash
# Check the current shell
zilliz completion status

# Check zsh explicitly
zilliz completion status zsh
```