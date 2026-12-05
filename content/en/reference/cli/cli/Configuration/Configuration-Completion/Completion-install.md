---
title: "install | Cloud"
slug: /cli/cli/Completion-install
sidebar_label: "install"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation installs shell completion for the Zilliz CLI. | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# install

This operation installs shell completion for the Zilliz CLI.

## Description\{#description}

Shell completion lets you complete `zilliz` subcommands and options with the Tab key.

Supported shells are `bash`, `zsh`, `fish`, `elvish`, and `powershell`. If you omit the shell, the CLI detects the current shell from `$SHELL`.

By default, this command prints the line to add to your shell's RC file. Use `--apply` to write the completion setup to the RC file automatically.

## Synopsis\{#synopsis}

```bash
zilliz completion install [<SHELL>]
[--apply]
```

## Options\{#options}

- **SHELL** (*string*) -

    Indicates the shell to install completion for. Supported values are `bash`, `zsh`, `fish`, `elvish`, and `powershell`. If omitted, the CLI detects the current shell from `$SHELL`.

- **--apply** (*boolean*) -

    Writes the completion setup to the shell RC file instead of printing it.

## Example\{#example}

```bash
# Print the setup line for the current shell
zilliz completion install

# Install zsh completion and write it to ~/.zshrc
zilliz completion install zsh --apply
```