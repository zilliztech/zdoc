---
title: "FAQ：集群 | BYOC"
slug: /faq-cluster
sidebar_label: "FAQ：集群"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文列举了在使用 Zilliz Cloud 集群时可能遇到的常见问题及对应解决方法。 | BYOC"
type: origin
token: zh-faq-cluster
sidebar_position: 14
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/faq-cluster/source.md"
displayed_sidebar: default

---

# FAQ：集群

本文列举了在使用 Zilliz Cloud 集群时可能遇到的常见问题及对应解决方法。

## Contents

- [如何为 Dedicated 集群缩容？](#how-can-i-scale-down-my-cluster-cu-size)
- [为什么会连接超时以及如何处理连接超时报错？](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [为什么无法连接集群?](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [如何解决使用 Node.js SDK 无法连接 Zilliz Cloud 的问题?](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [集群挂起后，是否还会收取费用？](#will-i-be-charged-if-i-suspend-my-cluster)
- [如何获取集群 URI？](#how-to-obtain-a-cluster-uri)

## FAQs

### 如何为 Dedicated 集群缩容？\{#how-can-i-scale-down-my-cluster-cu-size}

如果您需要为集群缩容，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。

### 为什么会连接超时以及如何处理连接超时报错？\{#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud}

在以下情况下可能会发生连接超时错误：

- 网络条件不佳

    如网络条件不佳，建议在连接时调节 `timeout` 参数值。`timeout` 参数值默认为30秒。这意味着如果在发送连接请求后 30 秒内未收到响应，连接操作将超时。

- 连接参数不正确

    Zilliz Cloud 集群已启用 TLS。请确保在连接参数中加入 `secure`，并将其设置为 `true`。未正确设置改参数可能导致连接失败和超时。

- VPC 安全组设置有误

    如果连接超时，可能需要检查您的 VPC 安全组设置，确保连接源 IP 地址可用于连接。

### 为什么无法连接集群?\{#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created}

无法连接集群时，请执行以下步骤排查故障：

1. 检查集群状态是否为**运行中**。集群在创建、删除过程中，您无法连接集群。集群白名单更新过程中，您也无法连接集群。

1. 确认已在白名单中设置 IP 地址。

1. 确认 Endpoint URI 中的 Port 是否正确。请确保您从 Zilliz Cloud web 控制台中复制正确的 Endpoint。下表罗列了部署在不同云服务提供商的集群对应端口。

    | **云服务提供商** | **Port** |
    | --- | --- |
    | 阿里云 | 19530 - 19550 |
    | 腾讯云 | 443 |
    | 亚马逊云科技 | 19530- 19550 |

1. 运行 `telnet in01-(uuid).(region).vectordb.cloud.zilliz.com.cn port-number` 测试端口是否可以连接。

如执行上述步骤后，仍无法连接集群，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。

### 如何解决使用 Node.js SDK 无法连接 Zilliz Cloud 的问题?\{#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk}

如使用 Node.js SDK 无法连接 Zilliz Cloud，请执行以下步骤：

1. 确保您已安装最新版本的 [Node.js SDK](https://github.com/milvus-io/milvus-sdk-node)。

1. 确保您已初始化客户端。

    ```javascript
    const client = new MilvusClient('<https://your-db-address-with-port>', true, 'your-db-user', 'your-db-pasword');
    ```

1. 确保您在连接时使用的集群 Endpoint 和 Token 正确。集群 Endpoint 中需要包含 `https://`。

1. 确认 Endpoint URI 中的 Port 是否正确。请确保您从 Zilliz Cloud web 控制台中复制正确的 Endpoint。下表罗列了部署在不同云服务提供商的集群对应端口。

    | **云服务提供商** | **Port** |
    | --- | --- |
    | 阿里云 | 19530 - 19550 |
    | 腾讯云 | 443 |
    | 亚马逊云科技 | 19530- 19550 |

1. 您的 IP 地址已加入白名单。

### 集群挂起后，是否还会收取费用？\{#will-i-be-charged-if-i-suspend-my-cluster}

集群挂起后，我们仅收取存储费用，不会收取计算费用。更多详情，请阅读 [Zilliz Cloud 定价](https://zilliz.com.cn/pricing)。

### 如何获取集群 URI？\{#how-to-obtain-a-cluster-uri}

在 Zilliz Cloud 中，集群 URI 是指集群的 Endpoint，可用于连接集群。您可以通过 Zilliz Cloud Web 控制台获取集群 URI。详情请见[连接集群](./connect-to-clusters)。
