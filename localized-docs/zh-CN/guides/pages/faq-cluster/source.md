---
title: "FAQ：集群"
description: "本文列举了在使用 Zilliz Cloud 集群时可能遇到的常见问题及对应解决方法。"
---

# FAQ：集群

本文列举了在使用 Zilliz Cloud 集群时可能遇到的常见问题及对应解决方法。

## Contents

<include target="saas">
- [集群创建完成后，是否能够修改集群类型？](#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created)
- [集群创建完成后，是否能够修改集群的云服务地域？](#can-i-change-the-cloud-region-of-my-cluster-after-it-is-created)
</include>
- [如何为 Dedicated 集群缩容？](#how-can-i-scale-down-my-cluster-cu-size)
- [为什么会连接超时以及如何处理连接超时报错？](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [为什么无法连接集群?](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [如何解决使用 Node.js SDK 无法连接 Zilliz Cloud 的问题?](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [集群挂起后，是否还会收取费用？](#will-i-be-charged-if-i-suspend-my-cluster)
- [如何获取集群 URI？](#how-to-obtain-a-cluster-uri)
<include target="saas">
- [能否将 Zilliz Cloud 连接到 Attu？                                                                      可以。[Attu](https://github.com/zilliztech/attu) 是一款适用于 Milvus 和 Zilliz Cloud 的开源可视化管理工具，支持 Docker 容器或桌面应用等运行方式。连接时，在 Attu 登录页面输入 Zilliz Cloud 的公共 Endpoint 和 API 密钥（或以 username:password 格式输入集群凭证）即可。](#zilliz-cloud-attu-attuhttpsgithubcomzilliztechattu-milvus-zilliz-cloud-docker-attu-zilliz-cloud-endpoint-api-usernamepassword)
</include>

## FAQs

<include target="saas">
### 集群创建完成后，是否能够修改集群类型？\{#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created}

如需修改集群类型，请使用以下方案。

1. 创建 1 个新集群，选择合适的集群类型。使用[计算器](https://zilliz.com.cn/pricing#calculator)预估所需的新集群规格。

1. 将数据从原集群[迁移](./offline-migration)至新集群。或者，您也可以[联系我们](https://support.zilliz.com.cn/hc/zh-cn)帮助您在后台完成迁移。如需联系我们，请在工单中注明原集群和目标集群的信息。

### 集群创建完成后，是否能够修改集群的云服务地域？\{#can-i-change-the-cloud-region-of-my-cluster-after-it-is-created}

如需修改集群地域，请使用以下方案。

1. 创建 1 个新集群，选择合适的云服务地域。

1. 将数据从原集群[迁移](./offline-migration)至新集群。或者，您也可以[联系我们](https://support.zilliz.com.cn/hc/zh-cn)帮助您在后台完成迁移。如需联系我们，请在工单中注明原集群和目标集群的信息。

</include>
### 如何为 Dedicated 集群缩容？\{#how-can-i-scale-down-my-cluster-cu-size}

<include target="saas">
如果您需要缩小 Dedicated 集群的 Query CU 数量，请先创建一个新集群，并在创建时选择您需要的 Query CU 数量。随后，将原集群中的数据[迁移](./offline-migration)至新集群中。如在迁移过程中遇到任何问题，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。
</include>
<include target="paas">
如果您需要为集群缩容，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。
</include>

### 为什么会连接超时以及如何处理连接超时报错？\{#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud}

在以下情况下可能会发生连接超时错误：

- 网络条件不佳

    如网络条件不佳，建议在连接时调节 `timeout` 参数值。`timeout` 参数值默认为30秒。这意味着如果在发送连接请求后 30 秒内未收到响应，连接操作将超时。

- 连接参数不正确

    Zilliz Cloud 集群已启用 TLS。请确保在连接参数中加入 `secure`，并将其设置为 `true`。未正确设置改参数可能导致连接失败和超时。

<include target="saas">
- 未将本地 IP 地址加入白名单

    连接集群时，请确保关闭 VPN /代理，并已将获取到的公共 IP 地址（不可使用私有 IP 地址）加入集群白名单中。
</include>
<include target="paas">
- VPC 安全组设置有误

    如果连接超时，可能需要检查您的 VPC 安全组设置，确保连接源 IP 地址可用于连接。
</include>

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
<include target="saas">

### 能否将 Zilliz Cloud 连接到 Attu？                                                                      可以。[Attu](https://github.com/zilliztech/attu) 是一款适用于 Milvus 和 Zilliz Cloud 的开源可视化管理工具，支持 Docker 容器或桌面应用等运行方式。连接时，在 Attu 登录页面输入 Zilliz Cloud 的公共 Endpoint 和 API 密钥（或以 username:password 格式输入集群凭证）即可。\{#zilliz-cloud-attu-attuhttpsgithubcomzilliztechattu-milvus-zilliz-cloud-docker-attu-zilliz-cloud-endpoint-api-usernamepassword}
</include>
