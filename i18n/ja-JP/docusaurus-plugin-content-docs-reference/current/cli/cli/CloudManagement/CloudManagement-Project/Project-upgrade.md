---
title: "upgrade | Cloud"
slug: /cli/cli/Project-upgrade
sidebar_label: "upgrade"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作は、プロジェクトのサブスクリプションプランをアップグレードします。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# upgrade

この操作は、プロジェクトのサブスクリプションプランをアップグレードします。

## Synopsis\{#synopsis}

```bash
zilliz project upgrade [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    `proj-xxxxx` に似たプロジェクト ID を示します。

- **--plan** (*string*) -

    **[必須]**

    対象のサブスクリプションプランを示します。指定可能な値: <include lang="en-US">`Serverless`, `Standard`, </include>`Enterprise`.

## Example\{#example}

```bash
zilliz project upgrade --project-id proj-xxxxxxxxxxxx --plan Enterprise
```