---
title: "uninstall | Cloud"
slug: /cli/cli/Completion-uninstall
sidebar_label: "uninstall"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation removes shell completion from the shell RC file. | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# uninstall

This operation removes shell completion from the shell RC file.

## Description\{#description}

The command removes the completion setup written by `zilliz completion install` from the shell's RC file. If no setup is found, it reports that nothing was removed.

## Synopsis\{#synopsis}

```bash
zilliz completion uninstall [<SHELL>]
```

## Options\{#options}

- **SHELL** (*string*) -

    Indicates the shell to remove completion from. Supported values are `bash`, `zsh`, `fish`, `elvish`, and `powershell`. If omitted, the CLI detects the current shell from `$SHELL`.

## Example\{#example}

```bash
# Remove completion for the current shell
zilliz completion uninstall

# Remove zsh completion explicitly
zilliz completion uninstall zsh
```