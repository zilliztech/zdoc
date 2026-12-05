---
title: "set | Cloud"
slug: /cli/cli/Configure-set
sidebar_label: "set"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "此操作用于设置配置值。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# set

此操作用于设置配置值。

<Admonition type="info" title="Notes">

您也可以改为运行 `zilliz configure`，并按照交互式指引进行操作。设置 `api_key` 可作为 `zilliz login` 的替代方案。

</Admonition>

## 概要\{#synopsis}

```bash
zilliz configure set <KEY> <VALUE>
```

## 选项\{#options}

- **KEY** (*string*) -

    **[必需]**

    指示配置项的名称。目前，只有 `api_key` 适用。

- **VALUE** (*string*) -

    指示配置项的值。

## 示例\{#example}

```bash
# set api key
zilliz configure set api_key <YOUR_API_KEY>
```