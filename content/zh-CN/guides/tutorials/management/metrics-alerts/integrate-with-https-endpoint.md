---
title: "集成 HTTPS Endpoint | Cloud"
slug: /integrate-with-https-endpoint
sidebar_label: "HTTPS Endpoint"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "如果您希望在现有的监控、日志分析或安全审计系统中处理 Zilliz Cloud 日志，可以将接收服务配置为 HTTPS Endpoint 集成。例如，安全团队可用审计日志调查操作记录，运维团队可用访问日志和慢日志排查查询问题。 | Cloud"
type: origin
token: zh-integrate-with-https-endpoint
sidebar_position: 76
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/integrate-with-https-endpoint/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 集成 HTTPS Endpoint

如果您希望在现有的监控、日志分析或安全审计系统中处理 Zilliz Cloud 日志，可以将接收服务配置为 HTTPS Endpoint 集成。例如，安全团队可用审计日志调查操作记录，运维团队可用访问日志和慢日志排查查询问题。

接收服务可以是日志平台提供的接入接口，也可以是研发或运维团队维护的 HTTPS 接口。Zilliz Cloud 生成日志后，经 HTTPS 发送到指定接口，由接收服务保存、分析或继续处理。

本指南介绍如何准备接收服务、创建集成和验证连接。若要将日志保存到对象存储，请参阅[集成阿里云 OSS](./integrate-with-alibaba-cloud-oss)。

## 准备接收服务\{#before-you-start}

您需要有权访问目标项目并创建集成。开启日志转发可能需要额外权限，请查看对应日志的配置指南。

创建集成前，请查阅接收系统的接入说明，或向接收服务负责人确认以下信息。

- <strong>日志接收 URL：</strong>获取包含路径的完整 HTTPS 地址，确认发送日志的环境能够访问该接口，并且服务可以处理日志请求。

- <strong>认证 Header：</strong>确认是否需要 Header 认证。如需认证，请获取 Header 名称、前缀（如有）和接收端使用的令牌。

- <strong>服务端证书：</strong>如果服务端证书由 Zilliz Cloud 尚未信任的私有 CA 签发，请向接收端负责人或证书管理员获取 CA 证书。已受信任的服务端证书无需额外提供 CA 证书。

- <strong>客户端证书（mTLS）：</strong>如果接收服务要求客户端提供证书，请准备接收服务信任的客户端证书及其配对私钥。

如果接入说明未明确认证或证书要求，请先向服务负责人确认再填写表单。

## 创建 HTTPS Endpoint 集成\{#create-an-https-endpoint-integration}

<Supademo id="cmwx0mr8002biqmpkqskt7wgg" title=""  />

<Procedures>

1. 在 Zilliz Cloud 控制台选择项目，进入**集成中心**。在 **HTTPS Endpoint** 卡片中点击**添加配置**。

1. 填写集成名称和接收地址。

    | 字段 | 填写说明 |
    | --- | --- |
    | 集成名称 | 输入便于识别目的地的名称，例如 `security-log-receiver`。 |
    | HTTPS Endpoint URL | 填写完整的日志接收接口地址，例如 `https://logs.example.com/ingest`。请使用接收日志的接口地址。平台登录页和 Zilliz Cloud 集群地址无法接收这类投递。URL 不能包含用户名、密码或 `#section` 之类的片段标识。 |

1. 按接收服务的要求配置**认证 Header**。如果无需 Header 认证，取消勾选。

    | 字段 | 填写说明 |
    | --- | --- |
    | Header 名称 | 填写接收服务要求的 Header 名称，例如 `Authorization`。如果服务要求自定义 Header，请使用其接入说明中的名称。 |
    | 前缀（可选） | 填写接收服务要求的前缀，例如 `Bearer`。Header 值没有前缀时留空。 |
    | Token | 填写接收服务签发或接受的令牌，例如将 `<receiver-token>` 替换成实际值。前缀由上一个字段提供。Zilliz Cloud API Key 用于访问 Zilliz Cloud，无需填入此处。 |

1. 按接收服务的要求配置证书。

    - 如果服务端证书已受信任，且接收服务不要求客户端证书，CA 证书留空，mTLS 保持关闭。

    - 如果需要额外信任服务端证书，填写 CA 证书。

    - 如果接收服务要求验证客户端证书，启用 mTLS 并填写客户端证书及其私钥。

    | 字段 | 填写说明 |
    | --- | --- |
    | CA 证书（可选） | 粘贴接收端负责人或证书管理员提供的 CA 证书，用于验证接收服务器。 |
    | 客户端证书 | 启用 mTLS 后，粘贴接收服务信任的客户端证书。请向接收服务负责人或安全团队获取。 |
    | 客户端私钥 | 粘贴与客户端证书配对的私钥。请从同一证书签发流程获取并妥善保管。 |

1. 点击**创建**保存集成。

</Procedures>

## 验证连接\{#test-the-connection}

如果 **HTTPS Endpoint** 配置列表中的集成详情提供连接测试，请点击集成名称打开详情，再发送测试事件。

测试成功表示接收服务接受了使用已保存设置发送的测试事件。继续开启转发后，请在接收端查找实际日志并确认能正常解析。测试失败时，可按下方常见问题排查。

## 启用日志转发\{#enable-log-forwarding}

创建集成后，需要在日志的转发设置中另行启用投递。如果目标日志的设置提供 HTTPS 目的地，请选择已准备的集成。若提供格式选项，请选择接收服务能够解析的格式。

- <strong>平台审计日志：</strong>自动转发范围为整个组织。选择组织内您有权使用的集成，集成所在项目表示配置的归属。

- <strong>VectorDB 审计日志、访问日志或慢日志：</strong>集成应与集群属于同一项目。可用目的地请以当前日志配置界面为准。

开启后，执行一项符合记录条件的操作，记下发生时间，再到接收端核对真实日志及其后续处理结果。

## 常见问题\{#faq}

- **为什么连接测试失败，或接收端没有收到测试请求？**<br/>
  检查日志接收 URL 是否完整、接收服务是否正常，以及发送日志的环境能否连接该地址。本机可以访问时，仍需确认发送端的网络可达性。

- **接收端拒绝认证或提示证书错误，怎么办？**<br/>
  根据接收服务的要求核对 Header 名称、前缀和令牌。TLS 错误可检查服务端证书的主机名、有效期及信任链。使用 mTLS 时，确认接收服务信任客户端证书，以及客户端证书与私钥相匹配。

- **为什么测试成功后仍收不到日志？**<br/>
  检查对应日志是否已启用转发，以及选中的集成是否指向预期接收服务。确认操作会产生该类日志，并满足已配置的筛选条件、采样规则或慢日志阈值。

- **为什么接收端收到了请求，却无法搜索或分析日志？**<br/>
  请接收服务负责人检查解析和后续处理，确认服务支持选用的日志格式，并将日志写入预期的存储或索引。
