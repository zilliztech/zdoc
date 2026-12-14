---
title: "zillizcloud_byoc_i_project（资源） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project
sidebar_label: "zillizcloud_byoc_i_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 bring-your-own-cloud operator 项目的 BYOC-I Project 资源。 | Cloud"
sidebar_position: 3
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project（资源）

用于管理 bring-your-own-cloud operator 项目的 BYOC-I Project 资源。

## 示例\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}




resource "zillizcloud_byoc_i_project_settings" "this" {

  cloud_provider = "aws"
  region         = "aws-us-west-2"
  project_name   = "byoc-zilliz-test"

  instances = {
    core = {
      vm    = "m6i.2xlarge"
      count = 3
    }

    fundamental = {
      vm        = "m6i.2xlarge"
      min_count = 1
      max_count = 1
    }

    search = {
      vm        = "m6id.4xlarge"
      min_count = 1
      max_count = 1
    }

    index = {
      vm        = "m6i.2xlarge"
      min_count = 2
      max_count = 2
    }

    auto_scaling = true
    arch         = "X86"
  }

}


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id
  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
}

resource "zillizcloud_byoc_i_project" "this" {

  lifecycle {
    ignore_changes = [data_plane_id, project_id, aws, ext_config]
  }

  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id

  aws = {

    region = "aws-us-west-2"

    network = {
      vpc_id = "vpc-0a9a08f81e27c2b69"

      subnet_ids         = ["subnet-0d352e35a68f2f7c7", "subnet-03d0d894d05e0b87b", "subnet-08cf896411a229c8e"]
      security_group_ids = ["sg-02f41431f91303644"]
      vpc_endpoint_id    = "vpce-12345678"
    }

    role_arn = {
      storage       = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizStorageRole-1jSYHHFWhGkz"
      eks           = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizEKSRole-D27XZP0XK5do"
      cross_account = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizBootstrapRole-DAyuQSLZEN9g"
    }

    storage = {
      bucket_id = "zilliz-s3-0af21b"
    }

  }

  depends_on = [zillizcloud_byoc_i_project_settings.this, zillizcloud_byoc_i_project_agent.this]
}
```

## Schema\{#schema}

- `ali` (属性)\
    用于 BYOC-I 的客户自有 Aliyun ACK 资源。需要 Aliyun 注册后端。
    - `account_id` (字符串) **必填**\
        账号 ID
    - `ack_cluster_id` (字符串) **必填**\
        ACK 集群 ID
    - `bucket_id` (字符串) **必填**\
        存储桶 ID
    - `endpoint_id` (字符串)\
        端点 ID
    - `maintenance_role_arn` (字符串) **必填**\
        维护角色 ARN
    - `node_role_arn` (字符串) **必填**\
        节点角色 ARN
    - `oidc_provider_arn` (字符串) **必填**\
        OIDC Provider ARN
    - `region` (字符串) **必填**\
        地域
    - `security_group_ids` (集合 of 字符串) **必填**\
        安全组 ID
    - `storage_role_arn` (字符串) **必填**\
        存储角色 ARN
    - `vpc_id` (字符串) **必填**\
        VPC ID
    - `vswitch_ids` (集合 of 字符串) **必填**\
        交换机 ID
    - `zones` (集合 of 字符串) **必填**\
        可用区
- `aws` (属性)\
    BYOC 项目的 AWS 配置
    - `cse` (属性)\
        用于 AWS KMS 加密的 CSE（客户端加密）配置
        - `aws_cse_role_arn` (字符串)\
            用于客户端加密操作的 AWS IAM 角色 ARN
        - `default_aws_cse_key_arn` (字符串)\
            用于客户端加密的默认 AWS KMS 密钥 ARN
        - `external_id` (字符串)\
            用于跨账号访问 KMS 密钥的 External ID
    - `network` (属性) **必填**\
        网络配置
        - `security_group_ids` (集合 of 字符串) **必填**\
            安全组 ID 列表
        - `subnet_ids` (集合 of 字符串) **必填**\
            子网 ID 列表
        - `vpc_endpoint_id` (字符串)\
            VPC 端点 ID
        - `vpc_id` (字符串) **必填**\
            VPC ID
    - `region` (字符串) **必填**\
        AWS 地域
    - `role_arn` (属性) **必填**\
        角色 ARN 配置
        - `cross_account` (字符串) **必填**\
            跨账号角色 ARN
        - `eks` (字符串) **必填**\
            EKS 角色 ARN
        - `storage` (字符串) **必填**\
            存储角色 ARN
    - `storage` (属性) **必填**\
        存储配置
        - `bucket_id` (字符串) **必填**\
            存储桶 ID
- `azure` (属性)\
    BYOC 项目的 Azure 配置
    - `cse` (属性)\
        可选的 Milvus 客户端加密，使用现有的 Azure AES Key Vault 密钥和专用的用户分配托管标识。该标识必须获得针对该密钥的授权，并受 DataPlane 工作负载信任。
        - `default_key_identifier` (字符串) **必填**\
            不带版本的现有 Azure AES Key Vault 密钥 URL，例如 https://customer-kms.vault.azure.net/keys/cmek-key 。需要 encrypt、decrypt 和 get 权限；不支持 RSA 和 Managed HSM。
        - `identity` (属性) **必填**\
            专用于 CMEK 的用户分配托管标识；与存储标识分开。
            - `client_id` (字符串) **必填**\
                CMEK 标识的应用程序（客户端）ID。
            - `principal_id` (字符串) **必填**\
                CMEK 标识的主体（对象）ID。
            - `resource_id` (字符串) **必填**\
                CMEK 用户分配托管标识的 Azure 资源 ID。
        - `tenant_id` (字符串) **必填**\
            专用 CMEK 标识的 Microsoft Entra 租户 ID。
    - `identity` (属性) **必填**\
        标识配置
        - `kubelet` (属性) **必填**\
            Kubelet 标识配置
            - `client_id` (字符串) **必填**\
                客户端 ID
            - `principal_id` (字符串) **必填**\
                主体 ID
            - `resource_id` (字符串) **必填**\
                资源 ID
        - `maintenance` (属性) **必填**\
            维护标识配置
            - `client_id` (字符串) **必填**\
                客户端 ID
            - `principal_id` (字符串) **必填**\
                主体 ID
            - `resource_id` (字符串) **必填**\
                资源 ID
        - `storages` (属性 集合) **必填**\
            存储标识配置（必须恰好 10 项）
            - `client_id` (字符串) **必填**\
                托管标识的客户端 ID
            - `principal_id` (字符串) **必填**\
                托管标识的主体 ID
            - `resource_id` (字符串) **必填**\
                托管标识的资源 ID
    - `network` (属性) **必填**\
        网络配置
        - `nsg_ids` (集合 of 字符串) **必填**\
            网络安全组 ID 列表
        - `private_endpoint_id` (字符串)\
            专用端点 ID
        - `subnet_ids` (集合 of 字符串) **必填**\
            子网 ID 列表
        - `vnet_id` (字符串) **必填**\
            虚拟网络 ID
    - `region` (字符串) **必填**\
        Azure 地域
    - `storage` (属性) **必填**\
        存储配置
        - `container_name` (字符串) **必填**\
            存储容器名称
        - `storage_account_name` (字符串) **必填**\
            存储账户名称
- `data_plane_id` (字符串) **必填**\
    数据平面的 ID
- `ext_config` (字符串)\
    外部配置
- `gcp` (属性)\
    BYOC 项目的 GCP 配置
    - `cse` (属性)\
        可选的 Milvus CMEK 配置。使用专用的 GCP 服务账号；必须允许 DataPlane 工作负载标识模拟该服务账号。
        - `default_key_name` (字符串) **必填**\
            引导期间需验证并注册的地域级 CryptoKey 资源名称。单个集群仍需选择启用 CMEK。
        - `service_account_email` (字符串) **必填**\
            BYOC 项目中专用的 GCP CSE 服务账号电子邮件。
    - `gke` (属性) **必填**\
        GKE 集群配置
        - `cluster_name` (字符串) **必填**\
            GKE 集群名称
        - `zones` (集合 of 字符串) **必填**\
            GKE 节点位置
    - `identity` (属性) **必填**\
        GCP 服务账号配置
        - `gke_node_sa` (字符串) **必填**\
            GKE 节点服务账号电子邮件
        - `management_sa` (字符串) **必填**\
            维护服务账号电子邮件
        - `storage_sa` (字符串) **必填**\
            存储服务账号电子邮件
    - `network` (属性) **必填**\
        GCP 网络配置
        - `lb_subnet_name` (字符串) **必填**\
            地域级托管代理负载均衡器子网名称
        - `pod_subnet_name` (字符串) **必填**\
            Pod 次要范围名称
        - `primary_subnet_name` (字符串) **必填**\
            主子网名称
        - `psc_endpoint_ip` (字符串)\
            Private Service Connect 端点 IP
        - `service_subnet_name` (字符串) **必填**\
            Service 次要范围名称
        - `vpc_name` (字符串) **必填**\
            VPC 网络名称
    - `project_id` (字符串) **必填**\
        客户的 GCP 项目 ID
    - `region` (字符串) **必填**\
        GCP 地域
    - `storage` (属性) **必填**\
        GCP 存储配置
        - `bucket_id` (字符串) **必填**\
            GCS 存储桶 ID
- `id` (字符串) **只读**\
    项目标识符
- `project_id` (字符串) **必填**\
    项目的 ID
- `status` (数字) **只读**\
    BYOC 项目的状态
- `timeouts` (块)
    - `create` (字符串)\
        由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
    - `delete` (字符串)\
        由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。仅当在销毁操作发生前已将更改保存到状态中时，为删除操作设置的超时才适用。
    - `update` (字符串)\
        由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。