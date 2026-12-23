---
title: "FAQ：备份与恢复 | Cloud"
slug: /faq-backup-and-restore
sidebar_label: "FAQ：备份与恢复"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文列举了在 Zilliz Cloud 使用备份与恢复功能时可能遇到的常见问题及对应解决方法。 | Cloud"
type: origin
token: zh-faq-backup-and-restore
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/faq-backup-and-restore/source.md"
displayed_sidebar: default

---

# FAQ：备份与恢复

本文列举了在 Zilliz Cloud 使用备份与恢复功能时可能遇到的常见问题及对应解决方法。

## Contents

- [我是否可以免费试用备份和恢复功能？](#is-the-backup-and-restore-feature-available-in-the-free-trial)
- [我能否在恢复集群备份时，选择集群的 Milvus 版本？](#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup)

## FAQs

### 我是否可以免费试用备份和恢复功能？\{#is-the-backup-and-restore-feature-available-in-the-free-trial}

备份和恢复功能不可免费试用。如需使用，请先添加[支付方式](/docs/payment-billing)。

### 我能否在恢复集群备份时，选择集群的 Milvus 版本？\{#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup}

- 可选版本取决于备份文件、源集群所在地域，以及备份和功能的兼容性。可选项可能包括兼容最新 Milvus 版本的集群，以及备份记录的原始版本。

- 仅当备份处于支持的原版本恢复时间窗口内，且满足兼容性要求时，才支持恢复到原始版本。
