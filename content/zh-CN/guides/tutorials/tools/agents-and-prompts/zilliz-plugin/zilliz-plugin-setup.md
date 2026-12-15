---
title: "安装与配置 | Cloud"
slug: /zilliz-plugin-setup
sidebar_label: "安装与配置"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本指南介绍如何在 Claude Code 中安装和设置 Zilliz Plugin。 | Cloud"
type: origin
token: zh-zilliz-plugin-setup
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/zilliz-plugin-setup/source.md"
displayed_sidebar: default

---

# 安装与配置

本指南介绍如何在 Claude Code 中安装和设置 Zilliz Plugin。

## 前提条件\{#prerequisites}

- 你已经安装 [Claude Code](https://code.claude.com/)。

## 设置步骤\{#setup-procedure}

如果你的环境不支持市场发现，你仍然可以通过手动添加 Zilliz 插件市场来安装插件。

1. 运行 Claude Code

    ```bash
    > claude
    ```

1. 添加 Zilliz Plugin 市场。

    ```bash
    /plugin marketplace add zilliztech/zilliz-plugin
    ```

1. 安装插件

    ```bash
    /plugin install zilliz@zilliztech/zilliz-plugin
    ```

## 后续步骤\{#next-steps}

- [核心能力](./zilliz-plugin-capabilities)

- [更多示例](./zilliz-plugin-examples)
