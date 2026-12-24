---
title: "版本说明书（2025/04/24） | Cloud"
slug: /release-notes-2150
sidebar_label: "2025/04/24"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "我们很高兴地宣布，Zilliz Cloud 现已推出在线迁移！无论您需要升级集群还是更改部署配置，例如从容量型 CU 切换到其它类型，您都可以轻松迁移数据，而不会中断任何服务。 | Cloud"
type: origin
token: zh-release-notes-2150
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/release-notes-2150/source.md"
displayed_sidebar: releasesSidebar

---

# 版本说明书（2025/04/24）

我们很高兴地宣布，Zilliz Cloud 现已推出在线迁移！无论您需要升级集群还是更改部署配置，例如从容量型 CU 切换到其它类型，您都可以轻松迁移数据，而不会中断任何服务。

## Milvus 兼容性\{#milvus-compatibility}

本次发布兼容 **Milvus v2.5.x**。

- 本次发布后创建的所有 Zilliz Cloud 集群均兼容 **Milvus v2.5.x**。

- 对于本次发布前创建的集群，您可能需要点击下图中黄色方框标记的按钮，以体验 Milvus v2.5.x 的功能和特性。

升级完成后，Milvus v2.5.x 的相关特性即可使用。

![GeJSbANVto14OtxFg6zcPFAYnZz](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/453ca75a7064dbc10a3d86cdf33a6d24cefa43f0cbf827227d28473af11bb879.png "GeJSbANVto14OtxFg6zcPFAYnZz")

## 无缝数据迁移，最小化服务中断\{#seamless-data-migration-with-minimal-service-interruption}

在之前的版本中，在集群之间迁移数据需要精心计划停机时间，这对于具有严格可用性要求的企业来说是一个不可逾越的障碍。通过支持在线迁移功能，Zilliz Cloud 现在消除了这种复杂性，提供了无缝、完全托管的迁移体验。

此功能采用了两个组件相结合的双堆栈策略。这两个工具分别是备份工具和 Change Data Capture（CDC）。备份工具用于捕获源集群的快照，而 CDC 则持续跟踪并实时复制对目标集群的新写入数据。

Zilliz Cloud 的原生迁移流程确保：

- 跨历史数据和实时更新的一致性，

- 正确的事件排序和强大的容错能力，

- 防止写入冲突、竞争条件和架构不匹配，以及

- 在整个迁移过程中，源集群和目标集群之间的状态平滑转换。

在线迁移现在可在 Zilliz Cloud 控制台中使用。现在登录，以开始您的第一次零停机迁移。

## 其它增强\{#other-enhancements}

新增了一个 RESTful API 接口，用于修改集群的副本数量。有关详细信息，请参阅[修改集群副本数量](/reference/restful/modify-cluster-replica-v2)。
