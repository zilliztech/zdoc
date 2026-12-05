---
title: "show | Cloud"
slug: /cli/cli/Completion-show
sidebar_label: "show"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation prints the completion script for a shell. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# show

This operation prints the completion script for a shell.

## Description\{#description}

The completion script is written to standard output. Use this command to inspect the script or to source it from a configuration file you manage yourself.

## Synopsis\{#synopsis}

```bash
zilliz completion show <SHELL>
```

## Options\{#options}

- **SHELL** (*string*) -

    **[REQUIRED]**

    Indicates the shell whose completion script to print. Supported values are `bash`, `zsh`, `fish`, `elvish`, and `powershell`.

## Example\{#example}

```bash
# Print the zsh completion script
zilliz completion show zsh

# Source the bash completion script in the current shell
source <(zilliz completion show bash)
```