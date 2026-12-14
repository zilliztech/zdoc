---
title: "zillizcloud_byoc_project（资源） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_project
sidebar_label: "zillizcloud_byoc_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 bring-your-own-cloud 项目的 BYOC Project 资源。 | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_project（资源）

用于管理 bring-your-own-cloud 项目的 BYOC Project 资源。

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

resource "zillizcloud_byoc_project" "this" {
  name   = "MyProject"
  status = "RUNNING"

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
```

## Schema\{#schema}

- `aws` (属性)\
    BYOC 项目的 AWS 配置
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
- `data_plane_id` (字符串) **只读**\
    数据平面的 ID
- `id` (字符串) **只读**\
    项目标识符
- `instances` (属性) **必填**\
    实例类型配置
    - `arch` (字符串)\
        架构类型（X86 或 ARM）
    - `auto_scaling` (布尔值)\
        为实例启用自动扩展
    - `core` (属性) **必填**\
        核心 VM 配置
        - `count` (数字) **必填**\
            核心 VM 实例数量
        - `vm` (字符串) **必填**\
            核心虚拟机的实例类型
    - `fundamental` (属性) **必填**\
        基础 VM 配置
        - `max_count` (数字) **必填**\
            基础 VM 最大实例数量
        - `min_count` (数字) **必填**\
            基础 VM 最小实例数量
        - `vm` (字符串) **必填**\
            基础虚拟机的实例类型
    - `index` (属性) **必填**\
        索引 VM 配置
        - `max_count` (数字) **必填**\
            索引 VM 最大实例数量
        - `min_count` (数字) **必填**\
            索引 VM 最小实例数量
        - `vm` (字符串) **必填**\
            索引虚拟机的实例类型
    - `search` (属性) **必填**\
        搜索 VM 配置
        - `max_count` (数字) **必填**\
            搜索 VM 最大实例数量
        - `min_count` (数字) **必填**\
            搜索 VM 最小实例数量
        - `vm` (字符串) **必填**\
            搜索虚拟机的实例类型
- `name` (字符串) **必填**\
    BYOC 项目名称
- `status` (字符串) **必填**\
    BYOC 项目的状态，可选值为 RUNNING、STOPPED
- `timeouts` (块)
    - `create` (字符串)\
        超时默认为 120 分钟。接受由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
    - `delete` (字符串)\
        超时默认为 120 分钟。接受由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
    - `update` (字符串)\
        超时默认为 60 分钟。接受由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。